// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {MonadCharge} from "../src/MonadCharge.sol";

contract MonadChargeTest is Test {
    MonadCharge hub;

    // Anahtarlar
    uint256 constant STATION_PK = 0xA11CE;
    uint256 constant VEHICLE_PK = 0xB0B;
    uint256 constant ATTACKER_PK = 0xBAD;

    address station = vm.addr(STATION_PK); // istasyon sayacı
    address vehicle = vm.addr(VEHICLE_PK); // aracın / ajanın cüzdanı
    address fleet = makeAddr("fleet"); // mavi filo
    address opA = makeAddr("operatorA"); // turuncu filonun şarj operatörü
    address opB = makeAddr("operatorB"); // pahalı operatör

    uint256 constant PRICE_A = 0.00001 ether; // Wh başına
    uint256 constant PRICE_B = 0.00003 ether;
    uint256 constant MAX_WH = 50_000; // 50 kWh
    uint256 opIdA;
    uint256 opIdB;

    function setUp() public {
        hub = new MonadCharge();

        vm.prank(opA);
        opIdA = hub.registerOperator(station, PRICE_A);
        vm.prank(opB);
        opIdB = hub.registerOperator(station, PRICE_B);

        vm.deal(fleet, 10 ether);
        vm.startPrank(fleet);
        hub.deposit{value: 5 ether}();
        hub.setPolicy(vehicle, 0.00002 ether, 1 ether); // tavan: 0.00002/Wh, günlük 1 MON
        hub.setAllowedOperator(vehicle, opIdA, true);
        hub.setAllowedOperator(vehicle, opIdB, true);
        vm.stopPrank();
    }

    // ---------------- yardımcılar ----------------

    function _sig(uint256 pk, uint256 sessionId, uint256 wh) internal view returns (bytes memory) {
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(pk, hub.meterDigest(sessionId, wh));
        return abi.encodePacked(r, s, v);
    }

    function _start() internal returns (uint256 id) {
        vm.prank(vehicle);
        id = hub.startSession(opIdA, MAX_WH);
    }

    function _checkpoint(uint256 id, uint256 wh) internal {
        hub.checkpoint(id, wh, _sig(STATION_PK, id, wh), _sig(VEHICLE_PK, id, wh));
    }

    // ---------------- normal akış ----------------

    function test_NormalFlow_PaysOperatorAndRefundsFleet() public {
        uint256 id = _start();
        uint256 budget = MAX_WH * PRICE_A;
        assertEq(hub.fleetBalance(fleet), 5 ether - budget);

        _checkpoint(id, 1_000);
        _checkpoint(id, 2_500);
        assertEq(hub.operatorEarnings(opA), 2_500 * PRICE_A);

        hub.close(id, 3_000, _sig(STATION_PK, id, 3_000), _sig(VEHICLE_PK, id, 3_000));

        assertEq(hub.operatorEarnings(opA), 3_000 * PRICE_A);
        assertEq(hub.fleetBalance(fleet), 5 ether - 3_000 * PRICE_A);

        vm.prank(opA);
        hub.withdrawEarnings();
        assertEq(opA.balance, 3_000 * PRICE_A);
    }

    // ---------------- politika ----------------

    function test_Revert_PriceAbovePolicy() public {
        vm.prank(vehicle);
        vm.expectRevert(abi.encodeWithSelector(MonadCharge.PriceAbovePolicy.selector, PRICE_B, 0.00002 ether));
        hub.startSession(opIdB, MAX_WH);
    }

    function test_Revert_OperatorNotAllowed() public {
        vm.prank(fleet);
        hub.setAllowedOperator(vehicle, opIdA, false);
        vm.prank(vehicle);
        vm.expectRevert(MonadCharge.OperatorNotAllowed.selector);
        hub.startSession(opIdA, MAX_WH);
    }

    function test_Revert_DailyCap() public {
        _start(); // 0.5 MON ayrıldı
        _start(); // 1.0 MON ayrıldı
        vm.prank(vehicle);
        vm.expectRevert(abi.encodeWithSelector(MonadCharge.DailyCapExceeded.selector, MAX_WH * PRICE_A, 0));
        hub.startSession(opIdA, MAX_WH);
    }

    function test_DailyCap_RefundFreesCap() public {
        uint256 id = _start();
        _start();
        hub.close(id, 1_000, _sig(STATION_PK, id, 1_000), _sig(VEHICLE_PK, id, 1_000));
        // 1 kWh harcandı (0,01 MON) → kalan limit 0,49 MON
        vm.prank(vehicle);
        hub.startSession(opIdA, 49_000); // açılır
        vm.prank(vehicle);
        vm.expectRevert(abi.encodeWithSelector(MonadCharge.DailyCapExceeded.selector, PRICE_A, 0));
        hub.startSession(opIdA, 1); // limit doldu
    }

    function test_Revert_UnknownVehicle() public {
        vm.prank(makeAddr("stranger"));
        vm.expectRevert(MonadCharge.NoPolicy.selector);
        hub.startSession(opIdA, MAX_WH);
    }

    function test_Revert_OtherFleetCannotHijackVehicle() public {
        vm.prank(makeAddr("otherFleet"));
        vm.expectRevert(MonadCharge.NotFleet.selector);
        hub.setPolicy(vehicle, type(uint256).max, type(uint256).max);
    }

    // ---------------- imza saldırıları ----------------

    function test_Revert_StationInflatesReading_VehicleDoesNotSign() public {
        uint256 id = _start();
        // İstasyon 40 kWh imzalıyor, araç gerçekte 5 kWh aldığı için sadece 5'i imzalıyor
        bytes memory st = _sig(STATION_PK, id, 40_000);
        bytes memory vh = _sig(VEHICLE_PK, id, 5_000);
        vm.expectRevert(MonadCharge.InvalidVehicleSignature.selector);
        hub.checkpoint(id, 40_000, st, vh);
    }

    function test_Revert_FakeStationKey() public {
        uint256 id = _start();
        vm.expectRevert(MonadCharge.InvalidStationSignature.selector);
        hub.checkpoint(id, 1_000, _sig(ATTACKER_PK, id, 1_000), _sig(VEHICLE_PK, id, 1_000));
    }

    function test_Revert_VehicleCannotReplayOldReading() public {
        uint256 id = _start();
        _checkpoint(id, 5_000);
        bytes memory st = _sig(STATION_PK, id, 1_000);
        bytes memory vh = _sig(VEHICLE_PK, id, 1_000);
        vm.expectRevert(MonadCharge.ReadingNotIncreasing.selector);
        hub.close(id, 1_000, st, vh);
    }

    function test_Revert_ReadingAboveLimit() public {
        uint256 id = _start();
        uint256 wh = MAX_WH + 1;
        vm.expectRevert(MonadCharge.ReadingAboveLimit.selector);
        hub.checkpoint(id, wh, _sig(STATION_PK, id, wh), _sig(VEHICLE_PK, id, wh));
    }

    function test_Revert_CrossSessionReplay() public {
        uint256 id1 = _start();
        uint256 id2 = _start();
        // Oturum 1 için imzalanmış makbuz oturum 2'de geçersiz
        bytes memory st = _sig(STATION_PK, id1, 1_000);
        bytes memory vh = _sig(VEHICLE_PK, id1, 1_000);
        vm.expectRevert(MonadCharge.InvalidStationSignature.selector);
        hub.checkpoint(id2, 1_000, st, vh);
    }

    // ---------------- zaman aşımı ----------------

    function test_Timeout_ClosesAtLastAgreedValue() public {
        uint256 id = _start();
        _checkpoint(id, 4_000);

        vm.expectRevert(MonadCharge.TimeoutNotReached.selector);
        hub.closeAfterTimeout(id);

        vm.warp(block.timestamp + 2 minutes);
        hub.closeAfterTimeout(id);

        // Operatör ödenmiş 4 kWh'ı korur, filo sadece kullanılmayan kısmı geri alır
        assertEq(hub.operatorEarnings(opA), 4_000 * PRICE_A);
        assertEq(hub.fleetBalance(fleet), 5 ether - 4_000 * PRICE_A);
    }

    function test_Revert_ActionsAfterClose() public {
        uint256 id = _start();
        vm.warp(block.timestamp + 2 minutes);
        hub.closeAfterTimeout(id);
        vm.expectRevert(MonadCharge.SessionNotActive.selector);
        hub.checkpoint(id, 1_000, _sig(STATION_PK, id, 1_000), _sig(VEHICLE_PK, id, 1_000));
    }

    // ---------------- fuzz ----------------

    /// Hangi sırayla ölçüm gelirse gelsin: operatör + iade = bütçe (para yaratılmaz/kaybolmaz)
    function testFuzz_Conservation(uint16 a, uint16 b) public {
        uint256 w1 = bound(a, 1, MAX_WH - 1);
        uint256 w2 = bound(b, w1 + 1, MAX_WH);
        uint256 id = _start();
        _checkpoint(id, w1);
        hub.close(id, w2, _sig(STATION_PK, id, w2), _sig(VEHICLE_PK, id, w2));
        assertEq(hub.operatorEarnings(opA) + hub.fleetBalance(fleet), 5 ether);
        assertEq(address(hub).balance, 5 ether);
    }
}
