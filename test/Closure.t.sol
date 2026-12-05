// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Base} from "./Base.t.sol";
import {MonadCharge} from "../src/MonadCharge.sol";

/// @notice Fiş, kapanış ve teminat güvenceleri.
contract ClosureTest is Base {
    // ------------------------------------------------------------------
    // Fiş doğrulama
    // ------------------------------------------------------------------

    function test_Revert_MeterWrongStationSigner() public {
        uint256 id = _open1();
        bytes32 d = hub.meterDigest(id, 1_000);
        bytes memory st = _sign(ATTACKER_PK, d);
        bytes memory vh = _sign(VEHICLE_PK, d);
        vm.expectRevert(MonadCharge.InvalidStationSignature.selector);
        hub.settle(id, 1_000, st, vh);
    }

    function test_Revert_MeterWrongVehicleSigner() public {
        uint256 id = _open1();
        bytes32 d = hub.meterDigest(id, 1_000);
        bytes memory st = _sign(STATION1_PK, d);
        bytes memory vh = _sign(ATTACKER_PK, d);
        vm.expectRevert(MonadCharge.InvalidVehicleSignature.selector);
        hub.settle(id, 1_000, st, vh);
    }

    /// İstasyon fazla Wh imzalıyor, araç gerçekte aldığı kadarını imzalıyor: iki imza aynı mesajda birleşmez.
    function test_Revert_StationInflatesReading() public {
        uint256 id = _open1();
        bytes memory st = _sign(STATION1_PK, hub.meterDigest(id, 40_000));
        bytes memory vh = _sign(VEHICLE_PK, hub.meterDigest(id, 5_000));
        vm.expectRevert(MonadCharge.InvalidVehicleSignature.selector);
        hub.settle(id, 40_000, st, vh);
    }

    function test_Revert_StaleWh() public {
        uint256 id = _open1();
        _settle(id, 5_000);
        (bytes memory st, bytes memory vh) = _meter(id, 1_000);
        vm.expectRevert(abi.encodeWithSelector(MonadCharge.StaleReading.selector, 1_000, 5_000));
        hub.settle(id, 1_000, st, vh);
        (st, vh) = _meter(id, 5_000);
        vm.expectRevert(abi.encodeWithSelector(MonadCharge.StaleReading.selector, 5_000, 5_000));
        hub.settle(id, 5_000, st, vh);
    }

    function test_Revert_ReadingAboveMaxWh() public {
        uint256 id = _open1();
        (bytes memory st, bytes memory vh) = _meter(id, MAX_WH + 1);
        vm.expectRevert(abi.encodeWithSelector(MonadCharge.ReadingAboveLimit.selector, MAX_WH + 1, MAX_WH));
        hub.settle(id, MAX_WH + 1, st, vh);
    }

    function test_Revert_ReceiptFromAnotherSession() public {
        uint256 id1 = _open1();
        uint256 id2 = _open1();
        (bytes memory st, bytes memory vh) = _meter(id1, 1_000);
        vm.expectRevert(MonadCharge.InvalidStationSignature.selector);
        hub.settle(id2, 1_000, st, vh);
        vm.prank(op1Payout);
        hub.startClose(id2, 0, "", "");
        vm.expectRevert(MonadCharge.InvalidStationSignature.selector);
        hub.dispute(id2, 1_000, st, vh);
    }

    function test_Revert_ReceiptFromAnotherDeployment() public {
        uint256 id = _open1();
        (bytes memory st, bytes memory vh) = _meter(id, 1_000);
        // Aynı oturum numarası, başka kontrat adresi: alan ayırıcı farklı
        MonadCharge other = new MonadCharge(DISPUTE_WINDOW);
        assertTrue(other.meterDigest(id, 1_000) != hub.meterDigest(id, 1_000));
        hub.settle(id, 1_000, st, vh);
    }

    // ------------------------------------------------------------------
    // Rutin fiş ≠ kapanış onayı
    // ------------------------------------------------------------------

    function test_Revert_MeterReceiptIsNotCloseApproval() public {
        uint256 id = _open1();
        (bytes memory st, bytes memory vh) = _meter(id, 3_000); // rutin fiş
        vm.prank(vehicle);
        vm.expectRevert(MonadCharge.InvalidStationSignature.selector);
        hub.closeWithApproval(id, 3_000, st, vh);
        assertEq(uint8(hub.getSession(id).status), uint8(MonadCharge.Status.Active));
    }

    function test_Revert_CloseApprovalIsNotMeterReceipt() public {
        uint256 id = _open1();
        (bytes memory st, bytes memory vh) = _closeApproval(id, 3_000);
        vm.expectRevert(MonadCharge.InvalidStationSignature.selector);
        hub.settle(id, 3_000, st, vh);
    }

    function test_Revert_CloseApprovalBelowSettled() public {
        uint256 id = _open1();
        _settle(id, 4_000);
        (bytes memory st, bytes memory vh) = _closeApproval(id, 3_000);
        vm.prank(vehicle);
        vm.expectRevert(abi.encodeWithSelector(MonadCharge.StaleReading.selector, 3_000, 4_000));
        hub.closeWithApproval(id, 3_000, st, vh);
    }

    // ------------------------------------------------------------------
    // Ana güvence: zincire yazılmamış son ortak fiş tahsil edilir
    // ------------------------------------------------------------------

    /// Operatör eşik modunda fişleri zincire yazmadan biriktiriyor; araç imzayı kesiyor.
    /// Operatör elindeki son ortak fişle tek taraflı kapanışı başlatır ve süre dolunca tahsil eder.
    function test_OperatorCollectsUnsubmittedReceiptAfterVehicleStopsSigning() public {
        uint256 id = _open1();
        _settle(id, 2_000); // eşik aşıldığında yapılmış tek mahsup
        // 2_000 → 7_300 arası fişler yalnızca operatörde (zincire yazılmadı)
        (bytes memory st, bytes memory vh) = _meter(id, 7_300);
        // araç imzayı keser: sonrası için ortak fiş yok

        vm.prank(op1Payout);
        hub.startClose(id, 7_300, st, vh);
        vm.warp(block.timestamp + DISPUTE_WINDOW);
        hub.finalizeClose(id);

        assertEq(hub.withdrawable(id), 7_300 * PRICE1);
        assertEq(hub.fleetBalance(fleet), DEPOSIT - 7_300 * PRICE1);
    }

    /// Ele geçirilmiş araç anahtarı eski değerle kapanış başlatır; operatör pencere içinde daha güncel fişi işler.
    function test_NewerUnsubmittedReceiptProcessedInDisputeWindow() public {
        uint256 id = _open1();
        _settle(id, 2_000);
        (bytes memory st5, bytes memory vh5) = _meter(id, 5_000);
        (bytes memory st9, bytes memory vh9) = _meter(id, 9_000);

        vm.prank(vehicle);
        hub.startClose(id, 2_000, "", "");

        vm.warp(block.timestamp + DISPUTE_WINDOW / 2);
        vm.prank(op1Payout);
        hub.dispute(id, 5_000, st5, vh5);

        // Eski fiş geri sunulamaz
        vm.prank(vehicle);
        vm.expectRevert(abi.encodeWithSelector(MonadCharge.StaleReading.selector, 5_000, 5_000));
        hub.dispute(id, 5_000, st5, vh5);

        vm.warp(block.timestamp + DISPUTE_WINDOW / 2 - 1); // pencerenin son saniyesi
        vm.prank(op1Payout);
        hub.dispute(id, 9_000, st9, vh9);

        vm.warp(block.timestamp + 1);
        hub.finalizeClose(id);
        assertEq(hub.getSession(id).settledWh, 9_000);
        assertEq(hub.withdrawable(id), 9_000 * PRICE1);
    }

    function test_Revert_DisputeAfterWindow() public {
        uint256 id = _open1();
        (bytes memory st, bytes memory vh) = _meter(id, 5_000);
        vm.prank(vehicle);
        hub.startClose(id, 0, "", "");
        vm.warp(block.timestamp + DISPUTE_WINDOW);
        vm.expectRevert(MonadCharge.DisputeWindowClosed.selector);
        hub.dispute(id, 5_000, st, vh);
    }

    function test_Revert_SettleWhileClosing() public {
        uint256 id = _open1();
        vm.prank(vehicle);
        hub.startClose(id, 0, "", "");
        (bytes memory st, bytes memory vh) = _meter(id, 1_000);
        vm.expectRevert(MonadCharge.SessionNotActive.selector);
        hub.settle(id, 1_000, st, vh);
        vm.prank(op1Payout);
        vm.expectRevert(MonadCharge.SessionNotActive.selector);
        hub.startClose(id, 1_000, st, vh); // ikinci talep yeni pencere başlatamaz
    }

    // ------------------------------------------------------------------
    // İade zamanlaması, tek seferlik çekim ve iade
    // ------------------------------------------------------------------

    function test_Revert_RefundBeforeWindowEnds() public {
        uint256 id = _open1();
        _settle(id, 1_000);
        vm.prank(vehicle);
        hub.startClose(id, 1_000, "", "");
        uint64 endsAt = hub.getSession(id).disputeEndsAt;
        uint256 fleetBefore = hub.fleetBalance(fleet);

        vm.warp(endsAt - 1);
        vm.expectRevert(abi.encodeWithSelector(MonadCharge.DisputeWindowOpen.selector, endsAt));
        hub.finalizeClose(id);
        assertEq(hub.fleetBalance(fleet), fleetBefore);
    }

    function test_RefundOnlyOnce() public {
        uint256 id = _open1();
        vm.prank(vehicle);
        hub.startClose(id, 0, "", "");
        vm.warp(block.timestamp + DISPUTE_WINDOW);
        hub.finalizeClose(id);
        assertEq(hub.fleetBalance(fleet), DEPOSIT);

        vm.expectRevert(MonadCharge.SessionNotClosing.selector);
        hub.finalizeClose(id);
        (bytes memory st, bytes memory vh) = _closeApproval(id, 0);
        vm.expectRevert(MonadCharge.SessionNotActive.selector);
        hub.closeWithApproval(id, 0, st, vh);
        assertEq(hub.fleetBalance(fleet), DEPOSIT);
    }

    function test_WithdrawCreditOnlyOnce() public {
        uint256 id = _open1();
        _settle(id, 3_000);
        vm.prank(op1Payout);
        hub.withdrawCredit(id);
        vm.prank(op1Payout);
        vm.expectRevert(MonadCharge.NothingToWithdraw.selector);
        hub.withdrawCredit(id);

        // yeni mahsup yalnızca farkı çekilebilir yapar
        _settle(id, 4_000);
        vm.prank(op1Payout);
        assertEq(hub.withdrawCredit(id), 1_000 * PRICE1);
        assertEq(op1Payout.balance, 4_000 * PRICE1);
    }

    function test_Revert_OnlyPayoutWithdrawsCredit() public {
        uint256 id = _open1();
        _settle(id, 3_000);
        vm.prank(vehicle);
        vm.expectRevert(MonadCharge.NotPayout.selector);
        hub.withdrawCredit(id);
    }

    // ------------------------------------------------------------------
    // Toplam bakiye korunumu
    // ------------------------------------------------------------------

    function testFuzz_ConservationAcrossClosurePaths(uint32 a, uint32 b, uint32 c, uint8 path) public {
        uint256 w1 = bound(a, 0, MAX_WH);
        uint256 w2 = bound(b, w1, MAX_WH);
        uint256 w3 = bound(c, w2, MAX_WH);
        uint256 id = _open1();
        uint256 id2 = _open1();
        uint256[] memory ids = new uint256[](2);
        ids[0] = id;
        ids[1] = id2;

        if (w1 > 0) _settle(id, w1);
        _assertConservation(ids);

        if (path % 3 == 0) {
            (bytes memory st, bytes memory vh) = _closeApproval(id, w3);
            vm.prank(vehicle);
            hub.closeWithApproval(id, w3, st, vh);
        } else {
            if (w2 > w1) {
                (bytes memory st, bytes memory vh) = _meter(id, w2);
                vm.prank(path % 3 == 1 ? op1Payout : vehicle);
                hub.startClose(id, w2, st, vh);
            } else {
                vm.prank(vehicle);
                hub.startClose(id, w1, "", "");
            }
            if (w3 > w2) {
                (bytes memory st, bytes memory vh) = _meter(id, w3);
                hub.dispute(id, w3, st, vh);
            }
            _assertConservation(ids);
            vm.warp(block.timestamp + DISPUTE_WINDOW);
            hub.finalizeClose(id);
        }
        _assertConservation(ids);

        uint256 owed = w3 * PRICE1;
        assertEq(hub.withdrawable(id), owed);
        if (owed > 0) {
            vm.prank(op1Payout);
            hub.withdrawCredit(id);
        }
        _assertConservation(ids);
        assertEq(op1Payout.balance + hub.fleetBalance(fleet) + hub.lockedCollateral(id2), DEPOSIT);
        assertEq(hub.remainingToday(fleet, vehicle), VEHICLE_CAP - COLLATERAL1 - owed);
    }
}
