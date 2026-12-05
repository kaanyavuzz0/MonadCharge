# MonadCharge

Elektrikli dağıtım filoları için Monad Testnet (chain ID 10143) üzerinde teminatlı, enerjiye göre ödemeli şarj.

MonadCharge, **Plug & Charge (ISO 15118) ile uyumlu bir katmandır**. Plug & Charge aracın kimliğini ve şarj yetkisini çözer. MonadCharge ise teminatı, enerjiye göre ödemeyi ve oturum kapanışını üstlenir. Ajanın anahtarı ele geçirilse bile kontrat, filonun fiyat tavanını, günlük bütçesini ve operatör iznini uygular.

> Hackathon prototipidir, denetlenmemiştir. Yalnızca testnet için kullanın.

## Monad Testnet

| | |
| --- | --- |
| Kontrat | [`0xd062163eb4dbe8bbfdd3c6da312a5037583667c0`](https://testnet.monadscan.com/address/0xd062163eb4dbe8bbfdd3c6da312a5037583667c0) |
| Dağıtım işlemi | [`0x10d40a42…f4bc2f`](https://testnet.monadscan.com/tx/0x10d40a42737074c0314c4ca0b4692b048340b579a226007eeab74577b3f4bc2f) |
| İtiraz penceresi | 30 sn (demo için en kısa sınır) |
| Kanıt ve ölçümler | [docs/testnet-evidence.md](docs/testnet-evidence.md), [bench/results/latest-testnet.md](bench/results/latest-testnet.md) |
| 90 saniyelik demo | [docs/demo-guide.md](docs/demo-guide.md) |

Aynı sayaç izi ve aynı kesinti anıyla yapılan Testnet ölçümü (ayrıntı: [docs/testnet-evidence.md](docs/testnet-evidence.md)):

| | Mod A: her fiş | Mod B: 150 Wh eşik |
| --- | --- | --- |
| Tahsil edilemeyen Wh | 36 | 36 |
| Toplam ücret (MON) | 0,1797 | 0,0717 |
| Operatör tahsilat süresi | 2,4 sn | 34,5 sn (30 sn itiraz penceresi dahil) |
| Başarılı mahsup | 20 | 3 |
| Makbuz ort. / p95 | 0,48 / 0,72 sn | 0,53 / 0,73 sn |
| Kesinleşme ort. / p95 | 0,98 / 1,12 sn | 1,05 / 1,23 sn |

Eşik modu güvenceyi değiştirmiyor: tahsil edilemeyen Wh iki modda aynı. İşlem ücreti yaklaşık %60 düşüyor. Bedeli, son kuyruğun tahsilatının itiraz penceresi kadar gecikmesi.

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
| `client/` | TypeScript + viem istemcisi: EIP-712 imzaları, ölçümlü işlem gönderici, sayaç izi, senaryo motoru |
| `scripts/` | Cüzdan, fonlama, dağıtım ve kurulum betikleri |
| `bench/` | Benchmark koşucusu ve sonuçları (`bench/results/`) |
| `web/` | Tek ekran demo (Node sunucusu + Vite) |
| `deployments/` | Dağıtım kayıtları (`<chainId>.json`) |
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

## Web demosu ve benchmark (aşama 5)

### Yerelde (Anvil)

```bash
npm run anvil                                  # ayrı terminalde
npm run deploy -- --network local
npm run setup  -- --network local
npm run bench  -- --network local              # bench/results/latest-local.{json,md}
npm run demo   -- --network local              # http://localhost:5173
```

### Monad Testnet

```bash
cp .env.example .env                           # DEPLOYER_PRIVATE_KEY: testnet MON ile fonlanmış TEST cüzdanı
npm run wallets                                # eksik rol anahtarlarını üretip .env'e yazar
npm run fund   -- --network testnet            # rol cüzdanlarına gas gönderir
npm run deploy -- --network testnet            # deployments/10143.json
npm run setup  -- --network testnet
npm run bench  -- --network testnet            # bench/results/latest-testnet.{json,md}
npm run demo   -- --network testnet
```

Anahtarlar yalnızca Node sürecinde (`.env`) kalır. Tarayıcı olayları SSE ile alır ve yalnızca "başlat" ve "kes" komutlarını gönderir. Betikler RPC'nin chain ID'sini kontrol eder; 10143 veya 31337 dışındaki bir zincirde işlem göndermez.

### MetaMask ile filo cüzdanı

Demonun üstündeki **"MetaMask'ı bağla"** düğmesi, filo rolünü tarayıcıdaki MetaMask hesabına bağlar. Anahtar MetaMask'ta kalır ve her işlem MetaMask'ta onaylanır.

- Bağlanınca MetaMask Monad Testnet'e (10143) geçirilir; ağ tanımlı değilse otomatik eklenir. Yerel demoda 31337 kullanılır.
- **Yatır:** filo kasasına testnet MON yatırır.
- **Politikayı yaz ve operatörlere izin ver:** araç için fiyat tavanı ve günlük limiti yazar, Operatör 1 ile 2'ye izin verir. Bu adım en fazla 3 onay ister.
- **Çek:** kasadaki serbest bakiyeyi MetaMask hesabına geri gönderir.
- Bağlıyken yapılan şarj koşuları bu filonun kasasını, politikasını ve izin listesini kullanır. Kapanıştaki iade bu kasaya döner. Bağlı değilken `.env` dosyasındaki filo hesabı kullanılır.
- Araç, istasyon ve operatör imzaları saniyede bir atıldığı için Node sürecinde kalır; bunları MetaMask'a bağlamak her saniye bir onay penceresi açardı.
- Demoyu MetaMask kurulu Chrome'da açın: `npm run demo -- --network testnet`, ardından http://localhost:5173.

### Ekran

- **Üst:** Operatör 1 ve Operatör 2'nin imzalı teklifleri ile filo politikası. Operatör 2'nin teklifi gerçek kontrata `eth_call` ile denenir ve `PriceAbovePolicy` ile reddedilir; bu deneme zincire işlem yazmaz.
- **Orta:** Teminat çubuğu (mahsup edilen / kilitli / iade), canlı Wh sayacı, son ortak fişten sonraki imzasız Wh göstergesi ve istasyon ile araç imza ışıkları. **Simüle istasyon** etiketi ekranda görünür.
- **Kırmızı "Araç imzasını kes" düğmesi:** Araç bir sonraki fişten itibaren imzalamaz. İstasyon, imza zaman aşımı (400 ms) ve kesme gecikmesi (200 ms) dolunca durur. Durma, imzasız enerji 60 Wh sınırına ulaştığında daha erken de olabilir.
- **Alt:** Her zincir işlemi makbuz süresi, kesinleşme süresi, ücret ve MonadScan bağlantısıyla listelenir. Yanında iki mahsup modunun benchmark karşılaştırması ve Ethereum L1 modeli yer alır.

### Ölçüm yöntemi

- **Aynı iz, aynı kesinti:** Tohumlanmış sayaç izi kullanılır (`client/trace.ts`, tohum 10143, 1 sn periyot, 25 ± 5 Wh). Araç 20. fişten sonra imzayı keser.
- **Mod A** her çift imzalı fişi `settle` ile zincire yazar. **Mod B** operatörün zincire yazılmamış alacağı 150 Wh'e ulaşınca mahsup eder.
- **Aynı maliyet kapsamı:** açılış + mahsuplar + `startClose` + `finalizeClose` + `withdrawCredit`. Mod A'da tüm alacak zaten zincirde olduğu için operatör kesintiden hemen sonra çeker. Mod B'de son ortak fişi tek taraflı kapanışla sunar ve pencere dolduktan sonra çeker.
- **Ücret** = gas limiti × efektif gas fiyatı. Gas limiti, tahminin %10 fazlasıdır.
- **Makbuz gecikmesi:** imzalı işlemin `eth_sendRawTransaction` ile gönderildiği andan RPC'nin makbuzu döndürdüğü ana kadar. **Kesinleşme:** aynı andan, `finalized` etiketli bloğun işlemin bloğuna ulaştığı ana kadar. İkisi ayrı raporlanır.
- **Operatör tahsilat süresi:** kesintiden, tahsil edilebilir alacağın tamamını çeken `withdrawCredit` makbuzuna kadar.
- **Tahsil edilemeyen Wh:** istasyonun verdiği enerji eksi kapanışta hesaplaşılan Wh.
- **Ethereum L1 (model):** 12 × (X − 1) sn, X = açılış + mahsup sayısı. Monad tarafı aynı noktalar arasında ölçülür: açılış makbuzundan son mahsup makbuzuna kadar.
