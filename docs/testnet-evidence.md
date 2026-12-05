# Monad Testnet kanıtı

> Bu dosya `npm run evidence` ile üretilir. Ham veriler: `deployments/10143.json`, `bench/results/latest-testnet.json`, `bench/results/demo-testnet-latest.json`.

## Kontrat

| | |
| --- | --- |
| Ağ | Monad Testnet (chain ID 10143) |
| Adres | [`0xd062163eb4dbe8bbfdd3c6da312a5037583667c0`](https://testnet.monadscan.com/address/0xd062163eb4dbe8bbfdd3c6da312a5037583667c0) |
| Dağıtım işlemi | [`0x10d40a42…f4bc2f`](https://testnet.monadscan.com/tx/0x10d40a42737074c0314c4ca0b4692b048340b579a226007eeab74577b3f4bc2f) |
| Dağıtım bloğu | 85506077 |
| İtiraz penceresi | 30 sn |
| Dağıtım zamanı | 2026-12-05T11:06:59.547Z |

### Kurulum işlemleri

| Adım | İşlem |
| --- | --- |
| Operatör 1 kaydı | [`0xc7211cc2…f1ea45`](https://testnet.monadscan.com/tx/0xc7211cc2a20058cff3fa730f4bbd52749899280dde3dd3a536ad8ead09f1ea45) |
| İstasyon 1 kaydı | [`0x73296a6e…049b7c`](https://testnet.monadscan.com/tx/0x73296a6ed3d5afe19d1d070195d0f75e1d1d90d3014349ee32c29dee83049b7c) |
| Operatör 2 kaydı | [`0x2d001c55…5d6bc1`](https://testnet.monadscan.com/tx/0x2d001c55e5f5ebe7aa0259e2710505a0bf722bac6ec09742e3c465b40c5d6bc1) |
| İstasyon 2 kaydı | [`0x3966a8a3…c6e2bc`](https://testnet.monadscan.com/tx/0x3966a8a302c8f92cb9f1b80b99cf5414386cab2a7b81cd3ea4bb4f25a5c6e2bc) |
| Filo kasasına yatırım | [`0x81e6732c…4bb40e`](https://testnet.monadscan.com/tx/0x81e6732cb40b0b85f0d85ab4345e0c731a7ad5bb564f2714dab8e302f54bb40e) |
| Araç politikası | [`0x390e304e…d5c2e6`](https://testnet.monadscan.com/tx/0x390e304eb660e7eaf40b1168532978fb1ef64de982d028da7ab071f47bd5c2e6) |
| Operatör 1 izni | [`0x3cf166f6…3dd55b`](https://testnet.monadscan.com/tx/0x3cf166f607c5ddf09cd25444da74cb3572346b83d1525d910aa8f9f73f3dd55b) |
| Operatör 2 izni | [`0x2d2b2be7…d1ea4d`](https://testnet.monadscan.com/tx/0x2d2b2be7fdda3de997803ef08601b048926260f9b38fd51d3cc40bdd3ed1ea4d) |

Operatör 1 fiyatı 1000000000000 wei/Wh, Operatör 2 fiyatı 3000000000000 wei/Wh, filo tavanı 2000000000000 wei/Wh, araç günlük limiti 0.050000 MON.

## Benchmark: eşik bazlı mahsup ile her fişin zincire yazılması

Koşu: 2026-12-05T11:07:20.151Z → 2026-12-05T11:09:13.751Z. Aynı sayaç izi (tohum 10143) ve aynı kesinti anı (20. fişten sonra). RPC: rpc.ankr.com (makbuz ve kesinleşme süreleri bu uç noktaya göre ölçüldü). Ayrıntılı işlem listesi: [bench/results/latest-testnet.md](../bench/results/latest-testnet.md).

| Metrik | Eski ölçüm (önceki prototip) | Mod A: her fiş | Mod B: eşik |
| --- | --- | --- | --- |
| Başarılı mahsup | 10 | 20 | 3 |
| **Tahsil edilemeyen Wh** | — | **36** | **36** |
| **Toplam ücret (MON)** | 0,07744 | **0.179706** | **0.071748** |
| **Operatör tahsilat süresi (sn)** | — | **2.362** | **34.461** |
| Makbuz ort. (sn) | 0,443 | 0.481 | 0.526 |
| Makbuz p95 (sn) | — | 0.720 | 0.730 |
| Mahsup makbuzu ort. / p95 (sn) | — | 0.464 / 0.588 | 0.542 / 0.692 |
| Kesinleşme ort. / p95 (sn) | — | 0.981 / 1.122 | 1.051 / 1.225 |
| Toplam işlem (aynı kapsam) | — | 24 | 7 |

**Eski ölçüm:** önceki prototipe (`MonadCharge-kontrat.zip`, alan sürümü 1) aittir. Sözleşme, maliyet kapsamı ve ölçüm yöntemi farklı olduğundan yeni sonuçlarla birebir karşılaştırılamaz; yalnızca referans olarak gösterilir. Yeni sürümün bütün sayıları bu depodaki koşulardan gelir.

### Ethereum L1 modeli (ölçüm değil)

İşlemler öncekinin makbuzunu bekler ve art arda slotlara girerse ilk ve son işlem arasındaki süre 12 × (X − 1) sn olur. X = açılış + mahsup sayısı. Monad değeri aynı başlangıç ve bitiş noktaları arasında ölçülür: açılış makbuzundan son mahsup makbuzuna kadar.

| | Mod A | Mod B |
| --- | --- | --- |
| X | 21 | 4 |
| Monad, ölçülen (sn) | 22.239 | 21.142 |
| Ethereum L1 modeli (sn) | 240 | 36 |

## Demo koşusu (90 saniyelik kayıt için)

Bitiş: 2026-12-05T11:10:18.283Z, oturum #3, mod B. İtiraz penceresi 30 sn. Gerçek süre (startClose makbuzundan finalizeClose makbuzuna): 30.292 sn.

| Adım | Gönderen | Makbuz (ms) | Ücret (MON) | İşlem |
| --- | --- | --- | --- | --- |
| Teklif kabulü ve teminat kilidi | 0x022642… | 601 | 0.030998 | [`0x50b0a237…56c8c8`](https://testnet.monadscan.com/tx/0x50b0a237eb7b69442bf739d85a677d0c1066a06217fa34c1665a05081e56c8c8) |
| Mahsup 160 Wh | 0x21b839… | 611 | 0.006127 | [`0x3555ac79…a74f4b`](https://testnet.monadscan.com/tx/0x3555ac790985553a0232590320c0fcbf0f510686d0a42e327c6c984cada74f4b) |
| Tek taraflı kapanış talebi 276 Wh | 0x21b839… | 593 | 0.006196 | [`0x8c10856c…4c2f1b`](https://testnet.monadscan.com/tx/0x8c10856cc864a4ea9a853a1c3f4db3e82994260bce45c48af1df6994534c2f1b) |
| Pencere doldu: hesaplaşma ve filo iadesi | 0x21b839… | 456 | 0.008003 | [`0xe3d8b084…73dc82`](https://testnet.monadscan.com/tx/0xe3d8b08442033438fba7f35c58b25dd062d1015740620a4fd3b3f355b473dc82) |
| Operatör alacağını çeker | 0x21b839… | 443 | 0.008172 | [`0xc5168807…5aea0f`](https://testnet.monadscan.com/tx/0xc5168807ab718dd8b5d7ece2a4edda83d3f703e561579012025fca80825aea0f) |

Tahsil edilemeyen: 38 Wh · filo iadesi 0.001724 MON · operatör tahsilat süresi 34.144 sn.
