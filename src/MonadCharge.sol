// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {EIP712} from "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @title MonadCharge
/// @notice Plug & Charge (ISO 15118) uyumlu teminat ve ödeme katmanı.
///         Plug & Charge aracın kimliğini ve şarj yetkisini çözer; MonadCharge teminatı,
///         enerjiye göre ödemeyi ve kapanışı uygular.
///
///         - Filo, parayı ortak kasaya yatırır. Aracın (ajanın) cüzdanında yalnızca gas bulunur.
///         - Politika (filo, araç) çiftine bağlıdır: Wh fiyat tavanı, araç günlük limiti, operatör izin listesi.
///           Filo ayrıca bütün araçları için ortak bir günlük limit koyabilir.
///         - Operatör, istasyon / filo / araç / fiyat / azami Wh / son geçerlilik / nonce'u bağlayan bir EIP-712
///           teklifi imzalar. Araç teklifi kendi adına kabul eder; kontrat politikayı ve bakiyeyi doğrulayıp
///           teminatı ayrı bir oturum kaydına kilitler.
///         - Ajanın anahtarı ele geçirilse bile, açılabilecek her oturum bu kurallarla sınırlıdır.
/// @dev Hackathon prototipi. Denetlenmemiştir; yalnızca testnet içindir.
contract MonadCharge is EIP712, ReentrancyGuard {
    using ECDSA for bytes32;

    // ------------------------------------------------------------------
    // Sabitler
    // ------------------------------------------------------------------

    /// @notice Bir oturumun açılıştan itibaren en uzun ömrü.
    uint64 public constant MAX_SESSION_DURATION = 12 hours;
    /// @notice Bir oturumun en kısa ömrü.
    uint64 public constant MIN_SESSION_DURATION = 5 minutes;

    /// @notice İtiraz penceresinin kesin alt ve üst sınırları (dağıtımda sabitlenir).
    uint64 public constant MIN_DISPUTE_WINDOW = 30 seconds;
    uint64 public constant MAX_DISPUTE_WINDOW = 1 days;

    /// @notice Tek taraflı kapanışta ilk talepten sonra daha yüksek bir ortak fişin sunulabileceği süre.
    uint64 public immutable DISPUTE_WINDOW;

    /// @notice Rutin sayaç fişi: istasyon ve araç aynı mesajı imzalar.
    bytes32 public constant METER_TYPEHASH = keccak256("MeterReading(uint256 sessionId,uint256 cumulativeWh)");
    /// @notice Normal kapanış onayı. Ayrı tip olduğu için rutin bir sayaç fişi kapanış onayı yerine kullanılamaz.
    bytes32 public constant CLOSE_TYPEHASH = keccak256("CloseApproval(uint256 sessionId,uint256 finalWh)");

    bytes32 public constant OFFER_TYPEHASH = keccak256(
        "Offer(uint256 stationId,address fleet,address vehicle,uint256 pricePerWh,uint256 maxWh,uint256 expiry,uint256 nonce)"
    );

    // ------------------------------------------------------------------
    // Veri yapıları
    // ------------------------------------------------------------------

    struct Operator {
        address owner; // yönetim anahtarı
        address payout; // alacakların gönderildiği adres
        address offerSigner; // teklifleri imzalayan anahtar
        bool active;
    }

    struct Station {
        uint256 operatorId;
        address meterSigner; // istasyon sayacının imza anahtarı
        bool active;
    }

    /// @notice (filo, araç) çiftine özel kurallar.
    struct Policy {
        uint256 maxPricePerWh; // wei / Wh tavanı
        uint256 dailyCap; // aracın UTC günü başına en fazla rezervasyonu (wei)
        bool active;
    }

    /// @notice Operatörün imzaladığı şarj teklifi.
    struct Offer {
        uint256 stationId;
        address fleet;
        address vehicle;
        uint256 pricePerWh;
        uint256 maxWh;
        uint256 expiry; // unix saniye; bu andan sonra kabul edilemez
        uint256 nonce; // operatör başına tek kullanımlık
    }

    /// @notice Active → Closing (yalnızca tek taraflı kapanışta) → Closed.
    enum Status {
        None,
        Active,
        Closing,
        Closed
    }

    /// @dev 7 depolama yuvasına sığacak şekilde sıkıştırılmıştır.
    struct Session {
        address fleet;
        uint64 day; // rezervasyonun sayıldığı UTC günü
        uint32 operatorId;
        address vehicle; // açılışta sabitlenen araç imzacısı
        uint64 openedAt;
        uint32 stationId;
        address stationSigner; // açılışta sabitlenen istasyon imzacısı
        uint64 expiresAt; // oturum son tarihi
        address payout; // açılışta sabitlenen operatör ödeme adresi
        uint64 disputeEndsAt; // tek taraflı kapanışta itiraz penceresinin sonu
        Status status;
        uint128 pricePerWh; // açılışta sabitlenir
        uint64 maxWh;
        uint64 settledWh; // zincirde mahsup edilmiş kümülatif Wh
        uint64 closingWh; // tek taraflı kapanışta en yüksek geçerli talep
        uint192 collateral; // maxWh * pricePerWh, filo kasasından ayrıldı
        uint256 withdrawn; // operatörün bu oturumdan çektiği tutar
    }

    // ------------------------------------------------------------------
    // Durum
    // ------------------------------------------------------------------

    uint256 public operatorCount;
    uint256 public stationCount;
    uint256 public sessionCount;

    mapping(uint256 => Operator) public operators;
    mapping(uint256 => Station) public stations;
    mapping(uint256 => Session) internal _sessions;

    /// @notice Filonun ortak kasadaki serbest bakiyesi.
    mapping(address => uint256) public fleetBalance;
    /// @notice Filonun tüm araçları için UTC günü başına ortak limit (0 = filo düzeyinde limit yok).
    mapping(address => uint256) public fleetDailyCap;
    /// @notice filo => araç => politika
    mapping(address => mapping(address => Policy)) public policies;
    /// @notice filo => araç => operatör => izin
    mapping(address => mapping(address => mapping(uint256 => bool))) public operatorAllowed;
    /// @notice filo => araç => UTC günü => rezerve edilen tutar (açık oturumlar dahil)
    mapping(address => mapping(address => mapping(uint64 => uint256))) public vehicleReservedOnDay;
    /// @notice filo => UTC günü => rezerve edilen tutar (bütün araçlar)
    mapping(address => mapping(uint64 => uint256)) public fleetReservedOnDay;
    /// @notice operatör => nonce => kullanıldı mı
    mapping(uint256 => mapping(uint256 => bool)) public nonceUsed;

    // ------------------------------------------------------------------
    // Olaylar
    // ------------------------------------------------------------------

    event OperatorRegistered(uint256 indexed operatorId, address indexed owner, address payout, address offerSigner);
    event OperatorUpdated(uint256 indexed operatorId, address payout, address offerSigner, bool active);
    event StationRegistered(uint256 indexed stationId, uint256 indexed operatorId, address meterSigner);
    event StationUpdated(uint256 indexed stationId, address meterSigner, bool active);
    event FleetDeposit(address indexed fleet, uint256 amount);
    event FleetWithdraw(address indexed fleet, uint256 amount);
    event FleetDailyCapSet(address indexed fleet, uint256 dailyCap);
    event PolicySet(
        address indexed fleet, address indexed vehicle, uint256 maxPricePerWh, uint256 dailyCap, bool active
    );
    event OperatorAllowed(address indexed fleet, address indexed vehicle, uint256 indexed operatorId, bool allowed);
    event SessionOpened(
        uint256 indexed sessionId,
        address indexed fleet,
        address indexed vehicle,
        uint256 stationId,
        uint256 pricePerWh,
        uint256 maxWh,
        uint256 collateral,
        uint64 expiresAt
    );
    event Settled(uint256 indexed sessionId, uint256 cumulativeWh, uint256 deltaWh, uint256 credited);
    event CloseStarted(uint256 indexed sessionId, address indexed by, uint256 claimedWh, uint64 disputeEndsAt);
    event CloseDisputed(uint256 indexed sessionId, address indexed by, uint256 claimedWh);
    event SessionClosed(uint256 indexed sessionId, uint256 finalWh, uint256 paid, uint256 refunded, bool unilateral);
    event CreditWithdrawn(uint256 indexed sessionId, address indexed payout, uint256 amount);

    // ------------------------------------------------------------------
    // Hatalar
    // ------------------------------------------------------------------

    error NotOperatorOwner();
    error OperatorInactive();
    error StationInactive();
    error ZeroAddress();
    error ZeroAmount();
    error InsufficientFleetBalance(uint256 required, uint256 available);
    error PolicyInactive();
    error NotOfferVehicle();
    error OperatorNotAllowed();
    error PriceAbovePolicy(uint256 price, uint256 maxPrice);
    error VehicleDailyCapExceeded(uint256 requested, uint256 remaining);
    error FleetDailyCapExceeded(uint256 requested, uint256 remaining);
    error OfferExpired();
    error NonceAlreadyUsed();
    error InvalidOfferSignature();
    error InvalidDuration();
    error InvalidDisputeWindow();
    error ValueTooLarge();
    error SessionNotActive();
    error SessionNotClosing();
    error SessionAlreadyClosed();
    error SessionExpired();
    error NotSessionParty();
    error NotPayout();
    error StaleReading(uint256 submittedWh, uint256 currentWh);
    error ReadingAboveLimit(uint256 submittedWh, uint256 maxWh);
    error InvalidStationSignature();
    error InvalidVehicleSignature();
    error DisputeWindowOpen(uint64 endsAt);
    error DisputeWindowClosed();
    error NothingToWithdraw();
    error TransferFailed();

    constructor(uint64 disputeWindow) EIP712("MonadCharge", "2") {
        if (disputeWindow < MIN_DISPUTE_WINDOW || disputeWindow > MAX_DISPUTE_WINDOW) revert InvalidDisputeWindow();
        DISPUTE_WINDOW = disputeWindow;
    }

    // ==================================================================
    // Operatör ve istasyon
    // ==================================================================

    function registerOperator(address payout, address offerSigner) external returns (uint256 operatorId) {
        if (payout == address(0) || offerSigner == address(0)) revert ZeroAddress();
        if (operatorCount >= type(uint32).max) revert ValueTooLarge();
        operatorId = ++operatorCount;
        operators[operatorId] = Operator(msg.sender, payout, offerSigner, true);
        emit OperatorRegistered(operatorId, msg.sender, payout, offerSigner);
    }

    /// @notice Değişiklikler yalnızca yeni oturumları etkiler; açık oturumların ödeme adresi açılışta sabitlenir.
    function updateOperator(uint256 operatorId, address payout, address offerSigner, bool active) external {
        Operator storage op = operators[operatorId];
        if (op.owner != msg.sender) revert NotOperatorOwner();
        if (payout == address(0) || offerSigner == address(0)) revert ZeroAddress();
        op.payout = payout;
        op.offerSigner = offerSigner;
        op.active = active;
        emit OperatorUpdated(operatorId, payout, offerSigner, active);
    }

    function registerStation(uint256 operatorId, address meterSigner) external returns (uint256 stationId) {
        if (operators[operatorId].owner != msg.sender) revert NotOperatorOwner();
        if (meterSigner == address(0)) revert ZeroAddress();
        if (stationCount >= type(uint32).max) revert ValueTooLarge();
        stationId = ++stationCount;
        stations[stationId] = Station(operatorId, meterSigner, true);
        emit StationRegistered(stationId, operatorId, meterSigner);
    }

    /// @notice Sayaç anahtarı değişirse açık oturumlar eski (açılışta sabitlenen) anahtarla devam eder.
    function updateStation(uint256 stationId, address meterSigner, bool active) external {
        Station storage st = stations[stationId];
        if (operators[st.operatorId].owner != msg.sender) revert NotOperatorOwner();
        if (meterSigner == address(0)) revert ZeroAddress();
        st.meterSigner = meterSigner;
        st.active = active;
        emit StationUpdated(stationId, meterSigner, active);
    }

    // ==================================================================
    // Filo kasası ve politika
    // ==================================================================

    function deposit() external payable {
        if (msg.value == 0) revert ZeroAmount();
        fleetBalance[msg.sender] += msg.value;
        emit FleetDeposit(msg.sender, msg.value);
    }

    /// @notice Yalnızca serbest bakiye çekilebilir; açık oturumlara kilitli teminat çekilemez.
    function withdraw(uint256 amount) external nonReentrant {
        if (amount == 0) revert ZeroAmount();
        uint256 bal = fleetBalance[msg.sender];
        if (amount > bal) revert InsufficientFleetBalance(amount, bal);
        fleetBalance[msg.sender] = bal - amount;
        _send(msg.sender, amount);
        emit FleetWithdraw(msg.sender, amount);
    }

    function setFleetDailyCap(uint256 dailyCap) external {
        fleetDailyCap[msg.sender] = dailyCap;
        emit FleetDailyCapSet(msg.sender, dailyCap);
    }

    /// @notice Politika msg.sender (filo) ile araç çiftine yazılır; başka bir filo bu kaydı değiştiremez.
    function setPolicy(address vehicle, uint256 maxPricePerWh, uint256 dailyCap, bool active) external {
        if (vehicle == address(0)) revert ZeroAddress();
        policies[msg.sender][vehicle] = Policy(maxPricePerWh, dailyCap, active);
        emit PolicySet(msg.sender, vehicle, maxPricePerWh, dailyCap, active);
    }

    function setOperatorAllowed(address vehicle, uint256 operatorId, bool allowed) external {
        operatorAllowed[msg.sender][vehicle][operatorId] = allowed;
        emit OperatorAllowed(msg.sender, vehicle, operatorId, allowed);
    }

    // ==================================================================
    // Teklif kabulü ve oturum açılışı
    // ==================================================================

    /// @notice Araç, operatörün imzalı teklifini kendi adına kabul eder ve teminatı kilitler.
    /// @param offer Operatörün imzaladığı teklif.
    /// @param operatorSig Operatörün `offerSigner` anahtarının EIP-712 imzası.
    /// @param duration Oturumun ömrü (saniye), [MIN_SESSION_DURATION, MAX_SESSION_DURATION] aralığında.
    function openSession(Offer calldata offer, bytes calldata operatorSig, uint64 duration)
        external
        returns (uint256 sessionId)
    {
        if (msg.sender != offer.vehicle) revert NotOfferVehicle();
        if (duration < MIN_SESSION_DURATION || duration > MAX_SESSION_DURATION) revert InvalidDuration();
        if (block.timestamp > offer.expiry) revert OfferExpired();
        if (offer.pricePerWh == 0 || offer.maxWh == 0) revert ZeroAmount();
        if (offer.pricePerWh > type(uint128).max || offer.maxWh > type(uint64).max) revert ValueTooLarge();

        (uint256 operatorId, address meterSigner, address payout) = _checkOffer(offer, operatorSig);
        (uint256 collateral, uint64 today) = _applyPolicyAndLock(offer, operatorId);

        sessionId = ++sessionCount;
        Session storage s = _sessions[sessionId];
        s.fleet = offer.fleet;
        s.vehicle = offer.vehicle;
        s.stationSigner = meterSigner;
        s.payout = payout;
        s.operatorId = uint32(operatorId);
        s.stationId = uint32(offer.stationId);
        s.pricePerWh = uint128(offer.pricePerWh);
        s.maxWh = uint64(offer.maxWh);
        s.collateral = uint192(collateral);
        s.day = today;
        s.openedAt = uint64(block.timestamp);
        s.expiresAt = uint64(block.timestamp) + duration;
        s.status = Status.Active;

        _emitOpened(sessionId, s);
    }

    /// @dev İstasyon / operatör durumunu, imzayı ve nonce'u doğrular; nonce'u tüketir.
    function _checkOffer(Offer calldata offer, bytes calldata operatorSig)
        internal
        returns (uint256 operatorId, address meterSigner, address payout)
    {
        Station storage st = stations[offer.stationId];
        if (!st.active) revert StationInactive();
        operatorId = st.operatorId;
        Operator storage op = operators[operatorId];
        if (!op.active) revert OperatorInactive();

        if (nonceUsed[operatorId][offer.nonce]) revert NonceAlreadyUsed();
        (address signer,,) = offerDigest(offer).tryRecover(operatorSig);
        if (signer == address(0) || signer != op.offerSigner) revert InvalidOfferSignature();
        nonceUsed[operatorId][offer.nonce] = true;

        meterSigner = st.meterSigner;
        payout = op.payout;
    }

    /// @dev Filo politikasını uygular, günlük rezervasyonu yazar ve teminatı filo kasasından ayırır.
    function _applyPolicyAndLock(Offer calldata offer, uint256 operatorId)
        internal
        returns (uint256 collateral, uint64 today)
    {
        Policy storage p = policies[offer.fleet][offer.vehicle];
        if (!p.active) revert PolicyInactive();
        if (!operatorAllowed[offer.fleet][offer.vehicle][operatorId]) revert OperatorNotAllowed();
        if (offer.pricePerWh > p.maxPricePerWh) revert PriceAbovePolicy(offer.pricePerWh, p.maxPricePerWh);

        collateral = offer.maxWh * offer.pricePerWh;
        today = currentDay();
        _reserve(offer.fleet, offer.vehicle, p.dailyCap, today, collateral);

        uint256 bal = fleetBalance[offer.fleet];
        if (bal < collateral) revert InsufficientFleetBalance(collateral, bal);
        fleetBalance[offer.fleet] = bal - collateral;
    }

    // ==================================================================
    // Çift imzalı fiş ve mahsup
    // ==================================================================

    /// @notice İstasyon ve aracın ortak imzaladığı kümülatif sayaç fişini mahsup eder.
    ///         Önceki değerden sonraki fark yalnızca bu oturumun çekilebilir alacağına yazılır;
    ///         ortak filo kasasına dokunulmaz (teminat açılışta ayrılmıştır).
    /// @dev Herkes gönderebilir; güvenlik iki imzadan gelir. Normalde operatör gönderir ve gas'ı öder.
    function settle(uint256 sessionId, uint256 cumulativeWh, bytes calldata stationSig, bytes calldata vehicleSig)
        external
    {
        Session storage s = _sessions[sessionId];
        if (s.status != Status.Active) revert SessionNotActive();
        if (block.timestamp > s.expiresAt) revert SessionExpired();
        if (cumulativeWh <= s.settledWh) revert StaleReading(cumulativeWh, s.settledWh);
        if (cumulativeWh > s.maxWh) revert ReadingAboveLimit(cumulativeWh, s.maxWh);
        _verifyPair(s, meterDigest(sessionId, cumulativeWh), stationSig, vehicleSig);

        uint256 deltaWh = cumulativeWh - s.settledWh;
        s.settledWh = uint64(cumulativeWh);
        emit Settled(sessionId, cumulativeWh, deltaWh, deltaWh * s.pricePerWh);
    }

    /// @notice Operatör, oturumun mahsup edilmiş ama henüz çekilmemiş alacağını ayrı bir işlemle çeker.
    function withdrawCredit(uint256 sessionId) external nonReentrant returns (uint256 amount) {
        Session storage s = _sessions[sessionId];
        if (msg.sender != s.payout) revert NotPayout();
        amount = uint256(s.settledWh) * s.pricePerWh - s.withdrawn;
        if (amount == 0) revert NothingToWithdraw();
        s.withdrawn += amount;
        _send(msg.sender, amount);
        emit CreditWithdrawn(sessionId, msg.sender, amount);
    }

    // ==================================================================
    // Kapanış
    // ==================================================================

    /// @notice Normal kapanış: iki taraf ayrı bir EIP-712 CloseApproval(sessionId, finalWh) imzalar.
    ///         Kalan fark alacağa yazılır, kullanılmayan teminat hemen filo kasasına döner.
    ///         Tek taraflı kapanış sürerken de (Closing) iki taraf anlaşırsa itiraz beklenmeden kapatılabilir.
    /// @dev Normalde araç gönderir ve gas'ı öder.
    function closeWithApproval(uint256 sessionId, uint256 finalWh, bytes calldata stationSig, bytes calldata vehicleSig)
        external
    {
        Session storage s = _sessions[sessionId];
        Status st = s.status;
        if (st != Status.Active && st != Status.Closing) revert SessionNotActive();
        uint256 floor = st == Status.Closing ? s.closingWh : s.settledWh;
        if (finalWh < floor) revert StaleReading(finalWh, floor);
        if (finalWh > s.maxWh) revert ReadingAboveLimit(finalWh, s.maxWh);
        _verifyPair(s, closeDigest(sessionId, finalWh), stationSig, vehicleSig);

        _finalize(s, sessionId, finalWh, false);
    }

    /// @notice Tek taraflı kapanış. Oturumun bir tarafı (araç, filo, operatör ödeme adresi veya istasyon imzacısı)
    ///         elindeki en güncel çift imzalı sayaç fişini sunar ve sabit DISPUTE_WINDOW süresini başlatır.
    ///         `cumulativeWh == settledWh` ise imza gerekmez (zincirdeki son değerle kapanış talebi).
    /// @dev Gas'ı talebi gönderen taraf öder.
    function startClose(uint256 sessionId, uint256 cumulativeWh, bytes calldata stationSig, bytes calldata vehicleSig)
        external
    {
        Session storage s = _sessions[sessionId];
        if (s.status != Status.Active) revert SessionNotActive();
        if (msg.sender != s.vehicle && msg.sender != s.fleet && msg.sender != s.payout && msg.sender != s.stationSigner)
        revert NotSessionParty();

        if (cumulativeWh != s.settledWh) {
            if (cumulativeWh < s.settledWh) revert StaleReading(cumulativeWh, s.settledWh);
            if (cumulativeWh > s.maxWh) revert ReadingAboveLimit(cumulativeWh, s.maxWh);
            _verifyPair(s, meterDigest(sessionId, cumulativeWh), stationSig, vehicleSig);
        }

        uint64 endsAt = uint64(block.timestamp) + DISPUTE_WINDOW;
        s.status = Status.Closing;
        s.closingWh = uint64(cumulativeWh);
        s.disputeEndsAt = endsAt;
        emit CloseStarted(sessionId, msg.sender, cumulativeWh, endsAt);
    }

    /// @notice İtiraz: pencere açıkken daha yüksek geçerli bir çift imzalı fiş sunulur. Pencere uzamaz.
    /// @dev Gas'ı itirazı gönderen öder (genelde zincire henüz yazılmamış fişi elinde tutan operatör).
    function dispute(uint256 sessionId, uint256 cumulativeWh, bytes calldata stationSig, bytes calldata vehicleSig)
        external
    {
        Session storage s = _sessions[sessionId];
        if (s.status != Status.Closing) revert SessionNotClosing();
        if (block.timestamp >= s.disputeEndsAt) revert DisputeWindowClosed();
        if (cumulativeWh <= s.closingWh) revert StaleReading(cumulativeWh, s.closingWh);
        if (cumulativeWh > s.maxWh) revert ReadingAboveLimit(cumulativeWh, s.maxWh);
        _verifyPair(s, meterDigest(sessionId, cumulativeWh), stationSig, vehicleSig);

        s.closingWh = uint64(cumulativeWh);
        emit CloseDisputed(sessionId, msg.sender, cumulativeWh);
    }

    /// @notice Pencere dolunca en güncel geçerli fiş üzerinden hesaplaşır ve kullanılmayan teminatı bir kez iade eder.
    /// @dev Herkes çağırabilir; gas'ı gönderen öder.
    function finalizeClose(uint256 sessionId) external {
        Session storage s = _sessions[sessionId];
        if (s.status != Status.Closing) revert SessionNotClosing();
        if (block.timestamp < s.disputeEndsAt) revert DisputeWindowOpen(s.disputeEndsAt);
        _finalize(s, sessionId, s.closingWh, true);
    }

    // ==================================================================
    // Görünümler
    // ==================================================================

    /// @notice UTC günü: block.timestamp / 1 days. Gün 00:00:00 UTC'de değişir.
    function currentDay() public view returns (uint64) {
        return uint64(block.timestamp / 1 days);
    }

    /// @dev Offer yalnızca statik alanlardan oluştuğu için abi.encode(TYPEHASH, offer) EIP-712 hashStruct ile aynıdır.
    function offerDigest(Offer calldata offer) public view returns (bytes32) {
        return _hashTypedDataV4(keccak256(abi.encode(OFFER_TYPEHASH, offer)));
    }

    function meterDigest(uint256 sessionId, uint256 cumulativeWh) public view returns (bytes32) {
        return _hashTypedDataV4(keccak256(abi.encode(METER_TYPEHASH, sessionId, cumulativeWh)));
    }

    function closeDigest(uint256 sessionId, uint256 finalWh) public view returns (bytes32) {
        return _hashTypedDataV4(keccak256(abi.encode(CLOSE_TYPEHASH, sessionId, finalWh)));
    }

    function getSession(uint256 sessionId) external view returns (Session memory) {
        return _sessions[sessionId];
    }

    /// @notice Operatörün bu oturumdan şu anda çekebileceği tutar.
    function withdrawable(uint256 sessionId) external view returns (uint256) {
        Session storage s = _sessions[sessionId];
        return uint256(s.settledWh) * s.pricePerWh - s.withdrawn;
    }

    /// @notice Oturumda hâlâ kilitli olan (mahsup edilmemiş, iade edilmemiş) teminat.
    function lockedCollateral(uint256 sessionId) public view returns (uint256) {
        Session storage s = _sessions[sessionId];
        if (s.status != Status.Active && s.status != Status.Closing) return 0;
        return uint256(s.collateral) - uint256(s.settledWh) * s.pricePerWh;
    }

    /// @notice Aracın bugün açabileceği en fazla ek teminat (araç ve filo limitlerinin küçüğü).
    function remainingToday(address fleet, address vehicle) external view returns (uint256) {
        uint64 today = currentDay();
        uint256 vCap = policies[fleet][vehicle].dailyCap;
        uint256 vUsed = vehicleReservedOnDay[fleet][vehicle][today];
        uint256 rem = vCap > vUsed ? vCap - vUsed : 0;
        uint256 fCap = fleetDailyCap[fleet];
        if (fCap != 0) {
            uint256 fUsed = fleetReservedOnDay[fleet][today];
            uint256 fRem = fCap > fUsed ? fCap - fUsed : 0;
            if (fRem < rem) rem = fRem;
        }
        return rem;
    }

    // ==================================================================
    // İç fonksiyonlar
    // ==================================================================

    /// @dev Rezervasyon açılış gününe yazılır. Açık oturumların teminatı, kapanana kadar o günün limitinden düşülmüş kalır.
    function _reserve(address fleet, address vehicle, uint256 vehicleCap, uint64 day, uint256 amount) internal {
        uint256 vUsed = vehicleReservedOnDay[fleet][vehicle][day];
        uint256 vRem = vehicleCap > vUsed ? vehicleCap - vUsed : 0;
        if (amount > vRem) revert VehicleDailyCapExceeded(amount, vRem);

        uint256 fCap = fleetDailyCap[fleet];
        uint256 fUsed = fleetReservedOnDay[fleet][day];
        if (fCap != 0) {
            uint256 fRem = fCap > fUsed ? fCap - fUsed : 0;
            if (amount > fRem) revert FleetDailyCapExceeded(amount, fRem);
        }

        vehicleReservedOnDay[fleet][vehicle][day] = vUsed + amount;
        fleetReservedOnDay[fleet][day] = fUsed + amount;
    }

    /// @dev İstasyon ve araç imzalarını açılışta sabitlenen anahtarlara karşı doğrular.
    function _verifyPair(Session storage s, bytes32 digest, bytes calldata stationSig, bytes calldata vehicleSig)
        internal
        view
    {
        (address st,,) = digest.tryRecover(stationSig);
        if (st == address(0) || st != s.stationSigner) revert InvalidStationSignature();
        (address vh,,) = digest.tryRecover(vehicleSig);
        if (vh == address(0) || vh != s.vehicle) revert InvalidVehicleSignature();
    }

    /// @dev Son değeri alacağa yazar, kullanılmayan teminatı filo kasasına bir kez iade eder
    ///      ve iade edilen kısmı açılış gününün rezervasyonundan düşer.
    function _finalize(Session storage s, uint256 sessionId, uint256 finalWh, bool unilateral) internal {
        s.settledWh = uint64(finalWh);
        s.status = Status.Closed;

        uint256 paid = finalWh * s.pricePerWh;
        uint256 refund = uint256(s.collateral) - paid;
        fleetBalance[s.fleet] += refund;
        vehicleReservedOnDay[s.fleet][s.vehicle][s.day] -= refund;
        fleetReservedOnDay[s.fleet][s.day] -= refund;

        emit SessionClosed(sessionId, finalWh, paid, refund, unilateral);
    }

    function _emitOpened(uint256 sessionId, Session storage s) internal {
        emit SessionOpened(sessionId, s.fleet, s.vehicle, s.stationId, s.pricePerWh, s.maxWh, s.collateral, s.expiresAt);
    }

    function _send(address to, uint256 amount) internal {
        (bool ok,) = payable(to).call{value: amount}("");
        if (!ok) revert TransferFailed();
    }
}
