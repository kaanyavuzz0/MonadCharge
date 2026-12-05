# MonadCharge benchmark: testnet (chain 10143)

- Kontrat: `0xd062163eb4dbe8bbfdd3c6da312a5037583667c0` ([MonadScan](https://testnet.monadscan.com/address/0xd062163eb4dbe8bbfdd3c6da312a5037583667c0))
- Koşu: 2026-12-05T11:07:20.151Z → 2026-12-05T11:09:13.751Z
- RPC: rpc.ankr.com (makbuz süreleri bu uç noktaya göre ölçüldü)
- Sayaç izi: tohum 10143, 40 periyot × 1000 ms, ortalama 25 ± 5 Wh/periyot
- Kesinti: 20. fişten sonra araç imzayı keser. İstasyon: imza zaman aşımı 400 ms + kesme 200 ms, imzasız sınır 60 Wh
- Maliyet kapsamı iki modda aynı: açılış + mahsuplar + startClose + finalizeClose + withdrawCredit. Ücret = gas limiti × efektif gas fiyatı

| Metrik | Mod A (her fiş) | Mod B (eşik 150 Wh) |
| --- | --- | --- |
| Başarılı mahsup sayısı | 20 | 3 |
| Toplam işlem | 24 | 7 |
| **Tahsil edilemeyen Wh** | **36** | **36** |
| **Toplam ücret (MON)** | **0.179706** | **0.071748** |
| **Operatör tahsilat süresi (sn)** | **2.362** | **34.461** |
| Makbuz gecikmesi ort. / p95 (sn), tüm işlemler | 0.481 / 0.720 | 0.526 / 0.730 |
| Makbuz gecikmesi ort. / p95 (sn), mahsup | 0.464 / 0.588 | 0.542 / 0.692 |
| Kesinleşme (finalized) ort. / p95 (sn) | 0.981 / 1.122 | 1.051 / 1.225 |
| Son ortak fiş / verilen / tahsil edilen Wh | 509 / 545 / 509 | 509 / 545 / 509 |
| İtiraz penceresi (sn) | 30 | 30 |
| Filo iadesi (MON) | 0.001491 | 0.001491 |
| Ücret: araç / operatör (MON) | 0.036764 / 0.142942 | 0.030996 / 0.040752 |

## Ethereum L1 karşılaştırması (model, ölçüm değil)

Başlangıç: açılış makbuzu. Bitiş: son mahsup makbuzu. X bu aralıktaki sıralı işlem sayısıdır (açılış + mahsuplar).
L1 modeli: her işlem bir öncekinin makbuzunu bekler ve art arda slotlara girer, yani süre 12 × (X − 1) sn.
Monad değeri aynı başlangıç ve bitiş noktaları arasında ölçülür. Mod A'da süreyi sayaç periyodu belirler; mahsup bir sonraki fişe yetişir.

| | Mod A (her fiş) | Mod B (eşik 150 Wh) |
| --- | --- | --- |
| X | 21 | 4 |
| Monad, ölçülen (sn) | 22.239 | 21.142 |
| Ethereum L1 modeli (sn) | 240 | 36 |

## İşlemler

### Mod A (oturum 1)

| Tür | Makbuz (ms) | Kesinleşme (ms) | Gas limiti | Ücret (MON) | İşlem |
| --- | --- | --- | --- | --- | --- |
| open | 449 | 751 | 360431 | 0.036764 | [0xadcd34e8…](https://testnet.monadscan.com/tx/0xadcd34e8824b9535de4cfcabc002f03035dc94ee191cfb9ae88b6687bbb74891) |
| settle | 398 | 1057 | 60038 | 0.006124 | [0x63e1ddee…](https://testnet.monadscan.com/tx/0x63e1ddee0794d6dbe01534f30c45cfb204e298bfa7b9e3b4bdf97cc70f117dd4) |
| settle | 437 | 958 | 60077 | 0.006128 | [0xbe98b867…](https://testnet.monadscan.com/tx/0xbe98b86718892c14858d98e4658c5a7daec286824ca9fda17ac52c04ad1a755e) |
| settle | 383 | 899 | 60051 | 0.006125 | [0x9760acd2…](https://testnet.monadscan.com/tx/0x9760acd280136fb5fc1529c5d64c5ddcedd7e2ebe84e70c7f2cc9c42594a1ad6) |
| settle | 506 | 1041 | 60077 | 0.006128 | [0x4d8547f9…](https://testnet.monadscan.com/tx/0x4d8547f9f2b6e4d799de366630807da3cc85d423632e5a1016ca21cbc8c54ad3) |
| settle | 400 | 919 | 60064 | 0.006127 | [0x17ac4f53…](https://testnet.monadscan.com/tx/0x17ac4f535257b21392d340e4ed47cf49a706f79f3f085660f909a10198be8343) |
| settle | 502 | 1059 | 60064 | 0.006127 | [0x47e3d4f9…](https://testnet.monadscan.com/tx/0x47e3d4f9d817f5b002908872a0ffe0f1df5970198ff1c23b9f727e6f29fb22c4) |
| settle | 435 | 961 | 60077 | 0.006128 | [0x0b362ce2…](https://testnet.monadscan.com/tx/0x0b362ce22ea1f1c351e51285da1a03ae2493e8f0c4cb90352431c264ce0615f3) |
| settle | 447 | 1062 | 60024 | 0.006122 | [0xcbae8b91…](https://testnet.monadscan.com/tx/0xcbae8b91bfb3362461ad9605d0012d0c5562ae403833a23a1893a86767bd7965) |
| settle | 433 | 773 | 60077 | 0.006128 | [0x4b728cbc…](https://testnet.monadscan.com/tx/0x4b728cbc8372e8e224e98505aba5f84d55adfa223d18f5302bd44bdb8cd6ade8) |
| settle | 446 | 1021 | 60077 | 0.006128 | [0x89e20e6e…](https://testnet.monadscan.com/tx/0x89e20e6e9b8052a4602607fcd54b903ab1057bb2f137b4049cfa3e89f9022271) |
| settle | 380 | 925 | 60077 | 0.006128 | [0xdae07232…](https://testnet.monadscan.com/tx/0xdae072322f00a84445a9ee0156c362cc22ba4e5a2113f0dd03a01e58857d9574) |
| settle | 475 | 1047 | 60090 | 0.006129 | [0x72968ec7…](https://testnet.monadscan.com/tx/0x72968ec756ec978d5f8f24d4fb235045b06916a70f1df7f26c3c6825309b8a9f) |
| settle | 490 | 813 | 60090 | 0.006129 | [0xdd3adb77…](https://testnet.monadscan.com/tx/0xdd3adb7794029a3351a7a56d567aa63cce1160083f3fc7ae8d1d6f666e8f4bf1) |
| settle | 456 | 990 | 60090 | 0.006129 | [0x4f0b9d32…](https://testnet.monadscan.com/tx/0x4f0b9d32fcf5df372994c164dd8b2cc63f04a2ded7eda94c2bf81bb24be839e3) |
| settle | 440 | 971 | 60090 | 0.006129 | [0x9f4ac22d…](https://testnet.monadscan.com/tx/0x9f4ac22defdbb85e699adf49cd991dac823a8da5785341b36d5ecc7fb98fb9aa) |
| settle | 720 | 1037 | 60090 | 0.006129 | [0x8c14726b…](https://testnet.monadscan.com/tx/0x8c14726bf281467b1e63941c50ace17d5f5031505d9b67ceead0554e8c94a589) |
| settle | 456 | 983 | 60077 | 0.006128 | [0x18737234…](https://testnet.monadscan.com/tx/0x18737234c05f0937417fd7729856d7ea24140cb0494583e81c6b4e8eb5e248ea) |
| settle | 431 | 968 | 60090 | 0.006129 | [0x2d34e906…](https://testnet.monadscan.com/tx/0x2d34e9065400146ad6e2f8846454b5e3cb4f94510fa82d8d8d1fecf4693b77f4) |
| settle | 458 | 999 | 60090 | 0.006129 | [0x56609efd…](https://testnet.monadscan.com/tx/0x56609efd65c8413752fbffbc07aa89bea053be0f3a72167313d3a5091cadf91d) |
| settle | 588 | 1122 | 60077 | 0.006128 | [0xa68b9258…](https://testnet.monadscan.com/tx/0xa68b92584d2ce319f4099404fa4acaa857ed871c62c2e8e4bbd3af49cb49fd76) |
| withdraw | 437 | 978 | 80121 | 0.008172 | [0x35f39626…](https://testnet.monadscan.com/tx/0x35f39626b12fe28817125b639e56c26e4744b22ae5b8755192bbb9a5130fb699) |
| startClose | 820 | 1140 | 41329 | 0.004216 | [0x7e4a48ba…](https://testnet.monadscan.com/tx/0x7e4a48bacec3e65af6fa157f497ceb23229d7f5a29a2db10637dab1217a0ae6e) |
| finalize | 557 | 1081 | 78460 | 0.008003 | [0x2ca7c9b3…](https://testnet.monadscan.com/tx/0x2ca7c9b3eef8096b97d4b271f09417531701bfbf2201b995aaf3dfb2b42c9d12) |

### Mod B (oturum 2)

| Tür | Makbuz (ms) | Kesinleşme (ms) | Gas limiti | Ücret (MON) | İşlem |
| --- | --- | --- | --- | --- | --- |
| open | 518 | 985 | 303886 | 0.030996 | [0x111634b5…](https://testnet.monadscan.com/tx/0x111634b574bdd96764b88ec4a078563fc5b51273aac30f6315f6e40ffd970a8d) |
| settle | 457 | 988 | 60064 | 0.006127 | [0xf07058ae…](https://testnet.monadscan.com/tx/0xf07058aed755cb39fe2cd117604456fe6e101ce7c6335c245c3e94dfd9c22f3c) |
| settle | 478 | 1021 | 60077 | 0.006128 | [0x5a464025…](https://testnet.monadscan.com/tx/0x5a46402518ed9335b6f488437fb4ee59948fda1dba9c48b994722b6fb678e61e) |
| settle | 692 | 1225 | 60064 | 0.006127 | [0x4852f568…](https://testnet.monadscan.com/tx/0x4852f5685a94095728d554900d544c3036d7b9331898e2ce27d4c1d7863f2a3d) |
| startClose | 438 | 974 | 60743 | 0.006196 | [0x1506e95c…](https://testnet.monadscan.com/tx/0x1506e95c52d350758d383e73ca22ce45790162bb7abd306fbd7fff96d88d8ff8) |
| finalize | 370 | 1129 | 78460 | 0.008003 | [0xc1e9985b…](https://testnet.monadscan.com/tx/0xc1e9985b74ec99af702f68a05616e3ea2527462f5ef1740d65057e2a9b3153b9) |
| withdraw | 730 | 1037 | 80121 | 0.008172 | [0x489bab25…](https://testnet.monadscan.com/tx/0x489bab2563d06adc69d5ec88301ec23f0f067bf13a6fe6cb1437b1932b5d9ac8) |
