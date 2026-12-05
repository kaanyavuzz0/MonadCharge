// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Base} from "./Base.t.sol";
import {MonadCharge} from "../src/MonadCharge.sol";

contract MeteringTest is Base {
    function test_Settle_CreditsSessionNotFleetVault() public {
        uint256 id = _open1();
        uint256 fleetBefore = hub.fleetBalance(fleet);

        _settle(id, 1_000);
        _settle(id, 2_500);

        assertEq(hub.getSession(id).settledWh, 2_500);
        assertEq(hub.withdrawable(id), 2_500 * PRICE1);
        assertEq(hub.fleetBalance(fleet), fleetBefore, "interim settle must not touch the fleet vault");
        assertEq(op1Payout.balance, 0, "credit is pulled in a separate tx");

        vm.prank(op1Payout);
        uint256 got = hub.withdrawCredit(id);
        assertEq(got, 2_500 * PRICE1);
        assertEq(op1Payout.balance, 2_500 * PRICE1);
        assertEq(hub.withdrawable(id), 0);
    }

    function test_CooperativeClose_RefundsImmediately() public {
        uint256 id = _open1();
        _settle(id, 1_000);
        (bytes memory st, bytes memory vh) = _closeApproval(id, 3_000);
        vm.prank(vehicle);
        hub.closeWithApproval(id, 3_000, st, vh);

        MonadCharge.Session memory s = hub.getSession(id);
        assertEq(uint8(s.status), uint8(MonadCharge.Status.Closed));
        assertEq(hub.withdrawable(id), 3_000 * PRICE1);
        assertEq(hub.fleetBalance(fleet), DEPOSIT - 3_000 * PRICE1);
        // kullanılmayan teminat günlük limiti de serbest bırakır
        assertEq(hub.remainingToday(fleet, vehicle), VEHICLE_CAP - 3_000 * PRICE1);
    }

    function test_UnilateralClose_DisputeThenFinalize() public {
        uint256 id = _open1();
        _settle(id, 1_000);

        // Araç (veya ele geçirilmiş anahtarı) zincirdeki eski değerle kapanış başlatır.
        vm.prank(vehicle);
        hub.startClose(id, 1_000, "", "");
        MonadCharge.Session memory s = hub.getSession(id);
        assertEq(uint8(s.status), uint8(MonadCharge.Status.Closing));
        assertEq(s.disputeEndsAt, block.timestamp + DISPUTE_WINDOW);

        // Operatör zincire henüz yazılmamış daha güncel ortak fişi itirazla sunar.
        (bytes memory st, bytes memory vh) = _meter(id, 4_200);
        vm.prank(op1Payout);
        hub.dispute(id, 4_200, st, vh);

        vm.warp(block.timestamp + DISPUTE_WINDOW);
        hub.finalizeClose(id);

        assertEq(hub.withdrawable(id), 4_200 * PRICE1);
        assertEq(hub.fleetBalance(fleet), DEPOSIT - 4_200 * PRICE1);
    }

    function test_CooperativeCloseDuringClosing() public {
        uint256 id = _open1();
        (bytes memory st, bytes memory vh) = _meter(id, 2_000);
        vm.prank(op1Payout);
        hub.startClose(id, 2_000, st, vh);
        (st, vh) = _closeApproval(id, 2_000);
        vm.prank(vehicle);
        hub.closeWithApproval(id, 2_000, st, vh); // itiraz beklemeden
        assertEq(uint8(hub.getSession(id).status), uint8(MonadCharge.Status.Closed));
    }

    function test_Revert_SettleAfterSessionDeadline() public {
        uint256 id = _open1();
        (bytes memory st, bytes memory vh) = _meter(id, 1_000);
        vm.warp(block.timestamp + DURATION + 1);
        vm.prank(op1Payout);
        vm.expectRevert(MonadCharge.SessionExpired.selector);
        hub.settle(id, 1_000, st, vh);
        // son tarihten sonra fiş tek taraflı kapanışla tahsil edilir
        vm.prank(op1Payout);
        hub.startClose(id, 1_000, st, vh);
    }

    function test_Revert_StrangerCannotStartClose() public {
        uint256 id = _open1();
        vm.prank(makeAddr("stranger"));
        vm.expectRevert(MonadCharge.NotSessionParty.selector);
        hub.startClose(id, 0, "", "");
    }

    function test_Revert_DisputeWindowBounds() public {
        vm.expectRevert(MonadCharge.InvalidDisputeWindow.selector);
        new MonadCharge(29 seconds);
        vm.expectRevert(MonadCharge.InvalidDisputeWindow.selector);
        new MonadCharge(1 days + 1);
    }
}
