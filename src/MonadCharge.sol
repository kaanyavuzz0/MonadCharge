// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {EIP712} from "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @title MonadCharge
/// @notice Rakip filoların araçları, rakip operatörlerin istasyonlarında aracısız şarj olur.
///         - Filo sahibi parayı kasaya yatırır; aracın (AI ajanının) cüzdanında sadece gas olur.
///         - Filo, her araç için politika belirler: Wh başına fiyat tavanı, günlük limit, izinli operatörler.
///         - Şarj sırasında her birkaç saniyede bir, istasyon VE araç tarafından imzalanmış sayaç değeri
///           zincire yazılır ve aradaki fark anında operatöre ödenir.
///         - Taraflardan biri imzalamayı keserse, kaybı en fazla bir ölçüm aralığı kadardır.
/// @dev Hackathon prototipi. Denetlenmemiştir; gerçek para ile kullanmayın.
contract MonadCharge is EIP712, ReentrancyGuard {
    using ECDSA for bytes32;

    // ------------------------------------------------------------------
    // Sabitler
    // ------------------------------------------------------------------

    /// @notice Son ölçümden bu kadar süre sonra herkes oturumu son ortak değerden kapatabilir.
    uint256 public constant TIMEOUT = 2 minutes;

    /// @dev Çift imzalanan sayaç makbuzu. sessionId + EIP-712 domain (chainId, kontrat adresi)
    ///      sayesinde bir makbuz başka oturumda veya başka zincirde tekrar kullanılamaz.
    bytes32 public constant METER_TYPEHASH = keccak256("MeterReading(uint256 sessionId,uint256 cumulativeWh)");

    // ------------------------------------------------------------------
    // Veri yapıları
    // ------------------------------------------------------------------

    struct Operator {
        address payout; // ödemeyi alan cüzdan (kaydı yapan adres)
        address meterSigner; // istasyon sayacının imza anahtarı
        uint256 pricePerWh; // wei / Wh
        bool active;
    }

    struct Policy {
        address fleet; // aracın bağlı olduğu filo (adres(0) = politika yok)
        uint256 maxPricePerWh; // kabul edilen en yüksek birim fiyat
        uint256 dailyCap; // bir günde ayrılabilecek en fazla tutar (wei)
    }

    enum Status {
        None,
        Active,
        Closed
    }

    struct Session {
        address vehicle;
        address fleet;
        uint256 operatorId;
        uint256 pricePerWh; // oturum açıldığındaki fiyat (sonradan değişemez)
        uint256 maxWh;
        uint256 budget; // kilitlenen tutar = maxWh * pricePerWh
        uint256 settledWh; // zincirde ödenmiş toplam Wh
        uint64 lastUpdate;
        uint64 day; // bütçenin sayıldığı gün
        Status status;
    }

    // ------------------------------------------------------------------
    // Durum
    // ------------------------------------------------------------------

    uint256 public operatorCount;
    uint256 public sessionCount;

    mapping(uint256 => Operator) public operators;
    mapping(uint256 => Session) public sessions;

    /// @notice Filonun kasadaki serbest bakiyesi.
    mapping(address => uint256) public fleetBalance;
    /// @notice Operatörlerin çekilebilir kazancı (pull pattern).
    mapping(address => uint256) public operatorEarnings;

    mapping(address => Policy) public policies; // araç => politika
    mapping(address => mapping(uint256 => bool)) public allowedOperator; // araç => operatör => izin
    mapping(address => mapping(uint64 => uint256)) public reservedOnDay; // araç => gün => ayrılan tutar

    // ------------------------------------------------------------------
    // Olaylar
    // ------------------------------------------------------------------

    event OperatorRegistered(uint256 indexed operatorId, address payout, address meterSigner, uint256 pricePerWh);
    event OperatorUpdated(uint256 indexed operatorId, uint256 pricePerWh, bool active);
    event FleetDeposit(address indexed fleet, uint256 amount);
    event FleetWithdraw(address indexed fleet, uint256 amount);
    event PolicySet(address indexed fleet, address indexed vehicle, uint256 maxPricePerWh, uint256 dailyCap);
    event OperatorAllowed(address indexed vehicle, uint256 indexed operatorId, bool allowed);
    event SessionStarted(
        uint256 indexed sessionId, address indexed vehicle, uint256 indexed operatorId, uint256 maxWh, uint256 budget
    );
    event Checkpoint(uint256 indexed sessionId, uint256 cumulativeWh, uint256 deltaWh, uint256 paid);
    event SessionClosed(uint256 indexed sessionId, uint256 totalWh, uint256 totalPaid, uint256 refunded, bool timedOut);
    event EarningsWithdrawn(address indexed operator, uint256 amount);

    // ------------------------------------------------------------------
    // Hatalar
    // ------------------------------------------------------------------

    error NotOperatorOwner();
    error OperatorInactive();
    error NoPolicy();
    error NotFleet();
    error OperatorNotAllowed();
    error PriceAbovePolicy(uint256 price, uint256 maxPrice);
    error DailyCapExceeded(uint256 requested, uint256 remaining);
    error InsufficientFleetBalance();
    error ZeroAmount();
    error SessionNotActive();
    error NotSessionParty();
    error ReadingNotIncreasing();
    error ReadingAboveLimit();
    error InvalidStationSignature();
    error InvalidVehicleSignature();
    error TimeoutNotReached();
    error TransferFailed();

    constructor() EIP712("MonadCharge", "1") {}

    // ==================================================================
    // Operatör
    // ==================================================================

    /// @notice Yeni istasyon operatörü kaydeder. Ödemeler msg.sender'a gider.
    function registerOperator(address meterSigner, uint256 pricePerWh) external returns (uint256 operatorId) {
        if (pricePerWh == 0) revert ZeroAmount();
        operatorId = ++operatorCount;
        operators[operatorId] = Operator(msg.sender, meterSigner, pricePerWh, true);
        emit OperatorRegistered(operatorId, msg.sender, meterSigner, pricePerWh);
    }

    /// @notice Fiyat değişikliği yalnızca YENİ oturumları etkiler.
    function updateOperator(uint256 operatorId, uint256 pricePerWh, bool active) external {
        Operator storage op = operators[operatorId];
        if (op.payout != msg.sender) revert NotOperatorOwner();
        if (pricePerWh == 0) revert ZeroAmount();
        op.pricePerWh = pricePerWh;
        op.active = active;
        emit OperatorUpdated(operatorId, pricePerWh, active);
    }

    function withdrawEarnings() external nonReentrant {
        uint256 amount = operatorEarnings[msg.sender];
        if (amount == 0) revert ZeroAmount();
        operatorEarnings[msg.sender] = 0;
        _send(msg.sender, amount);
        emit EarningsWithdrawn(msg.sender, amount);
    }

    // ==================================================================
    // Filo
    // ==================================================================

    function deposit() external payable {
        if (msg.value == 0) revert ZeroAmount();
        fleetBalance[msg.sender] += msg.value;
        emit FleetDeposit(msg.sender, msg.value);
    }

    function withdraw(uint256 amount) external nonReentrant {
        if (amount == 0 || amount > fleetBalance[msg.sender]) revert InsufficientFleetBalance();
        fleetBalance[msg.sender] -= amount;
        _send(msg.sender, amount);
        emit FleetWithdraw(msg.sender, amount);
    }

    /// @notice Bir aracı (AI ajanının cüzdanını) filoya bağlar ve harcama kurallarını belirler.
    /// @dev Araç başka bir filoya bağlıysa yalnızca o filo politikayı değiştirebilir.
    function setPolicy(address vehicle, uint256 maxPricePerWh, uint256 dailyCap) external {
        address current = policies[vehicle].fleet;
        if (current != address(0) && current != msg.sender) revert NotFleet();
        policies[vehicle] = Policy(msg.sender, maxPricePerWh, dailyCap);
        emit PolicySet(msg.sender, vehicle, maxPricePerWh, dailyCap);
    }

    function setAllowedOperator(address vehicle, uint256 operatorId, bool allowed) external {
        if (policies[vehicle].fleet != msg.sender) revert NotFleet();
        allowedOperator[vehicle][operatorId] = allowed;
        emit OperatorAllowed(vehicle, operatorId, allowed);
    }

    // ==================================================================
    // Şarj oturumu
    // ==================================================================

    /// @notice Araç (ajan) oturum açar. Bütçe filonun kasasından kilitlenir.
    ///         Politika dışı her istek burada revert eder — ajan hacklense bile.
    function startSession(uint256 operatorId, uint256 maxWh) external returns (uint256 sessionId) {
        if (maxWh == 0) revert ZeroAmount();

        Policy memory p = policies[msg.sender];
        if (p.fleet == address(0)) revert NoPolicy();

        Operator memory op = operators[operatorId];
        if (!op.active) revert OperatorInactive();
        if (!allowedOperator[msg.sender][operatorId]) revert OperatorNotAllowed();
        if (op.pricePerWh > p.maxPricePerWh) revert PriceAbovePolicy(op.pricePerWh, p.maxPricePerWh);

        uint256 budget = maxWh * op.pricePerWh;
        uint64 today = uint64(block.timestamp / 1 days);
        uint256 used = reservedOnDay[msg.sender][today];
        uint256 remaining = p.dailyCap > used ? p.dailyCap - used : 0;
        if (budget > remaining) revert DailyCapExceeded(budget, remaining);
        if (fleetBalance[p.fleet] < budget) revert InsufficientFleetBalance();

        fleetBalance[p.fleet] -= budget;
        reservedOnDay[msg.sender][today] = used + budget;

        sessionId = ++sessionCount;
        sessions[sessionId] = Session({
            vehicle: msg.sender,
            fleet: p.fleet,
            operatorId: operatorId,
            pricePerWh: op.pricePerWh,
            maxWh: maxWh,
            budget: budget,
            settledWh: 0,
            lastUpdate: uint64(block.timestamp),
            day: today,
            status: Status.Active
        });

        emit SessionStarted(sessionId, msg.sender, operatorId, maxWh, budget);
    }

    /// @notice İki tarafın da imzaladığı kümülatif sayaç değerini zincire yazar ve farkı operatöre öder.
    /// @dev Herkes çağırabilir (araç, istasyon veya bir relayer); güvenlik imzalardan gelir.
    function checkpoint(uint256 sessionId, uint256 cumulativeWh, bytes calldata stationSig, bytes calldata vehicleSig)
        external
    {
        Session storage s = sessions[sessionId];
        if (s.status != Status.Active) revert SessionNotActive();
        _settle(s, sessionId, cumulativeWh, stationSig, vehicleSig);
    }

    /// @notice İki tarafın imzaladığı son değerle oturumu kapatır, kalan bütçeyi filoya iade eder.
    function close(uint256 sessionId, uint256 finalWh, bytes calldata stationSig, bytes calldata vehicleSig) external {
        Session storage s = sessions[sessionId];
        if (s.status != Status.Active) revert SessionNotActive();
        if (finalWh != s.settledWh) _settle(s, sessionId, finalWh, stationSig, vehicleSig);
        else _verify(s, sessionId, finalWh, stationSig, vehicleSig); // yeni enerji yoksa bile iki taraf onaylamalı
        _finalize(s, sessionId, false);
    }

    /// @notice Bir taraf imzalamayı bıraktıysa, TIMEOUT sonrası oturum SON ORTAK DEĞERDEN kapanır.
    ///         Kimse tüm teminatı geri alamaz; ödenmiş enerji ödenmiş kalır.
    function closeAfterTimeout(uint256 sessionId) external {
        Session storage s = sessions[sessionId];
        if (s.status != Status.Active) revert SessionNotActive();
        if (block.timestamp < uint256(s.lastUpdate) + TIMEOUT) revert TimeoutNotReached();
        _finalize(s, sessionId, true);
    }

    // ==================================================================
    // Görünüm yardımcıları
    // ==================================================================

    /// @notice İstasyon ve aracın imzalayacağı EIP-712 özeti.
    function meterDigest(uint256 sessionId, uint256 cumulativeWh) public view returns (bytes32) {
        return _hashTypedDataV4(keccak256(abi.encode(METER_TYPEHASH, sessionId, cumulativeWh)));
    }

    /// @notice Arayüz için: operatöre şu ana kadar ödenen ve kilitli kalan tutar.
    function sessionAmounts(uint256 sessionId) external view returns (uint256 paid, uint256 locked) {
        Session storage s = sessions[sessionId];
        paid = s.settledWh * s.pricePerWh;
        locked = s.status == Status.Active ? s.budget - paid : 0;
    }

    // ==================================================================
    // İç fonksiyonlar
    // ==================================================================

    function _verify(
        Session storage s,
        uint256 sessionId,
        uint256 cumulativeWh,
        bytes calldata stationSig,
        bytes calldata vehicleSig
    ) internal view {
        bytes32 digest = meterDigest(sessionId, cumulativeWh);
        (address st,,) = digest.tryRecover(stationSig);
        if (st == address(0) || st != operators[s.operatorId].meterSigner) revert InvalidStationSignature();
        (address vh,,) = digest.tryRecover(vehicleSig);
        if (vh == address(0) || vh != s.vehicle) revert InvalidVehicleSignature();
    }

    function _settle(
        Session storage s,
        uint256 sessionId,
        uint256 cumulativeWh,
        bytes calldata stationSig,
        bytes calldata vehicleSig
    ) internal {
        if (cumulativeWh <= s.settledWh) revert ReadingNotIncreasing();
        if (cumulativeWh > s.maxWh) revert ReadingAboveLimit();
        _verify(s, sessionId, cumulativeWh, stationSig, vehicleSig);

        uint256 deltaWh = cumulativeWh - s.settledWh;
        uint256 amount = deltaWh * s.pricePerWh;

        s.settledWh = cumulativeWh;
        s.lastUpdate = uint64(block.timestamp);
        operatorEarnings[operators[s.operatorId].payout] += amount;

        emit Checkpoint(sessionId, cumulativeWh, deltaWh, amount);
    }

    function _finalize(Session storage s, uint256 sessionId, bool timedOut) internal {
        uint256 paid = s.settledWh * s.pricePerWh;
        uint256 refund = s.budget - paid;

        s.status = Status.Closed;
        fleetBalance[s.fleet] += refund;

        // Kullanılmayan kısım günlük limitten düşülür
        reservedOnDay[s.vehicle][s.day] -= refund;

        emit SessionClosed(sessionId, s.settledWh, paid, refund, timedOut);
    }

    function _send(address to, uint256 amount) internal {
        (bool ok,) = payable(to).call{value: amount}("");
        if (!ok) revert TransferFailed();
    }
}
