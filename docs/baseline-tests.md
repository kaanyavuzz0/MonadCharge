# Başlangıç test sonuçları (aşama 1)

Kaynak: önceki prototip `MonadCharge-kontrat.zip` (`src/MonadCharge.sol`, `test/MonadCharge.t.sol`, `script/Deploy.s.sol`), değiştirilmeden depoya alındı.

- Tarih: 2026-12-05
- Araç: forge Version: 1.5.1-stable, solc 0.8.24, forge-std v1.9.7, OpenZeppelin Contracts v5.0.2
- Komut: `forge test`

## Sonuç: 12 geçti, 3 başarısız

```text
Ran 15 tests for test/MonadCharge.t.sol:MonadChargeTest
[PASS] testFuzz_Conservation(uint16,uint16) (runs: 256, μ: 338074, ~: 338000)
[PASS] test_DailyCap_RefundFreesCap() (gas: 640910)
[PASS] test_NormalFlow_PaysOperatorAndRefundsFleet() (gas: 373736)
[FAIL: next call did not revert as expected] test_Revert_ActionsAfterClose() (gas: 248940)
[PASS] test_Revert_CrossSessionReplay() (gas: 418175)
[PASS] test_Revert_DailyCap() (gas: 410591)
[FAIL: next call did not revert as expected] test_Revert_FakeStationKey() (gas: 242809)
[PASS] test_Revert_OperatorNotAllowed() (gas: 34641)
[PASS] test_Revert_OtherFleetCannotHijackVehicle() (gas: 15034)
[PASS] test_Revert_PriceAbovePolicy() (gas: 31195)
[FAIL: next call did not revert as expected] test_Revert_ReadingAboveLimit() (gas: 242914)
[PASS] test_Revert_StationInflatesReading_VehicleDoesNotSign() (gas: 257079)
[PASS] test_Revert_UnknownVehicle() (gas: 19214)
[PASS] test_Revert_VehicleCannotReplayOldReading() (gas: 309217)
[PASS] test_Timeout_ClosesAtLastAgreedValue() (gas: 317264)
Suite result: FAILED. 12 passed; 3 failed; 0 skipped; finished in 272.33ms (311.50ms CPU time)

Ran 1 test suite in 275.20ms (272.33ms CPU time): 12 tests passed, 3 failed, 0 skipped (15 total tests)

Failing tests:
Encountered 3 failing tests in test/MonadCharge.t.sol:MonadChargeTest
[FAIL: next call did not revert as expected] test_Revert_ActionsAfterClose() (gas: 248940)
[FAIL: next call did not revert as expected] test_Revert_FakeStationKey() (gas: 242809)
[FAIL: next call did not revert as expected] test_Revert_ReadingAboveLimit() (gas: 242914)

Encountered a total of 3 failing tests, 12 tests succeeded

Tip: Run `forge test --rerun` to retry only the 3 failed tests
```

## Başarısızlıkların nedeni (kontrat değil, test hatası)

Üç testte de `vm.expectRevert` satırından sonraki ilk **dış çağrı** `hub.meterDigest(...)` oluyor. Bu çağrı, `_sig(...)` yardımcısının argüman içinde çalışmasından geliyor. Bu yüzden beklenen revert, asıl `checkpoint` çağrısı yerine başarılı `meterDigest` görünüm çağrısına bağlanıyor. Kontrat aslında doğru biçimde revert ediyor.

Aşama 2–4'te kontrat yeniden yazıldığında imzalar `expectRevert` satırından **önce** hesaplanacak.
