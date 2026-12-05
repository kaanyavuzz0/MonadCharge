// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {StdInvariant} from "forge-std/StdInvariant.sol";
import {MonadCharge} from "../src/MonadCharge.sol";

/// @dev Rastgele sırayla açılış, mahsup, kapanış, itiraz, sonlandırma, çekim ve zaman ilerletme yapan aktör.
contract Handler is Test {
    MonadCharge public hub;
    address public fleet;
    address public vehicle;
    address public payout;
    uint256 public stationId;
    uint256 vehiclePk;
    uint256 stationPk;
    uint256 offerPk;
    uint256 nonce;

    uint256[] public ids;
    /// sessionId => en yüksek ortak imzalı Wh (zincire yazılmış olsun ya da olmasın)
    mapping(uint256 => uint256) public signedWh;
    uint256 public totalWithdrawnByOperator;

    uint256 constant PRICE = 1e12;
    uint256 constant MAX_WH = 20_000;

    constructor(
        MonadCharge hub_,
        address fleet_,
        uint256 vehiclePk_,
        uint256 stationPk_,
        uint256 offerPk_,
        address payout_,
        uint256 stationId_
    ) {
        hub = hub_;
        fleet = fleet_;
        vehiclePk = vehiclePk_;
        vehicle = vm.addr(vehiclePk_);
        stationPk = stationPk_;
        offerPk = offerPk_;
        payout = payout_;
        stationId = stationId_;
    }

    function idsLength() external view returns (uint256) {
        return ids.length;
    }

    function _sign(uint256 pk, bytes32 d) internal pure returns (bytes memory) {
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(pk, d);
        return abi.encodePacked(r, s, v);
    }

    function _pick(uint256 seed) internal view returns (uint256 id, bool ok) {
        if (ids.length == 0) return (0, false);
        return (ids[seed % ids.length], true);
    }

    function open() external {
        MonadCharge.Offer memory o = MonadCharge.Offer({
            stationId: stationId,
            fleet: fleet,
            vehicle: vehicle,
            pricePerWh: PRICE,
            maxWh: MAX_WH,
            expiry: block.timestamp + 1 hours,
            nonce: ++nonce
        });
        if (hub.remainingToday(fleet, vehicle) < PRICE * MAX_WH) return;
        if (hub.fleetBalance(fleet) < PRICE * MAX_WH) return;
        bytes memory sig = _sign(offerPk, hub.offerDigest(o));
        vm.prank(vehicle);
        ids.push(hub.openSession(o, sig, 1 hours));
    }

    /// Araç ve istasyon yeni bir ortak fiş imzalar (zincire yazılmaz).
    function charge(uint256 seed, uint256 wh) external {
        (uint256 id, bool ok) = _pick(seed);
        if (!ok) return;
        MonadCharge.Session memory s = hub.getSession(id);
        if (s.status != MonadCharge.Status.Active) return;
        uint256 cur = signedWh[id];
        if (cur >= MAX_WH) return;
        signedWh[id] = bound(wh, cur + 1, MAX_WH);
    }

    function settle(uint256 seed) external {
        (uint256 id, bool ok) = _pick(seed);
        if (!ok) return;
        MonadCharge.Session memory s = hub.getSession(id);
        uint256 wh = signedWh[id];
        if (s.status != MonadCharge.Status.Active || wh <= s.settledWh || block.timestamp > s.expiresAt) return;
        bytes32 d = hub.meterDigest(id, wh);
        vm.prank(payout);
        hub.settle(id, wh, _sign(stationPk, d), _sign(vehiclePk, d));
    }

    function startCloseStale(uint256 seed) external {
        (uint256 id, bool ok) = _pick(seed);
        if (!ok) return;
        MonadCharge.Session memory s = hub.getSession(id);
        if (s.status != MonadCharge.Status.Active) return;
        vm.prank(vehicle);
        hub.startClose(id, s.settledWh, "", "");
    }

    function dispute(uint256 seed) external {
        (uint256 id, bool ok) = _pick(seed);
        if (!ok) return;
        MonadCharge.Session memory s = hub.getSession(id);
        uint256 wh = signedWh[id];
        if (s.status != MonadCharge.Status.Closing || wh <= s.closingWh || block.timestamp >= s.disputeEndsAt) return;
        bytes32 d = hub.meterDigest(id, wh);
        vm.prank(payout);
        hub.dispute(id, wh, _sign(stationPk, d), _sign(vehiclePk, d));
    }

    function closeCooperative(uint256 seed) external {
        (uint256 id, bool ok) = _pick(seed);
        if (!ok) return;
        MonadCharge.Session memory s = hub.getSession(id);
        uint256 wh = signedWh[id];
        if (s.status != MonadCharge.Status.Active && s.status != MonadCharge.Status.Closing) return;
        if (wh < s.settledWh || (s.status == MonadCharge.Status.Closing && wh < s.closingWh)) return;
        bytes32 d = hub.closeDigest(id, wh);
        vm.prank(vehicle);
        hub.closeWithApproval(id, wh, _sign(stationPk, d), _sign(vehiclePk, d));
    }

    function finalize(uint256 seed) external {
        (uint256 id, bool ok) = _pick(seed);
        if (!ok) return;
        MonadCharge.Session memory s = hub.getSession(id);
        if (s.status != MonadCharge.Status.Closing || block.timestamp < s.disputeEndsAt) return;
        hub.finalizeClose(id);
    }

    function withdraw(uint256 seed) external {
        (uint256 id, bool ok) = _pick(seed);
        if (!ok) return;
        if (hub.withdrawable(id) == 0) return;
        vm.prank(payout);
        totalWithdrawnByOperator += hub.withdrawCredit(id);
    }

    function warp(uint256 secs) external {
        vm.warp(block.timestamp + bound(secs, 1, 30 minutes));
    }
}

