// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Base} from "./Base.t.sol";
import {MonadCharge} from "../src/MonadCharge.sol";

contract FleetVaultTest is Base {
    function test_Open_LocksCollateralAndFixesTerms() public {
        uint256 id = _open1();
        MonadCharge.Session memory s = hub.getSession(id);

        assertEq(hub.fleetBalance(fleet), DEPOSIT - COLLATERAL1);
        assertEq(s.collateral, COLLATERAL1);
        assertEq(s.pricePerWh, PRICE1);
        assertEq(s.vehicle, vehicle);
        assertEq(s.stationSigner, station1);
        assertEq(s.payout, op1Payout);
        assertEq(s.expiresAt, block.timestamp + DURATION);
        assertEq(uint8(s.status), uint8(MonadCharge.Status.Active));
        assertEq(address(hub).balance, DEPOSIT);
    }

    function test_LaterOperatorChangesDoNotAffectOpenSession() public {
        uint256 id = _open1();
        vm.startPrank(op1Owner);
        hub.updateStation(stId1, makeAddr("newMeter"), true);
        hub.updateOperator(opId1, makeAddr("newPayout"), vm.addr(OP1_SIGNER_PK), true);
        vm.stopPrank();
        MonadCharge.Session memory s = hub.getSession(id);
        assertEq(s.stationSigner, station1);
        assertEq(s.payout, op1Payout);
    }

    function test_Revert_PriceAboveCap() public {
        MonadCharge.Offer memory o = _offer(stId2, PRICE2);
        bytes memory sig = _signOffer(OP2_SIGNER_PK, o);
        vm.prank(vehicle);
        vm.expectRevert(abi.encodeWithSelector(MonadCharge.PriceAbovePolicy.selector, PRICE2, MAX_PRICE));
        hub.openSession(o, sig, DURATION);
    }

    function test_Revert_OnlyVehicleCanAcceptOffer() public {
        MonadCharge.Offer memory o = _offer(stId1, PRICE1);
        bytes memory sig = _signOffer(OP1_SIGNER_PK, o);
        vm.prank(fleet);
        vm.expectRevert(MonadCharge.NotOfferVehicle.selector);
        hub.openSession(o, sig, DURATION);
    }

    function test_Revert_PolicyBoundToFleetVehiclePair() public {
        // Başka bir filo araç için kendi politikasını yazabilir ama bu ilk filonun kasasını açmaz;
        // ayrıca kendi kasasında para yoksa oturum açılamaz.
        vm.prank(otherFleet);
        hub.setPolicy(vehicle, type(uint256).max, type(uint256).max, true);
        (uint256 maxPrice,,) = hub.policies(fleet, vehicle);
        assertEq(maxPrice, MAX_PRICE);

        // Teklif otherFleet'i bağlıyor; o filonun izin listesi ve bakiyesi yok.
        MonadCharge.Offer memory o = _offer(stId2, PRICE2);
        o.fleet = otherFleet;
        bytes memory sig = _signOffer(OP2_SIGNER_PK, o);
        vm.prank(vehicle);
        vm.expectRevert(MonadCharge.OperatorNotAllowed.selector);
        hub.openSession(o, sig, DURATION);
    }

    function test_Revert_OperatorNotAllowlisted() public {
        vm.prank(fleet);
        hub.setOperatorAllowed(vehicle, opId1, false);
        MonadCharge.Offer memory o = _offer(stId1, PRICE1);
        bytes memory sig = _signOffer(OP1_SIGNER_PK, o);
        vm.prank(vehicle);
        vm.expectRevert(MonadCharge.OperatorNotAllowed.selector);
        hub.openSession(o, sig, DURATION);
    }

    function test_ConcurrentSessionsCountAgainstDailyCap() public {
        _open1();
        _open1(); // iki oturum aynı anda açık: VEHICLE_CAP doldu
        assertEq(hub.remainingToday(fleet, vehicle), 0);
        MonadCharge.Offer memory o = _offer(stId1, PRICE1);
        bytes memory sig = _signOffer(OP1_SIGNER_PK, o);
        vm.prank(vehicle);
        vm.expectRevert(abi.encodeWithSelector(MonadCharge.VehicleDailyCapExceeded.selector, COLLATERAL1, 0));
        hub.openSession(o, sig, DURATION);
    }

    function test_FleetWideDailyCap() public {
        vm.prank(fleet);
        hub.setFleetDailyCap(COLLATERAL1 + COLLATERAL1 / 2);
        _open1();
        MonadCharge.Offer memory o = _offer(stId1, PRICE1);
        bytes memory sig = _signOffer(OP1_SIGNER_PK, o);
        vm.prank(vehicle);
        vm.expectRevert(
            abi.encodeWithSelector(MonadCharge.FleetDailyCapExceeded.selector, COLLATERAL1, COLLATERAL1 / 2)
        );
        hub.openSession(o, sig, DURATION);
    }

    /// Gün devri: rezervasyon açılış gününe yazılır; 00:00:00 UTC'de yeni gün sıfırdan başlar.
    function test_UtcDayRollover() public {
        uint256 midnight = (block.timestamp / 1 days + 1) * 1 days;
        vm.warp(midnight - 1); // 23:59:59 UTC
        uint64 day0 = hub.currentDay();
        _open1();
        _open1();
        assertEq(hub.remainingToday(fleet, vehicle), 0);

        vm.warp(midnight); // 00:00:00 UTC
        assertEq(hub.currentDay(), day0 + 1);
        assertEq(hub.remainingToday(fleet, vehicle), VEHICLE_CAP);
        assertEq(hub.vehicleReservedOnDay(fleet, vehicle, day0), VEHICLE_CAP);
        uint256 id = _open1();
        assertEq(hub.getSession(id).day, day0 + 1);
    }

    function test_Revert_InsufficientFleetBalance() public {
        vm.prank(fleet);
        hub.withdraw(DEPOSIT - COLLATERAL1 + 1);
        MonadCharge.Offer memory o = _offer(stId1, PRICE1);
        bytes memory sig = _signOffer(OP1_SIGNER_PK, o);
        vm.prank(vehicle);
        vm.expectRevert(
            abi.encodeWithSelector(MonadCharge.InsufficientFleetBalance.selector, COLLATERAL1, COLLATERAL1 - 1)
        );
        hub.openSession(o, sig, DURATION);
    }

    function test_Revert_FleetCannotWithdrawLockedCollateral() public {
        _open1();
        vm.prank(fleet);
        vm.expectRevert(
            abi.encodeWithSelector(MonadCharge.InsufficientFleetBalance.selector, DEPOSIT, DEPOSIT - COLLATERAL1)
        );
        hub.withdraw(DEPOSIT);
    }

    function test_Revert_OfferExpired() public {
        MonadCharge.Offer memory o = _offer(stId1, PRICE1);
        bytes memory sig = _signOffer(OP1_SIGNER_PK, o);
        vm.warp(o.expiry + 1);
        vm.prank(vehicle);
        vm.expectRevert(MonadCharge.OfferExpired.selector);
        hub.openSession(o, sig, DURATION);
    }

    function test_Revert_NonceReplay() public {
        MonadCharge.Offer memory o = _offer(stId1, PRICE1);
        bytes memory sig = _signOffer(OP1_SIGNER_PK, o);
        vm.prank(vehicle);
        hub.openSession(o, sig, DURATION);
        vm.prank(vehicle);
        vm.expectRevert(MonadCharge.NonceAlreadyUsed.selector);
        hub.openSession(o, sig, DURATION);
    }

    function test_Revert_WrongOfferSigner() public {
        MonadCharge.Offer memory o = _offer(stId1, PRICE1);
        bytes memory sig = _signOffer(ATTACKER_PK, o);
        vm.prank(vehicle);
        vm.expectRevert(MonadCharge.InvalidOfferSignature.selector);
        hub.openSession(o, sig, DURATION);
    }

    function test_Revert_TamperedOfferPrice() public {
        MonadCharge.Offer memory o = _offer(stId1, PRICE1);
        bytes memory sig = _signOffer(OP1_SIGNER_PK, o);
        o.pricePerWh = PRICE1 / 2; // araç fiyatı düşürmeye çalışıyor
        vm.prank(vehicle);
        vm.expectRevert(MonadCharge.InvalidOfferSignature.selector);
        hub.openSession(o, sig, DURATION);
    }

    function test_Revert_InvalidDuration() public {
        MonadCharge.Offer memory o = _offer(stId1, PRICE1);
        bytes memory sig = _signOffer(OP1_SIGNER_PK, o);
        uint64 tooLong = hub.MAX_SESSION_DURATION() + 1;
        vm.prank(vehicle);
        vm.expectRevert(MonadCharge.InvalidDuration.selector);
        hub.openSession(o, sig, tooLong);
    }

    function test_DomainBindsChainAndContract() public view {
        (, string memory name, string memory version, uint256 chainId, address verifying,,) = hub.eip712Domain();
        assertEq(name, "MonadCharge");
        assertEq(version, "2");
        assertEq(chainId, block.chainid);
        assertEq(verifying, address(hub));
    }
}
