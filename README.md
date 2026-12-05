# MonadCharge

Elektrikli dağıtım filoları için Monad Testnet (chain ID 10143) üzerinde teminatlı, enerjiye göre ödemeli şarj.

MonadCharge, **Plug & Charge (ISO 15118) ile uyumlu bir katmandır**. Plug & Charge aracın kimliğini ve şarj yetkisini çözer. MonadCharge ise teminatı, enerjiye göre ödemeyi ve oturum kapanışını üstlenir. Ajanın anahtarı ele geçirilse bile kontrat, filonun fiyat tavanını, günlük bütçesini ve operatör iznini uygular.

> Hackathon prototipidir, denetlenmemiştir. Yalnızca testnet için kullanın.

## Gereksinimler

| Araç | Sürüm |
| --- | --- |
| [Foundry](https://book.getfoundry.sh/getting-started/installation) (`forge`, `anvil`, `cast`) | 1.5.1-stable |
| Node.js | ≥ 20 (20.16 ile doğrulandı) |
| npm | ≥ 10 |

Kilitli bağımlılıklar:

- `lib/forge-std`: v1.9.7 (git alt modülü, `foundry.lock`)
- `lib/openzeppelin-contracts`: v5.0.2 (git alt modülü, `foundry.lock`)
- npm paketleri: `package-lock.json` içinde ve `--save-exact` ile sabitlendi (viem 2.58.10, typescript 5.9.3, tsx 4.23.15, vite 5.4.21)

## Yerel çalıştırma

```bash
git clone --recurse-submodules https://github.com/kaanyavuzz0/MonadCharge.git
cd MonadCharge
git checkout codex/monadcharge
git submodule update --init --recursive   # klonlarken --recurse-submodules kullanılmadıysa
npm ci

forge build          # kontratı derle
forge test -vv       # Solidity testleri  (npm test)
npm run typecheck    # TypeScript tür kontrolü
```

Testnet ayarları:

```bash
cp .env.example .env       # değerleri doldurun; .env git'e girmez
npm run check:rpc          # RPC'nin chain ID 10143 döndürdüğünü doğrular
```

## Depo yapısı

| Yol | İçerik |
| --- | --- |
| `src/` | Solidity kontratı |
| `test/` | Foundry testleri |
| `script/` | Foundry dağıtım betiği |
| `client/` | TypeScript + viem istemcisi |
| `docs/` | Ölçüm ve kanıt kayıtları |

Başlangıç test sonuçları: [docs/baseline-tests.md](docs/baseline-tests.md)

## Kontrat modeli

### Filo kasası ve politika (aşama 2)

- **Kasa:** Filo `deposit()` ile ortak kasaya MON yatırır. `withdraw()` ile yalnızca serbest bakiyesini çekebilir, açık oturumların teminatına dokunamaz.
- **Politika (filo, araç) çiftine bağlıdır:** `setPolicy(vehicle, maxPricePerWh, dailyCap, active)` ve `setOperatorAllowed(vehicle, operatorId, allowed)`. Başka bir filo bu kaydı değiştiremez, çünkü kayıt `policies[msg.sender][vehicle]` anahtarında tutulur. İsteğe bağlı `setFleetDailyCap` filonun bütün araçları için ortak bir sınır koyar.
- **Günlük limit (UTC):** Gün `block.timestamp / 86400` ile hesaplanır ve 00:00:00 UTC'de değişir. Teminat açılış gününün rezervasyonuna yazılır. Eşzamanlı açık oturumların teminatları kapanana kadar o günün limitinden düşülmüş kalır. Gece yarısını geçen bir oturum açıldığı güne sayılmaya devam eder; yeni gün sıfır rezervasyonla başlar.
- **İmzalı teklif (EIP-712):** `Offer(stationId, fleet, vehicle, pricePerWh, maxWh, expiry, nonce)` alanlarını içerir. Alan adı `MonadCharge` / `2` olup `chainId` ve `verifyingContract` değerlerini de kapsar. Teklifi operatörün `offerSigner` anahtarı imzalar. Nonce her operatör için tek kullanımlıktır.
- **Kabul:** Teklifi yalnızca teklifteki araç kendi adına `openSession(offer, sig, duration)` ile kabul edebilir. Kontrat sırasıyla şunları doğrular: süre, imza, nonce, istasyon ve operatörün etkin olması, politika (izin listesi, fiyat tavanı, araç ve filo günlük limitleri) ve kasa bakiyesi. Ardından `maxWh × pricePerWh` teminatını ayrı bir `Session` kaydına kilitler. **Fiyat, istasyon sayaç imzacısı, araç imzacısı ve operatör ödeme adresi açılışta sabitlenir.** Sonradan yapılan operatör değişiklikleri açık oturumları etkilemez.

### Çift imzalı fiş, mahsup ve kapanış (aşama 3)

- **Fiş:** İstasyon ve araç aynı EIP-712 `MeterReading(sessionId, cumulativeWh)` mesajını imzalar. Kontrat iki imzayı açılışta sabitlenen anahtarlara karşı doğrular. Ayrıca `cumulativeWh ≤ maxWh` olmalı ve değer öncekinden büyük olmalıdır. `sessionId` ve alan ayırıcı (chainId, kontrat) bir fişin başka oturumda kullanılmasını engeller.
- **Mahsup:** `settle(...)` önceki değerden sonraki farkı yalnızca **bu oturumun** çekilebilir alacağına yazar. Ortak filo kasasına dokunmaz. Operatör alacağını ayrı bir `withdrawCredit(sessionId)` işlemiyle çeker.
- **Durumlar:** `Active → Closing → Closed`. Normal kapanış `Active → Closed` doğrudan gerçekleşir.
- **Normal kapanış:** `closeWithApproval(...)` ayrı bir `CloseApproval(sessionId, finalWh)` mesajı ister. Tip özeti farklı olduğu için rutin bir sayaç fişi kapanış onayı yerine kullanılamaz. Kullanılmayan teminat hemen filo kasasına döner.
- **Tek taraflı kapanış:** Oturumun bir tarafı (araç, filo, operatör ödeme adresi veya istasyon imzacısı) `startClose(...)` ile ilk talebi sunar ve sabit `DISPUTE_WINDOW` başlar. Pencere içinde herkes `dispute(...)` ile daha yüksek, geçerli bir çift imzalı fiş sunabilir. Pencere uzamaz. Süre dolunca `finalizeClose` en güncel fiş üzerinden hesaplaşır ve kullanılmayan teminatı **bir kez** iade eder. Erken çağrı `DisputeWindowOpen` ile geri çevrilir.
- **Kesin sınırlar:** `DISPUTE_WINDOW` dağıtımda sabitlenir ve 30 sn ile 1 gün arasında olmalıdır. Oturum süresi 5 dk ile 12 sa arasındadır. Son tarihten sonra rutin mahsup kapanır ve fiş tek taraflı kapanışla tahsil edilir.

| İşlem | Gönderen ve gas'ı ödeyen |
| --- | --- |
| `openSession` | Araç |
| `closeWithApproval` | Araç |
| `settle`, `withdrawCredit` | Operatör |
| `startClose`, `dispute`, `finalizeClose` | Gönderen taraf |

## Test kapsamı (aşama 4)

`forge test` toplam 45 test çalıştırır: birim testleri, 512 koşulu fuzz testi ve her biri 128 × 64 çağrılık iki durum tabanlı invariant testi.

| Senaryo | Test |
| --- | --- |
| Fiyat tavanı, izin listesi, araç ve filo günlük limiti | `FleetVault.t.sol`: `test_Revert_PriceAboveCap`, `test_Revert_OperatorNotAllowlisted`, `test_FleetWideDailyCap` |
| Eşzamanlı rezervasyon, UTC gün devri | `test_ConcurrentSessionsCountAgainstDailyCap`, `test_UtcDayRollover` |
| Yetersiz bakiye, kilitli teminatın çekilememesi | `test_Revert_InsufficientFleetBalance`, `test_Revert_FleetCannotWithdrawLockedCollateral` |
| Teklif süresi, nonce tekrarı, yanlış imzacı, değiştirilmiş fiyat | `test_Revert_OfferExpired`, `test_Revert_NonceReplay`, `test_Revert_WrongOfferSigner`, `test_Revert_TamperedOfferPrice` |
| Yanlış istasyon veya araç imzası, eski Wh, başka oturumun fişi | `Closure.t.sol`: `test_Revert_MeterWrong*Signer`, `test_Revert_StaleWh`, `test_Revert_ReceiptFromAnotherSession` |
| Rutin fiş ≠ kapanış onayı | `test_Revert_MeterReceiptIsNotCloseApproval`, `test_Revert_CloseApprovalIsNotMeterReceipt` |
| Zincire yazılmamış güncel ortak fişin tahsili | `test_OperatorCollectsUnsubmittedReceiptAfterVehicleStopsSigning`, `test_NewerUnsubmittedReceiptProcessedInDisputeWindow` |
| Süre dolmadan iade yok; tek seferlik çekim ve iade | `test_Revert_RefundBeforeWindowEnds`, `test_RefundOnlyOnce`, `test_WithdrawCreditOnlyOnce` |
| Toplam bakiyenin korunması | `testFuzz_ConservationAcrossClosurePaths`, `Invariants.t.sol` (`invariant_BalanceConserved`, `invariant_SessionBounds`) |