contract InvariantsTest is StdInvariant, Test {
    MonadCharge hub;
    Handler handler;
    address fleet = makeAddr("fleet");
    address payout = makeAddr("payout");
    uint256 constant DEPOSIT = 1 ether;

    function setUp() public {
        vm.warp(1_796_472_000);
        hub = new MonadCharge(10 minutes);
        uint256 vehiclePk = 0xB0B;
        uint256 stationPk = 0x5A1;
        uint256 offerPk = 0x0FF1;

        uint256 opId = hub.registerOperator(payout, vm.addr(offerPk));
        uint256 stId = hub.registerStation(opId, vm.addr(stationPk));

        vm.deal(fleet, DEPOSIT);
        vm.startPrank(fleet);
        hub.deposit{value: DEPOSIT}();
        hub.setPolicy(vm.addr(vehiclePk), 1e12, 0.2 ether, true);
        hub.setOperatorAllowed(vm.addr(vehiclePk), opId, true);
        vm.stopPrank();

        handler = new Handler(hub, fleet, vehiclePk, stationPk, offerPk, payout, stId);
        targetContract(address(handler));
    }

    /// Kontratın bakiyesi = serbest filo bakiyesi + kilitli teminat + çekilmemiş alacak.
    function invariant_BalanceConserved() public view {
        uint256 total = hub.fleetBalance(fleet);
        uint256 n = handler.idsLength();
        for (uint256 i; i < n; ++i) {
            uint256 id = handler.ids(i);
            total += hub.lockedCollateral(id) + hub.withdrawable(id);
        }
        assertEq(address(hub).balance, total);
        assertEq(DEPOSIT, address(hub).balance + payout.balance);
        assertEq(payout.balance, handler.totalWithdrawnByOperator());
    }

    /// Her oturumda: mahsup ≤ ortak imzalı ≤ maxWh; ödenen ≤ teminat; kapalı oturumda kilitli teminat yok.
    function invariant_SessionBounds() public view {
        uint256 n = handler.idsLength();
        for (uint256 i; i < n; ++i) {
            uint256 id = handler.ids(i);
            MonadCharge.Session memory s = hub.getSession(id);
            assertLe(s.settledWh, handler.signedWh(id));
            assertLe(s.settledWh, s.maxWh);
            assertLe(uint256(s.settledWh) * s.pricePerWh, s.collateral);
            assertLe(s.withdrawn, uint256(s.settledWh) * s.pricePerWh);
            if (s.status == MonadCharge.Status.Closed) assertEq(hub.lockedCollateral(id), 0);
            if (s.status == MonadCharge.Status.Closing) assertGe(s.closingWh, s.settledWh);
        }
    }
}
