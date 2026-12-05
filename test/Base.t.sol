// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {MonadCharge} from "../src/MonadCharge.sol";

/// @dev Ortak kurulum: iki operatör (op1 ucuz, op2 pahalı), birer istasyon, bir filo ve bir araç.
abstract contract Base is Test {
    MonadCharge hub;

    uint256 constant OP1_SIGNER_PK = 0x0FF1;
    uint256 constant OP2_SIGNER_PK = 0x0FF2;
    uint256 constant STATION1_PK = 0x5A1;
    uint256 constant STATION2_PK = 0x5A2;
    uint256 constant VEHICLE_PK = 0xB0B;
    uint256 constant ATTACKER_PK = 0xBAD;

    address op1Owner = makeAddr("op1Owner");
    address op2Owner = makeAddr("op2Owner");
    address op1Payout = makeAddr("op1Payout");
    address op2Payout = makeAddr("op2Payout");
    address fleet = makeAddr("fleet");
    address otherFleet = makeAddr("otherFleet");
    address vehicle = vm.addr(VEHICLE_PK);
    address station1 = vm.addr(STATION1_PK);
    address station2 = vm.addr(STATION2_PK);

    uint256 constant PRICE1 = 1e12; // 0.000001 MON / Wh  (1 kWh = 0.001 MON)
    uint256 constant PRICE2 = 3e12; // tavanın üstünde
    uint256 constant MAX_PRICE = 2e12;
    uint256 constant MAX_WH = 50_000; // 50 kWh
    uint256 constant COLLATERAL1 = MAX_WH * PRICE1; // 0.05 MON
    uint256 constant VEHICLE_CAP = 2 * COLLATERAL1; // günde iki tam oturum
    uint256 constant DEPOSIT = 1 ether;
    uint64 constant DURATION = 1 hours;
    uint64 constant DISPUTE_WINDOW = 10 minutes;

    uint256 opId1;
    uint256 opId2;
    uint256 stId1;
    uint256 stId2;
    uint256 nextNonce = 1;

    function setUp() public virtual {
        // 2026-12-05 12:00:00 UTC
        vm.warp(1_796_472_000);
        hub = _deploy();

        vm.prank(op1Owner);
        opId1 = hub.registerOperator(op1Payout, vm.addr(OP1_SIGNER_PK));
        vm.prank(op1Owner);
        stId1 = hub.registerStation(opId1, station1);
        vm.prank(op2Owner);
        opId2 = hub.registerOperator(op2Payout, vm.addr(OP2_SIGNER_PK));
        vm.prank(op2Owner);
        stId2 = hub.registerStation(opId2, station2);

        vm.deal(fleet, 10 ether);
        vm.startPrank(fleet);
        hub.deposit{value: DEPOSIT}();
        hub.setPolicy(vehicle, MAX_PRICE, VEHICLE_CAP, true);
        hub.setOperatorAllowed(vehicle, opId1, true);
        hub.setOperatorAllowed(vehicle, opId2, true);
        vm.stopPrank();
    }

    function _deploy() internal virtual returns (MonadCharge) {
        return new MonadCharge(DISPUTE_WINDOW);
    }

    // ---------------- teklif yardımcıları ----------------

    function _offer(uint256 stationId, uint256 price) internal returns (MonadCharge.Offer memory o) {
        o = MonadCharge.Offer({
            stationId: stationId,
            fleet: fleet,
            vehicle: vehicle,
            pricePerWh: price,
            maxWh: MAX_WH,
            expiry: block.timestamp + 10 minutes,
            nonce: nextNonce++
        });
    }

    function _signOffer(uint256 pk, MonadCharge.Offer memory o) internal view returns (bytes memory) {
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(pk, hub.offerDigest(o));
        return abi.encodePacked(r, s, v);
    }

    function _open(MonadCharge.Offer memory o, uint256 signerPk) internal returns (uint256 id) {
        bytes memory sig = _signOffer(signerPk, o);
        vm.prank(o.vehicle);
        id = hub.openSession(o, sig, DURATION);
    }

    function _open1() internal returns (uint256) {
        return _open(_offer(stId1, PRICE1), OP1_SIGNER_PK);
    }

    // ---------------- fiş yardımcıları ----------------

    function _sign(uint256 pk, bytes32 digest) internal pure returns (bytes memory) {
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(pk, digest);
        return abi.encodePacked(r, s, v);
    }

    /// @dev İstasyon ve araç imzalı rutin sayaç fişi.
    function _meter(uint256 id, uint256 wh) internal view returns (bytes memory st, bytes memory vh) {
        bytes32 d = hub.meterDigest(id, wh);
        st = _sign(STATION1_PK, d);
        vh = _sign(VEHICLE_PK, d);
    }

    /// @dev İstasyon ve araç imzalı normal kapanış onayı.
    function _closeApproval(uint256 id, uint256 wh) internal view returns (bytes memory st, bytes memory vh) {
        bytes32 d = hub.closeDigest(id, wh);
        st = _sign(STATION1_PK, d);
        vh = _sign(VEHICLE_PK, d);
    }

    function _settle(uint256 id, uint256 wh) internal {
        (bytes memory st, bytes memory vh) = _meter(id, wh);
        vm.prank(op1Payout);
        hub.settle(id, wh, st, vh);
    }

    /// @dev Kontratın tuttuğu bütün MON = serbest filo bakiyeleri + kilitli teminat + çekilmemiş alacak.
    function _assertConservation(uint256[] memory ids) internal view {
        uint256 total = hub.fleetBalance(fleet) + hub.fleetBalance(otherFleet);
        for (uint256 i; i < ids.length; ++i) {
            total += hub.lockedCollateral(ids[i]) + hub.withdrawable(ids[i]);
        }
        assertEq(address(hub).balance, total, "conservation");
    }
}
