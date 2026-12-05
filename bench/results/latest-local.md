# MonadCharge benchmark: local (chain 31337)

- Kontrat: `0xe7f1725e7734ce288f8367e1bb143e90bb3f0512`
- Koşu: 2026-12-05T10:35:37.002Z → 2026-12-05T10:37:23.362Z
- Sayaç izi: tohum 10143, 40 periyot × 1000 ms, ortalama 25 ± 5 Wh/periyot
- Kesinti: 20. fişten sonra araç imzayı keser. İstasyon: imza zaman aşımı 400 ms + kesme 200 ms, imzasız sınır 60 Wh
- Maliyet kapsamı iki modda aynı: açılış + mahsuplar + startClose + finalizeClose + withdrawCredit. Ücret = gas limiti × efektif gas fiyatı

| Metrik | Mod A (her fiş) | Mod B (eşik 150 Wh) |
| --- | --- | --- |
| Başarılı mahsup sayısı | 20 | 3 |
| Toplam işlem | 24 | 7 |
| **Tahsil edilemeyen Wh** | **36** | **36** |
| **Toplam ücret (MON)** | **0.001491** | **0.000613** |
| **Operatör tahsilat süresi (sn)** | **1.751** | **31.935** |
| Makbuz gecikmesi ort. / p95 (sn), tüm işlemler | 0.004 / 0.007 | 0.004 / 0.006 |
| Makbuz gecikmesi ort. / p95 (sn), mahsup | 0.004 / 0.007 | 0.004 / 0.005 |
| Kesinleşme (finalized) ort. / p95 (sn) | ölçülecek | ölçülecek |
| Son ortak fiş / verilen / tahsil edilen Wh | 509 / 545 / 509 | 509 / 545 / 509 |
| İtiraz penceresi (sn) | 30 | 30 |
| Filo iadesi (MON) | 0.001491 | 0.001491 |
| Ücret: araç / operatör (MON) | 0.000260 / 0.001230 | 0.000260 / 0.000353 |

## Ethereum L1 karşılaştırması (model, ölçüm değil)

Başlangıç: açılış makbuzu. Bitiş: son mahsup makbuzu. X bu aralıktaki sıralı işlem sayısıdır (açılış + mahsuplar).
L1 modeli: her işlem bir öncekinin makbuzunu bekler ve art arda slotlara girer, yani süre 12 × (X − 1) sn.
Monad değeri aynı başlangıç ve bitiş noktaları arasında ölçülür. Mod A'da süreyi sayaç periyodu belirler; mahsup bir sonraki fişe yetişir.

| | Mod A (her fiş) | Mod B (eşik 150 Wh) |
| --- | --- | --- |
| X | 21 | 4 |
| Monad, ölçülen (sn) | 21.273 | 20.188 |
| Ethereum L1 modeli (sn) | 240 | 36 |

## İşlemler

### Mod A (oturum 4)

| Tür | Makbuz (ms) | Kesinleşme (ms) | Gas limiti | Ücret (MON) | İşlem |
| --- | --- | --- | --- | --- | --- |
| open | 4 | ölçülecek | 260341 | 0.000260 | `0xb9e13f35…` |
| settle | 3 | ölçülecek | 52649 | 0.000053 | `0x7b29065f…` |
| settle | 4 | ölçülecek | 52662 | 0.000053 | `0x3a72dab6…` |
| settle | 5 | ölçülecek | 52649 | 0.000053 | `0x3adf88bb…` |
| settle | 4 | ölçülecek | 52609 | 0.000053 | `0xa55aba30…` |
| settle | 7 | ölçülecek | 52662 | 0.000053 | `0x291db269…` |
| settle | 7 | ölçülecek | 52636 | 0.000053 | `0xcf43de03…` |
| settle | 5 | ölçülecek | 52662 | 0.000053 | `0xe4d90bf7…` |
| settle | 4 | ölçülecek | 52649 | 0.000053 | `0x0a1f237b…` |
| settle | 5 | ölçülecek | 52662 | 0.000053 | `0x82e3fb4f…` |
| settle | 2 | ölçülecek | 52662 | 0.000053 | `0xc2156857…` |
| settle | 3 | ölçülecek | 52649 | 0.000053 | `0xc694c8c5…` |
| settle | 4 | ölçülecek | 52662 | 0.000053 | `0x54509e30…` |
| settle | 4 | ölçülecek | 52675 | 0.000053 | `0xb4656ca8…` |
| settle | 4 | ölçülecek | 52675 | 0.000053 | `0xf736735f…` |
| settle | 3 | ölçülecek | 52675 | 0.000053 | `0xa99333e4…` |
| settle | 2 | ölçülecek | 52675 | 0.000053 | `0x6f966039…` |
| settle | 2 | ölçülecek | 52662 | 0.000053 | `0x2c9c7599…` |
| settle | 3 | ölçülecek | 52675 | 0.000053 | `0xa39643f9…` |
| settle | 7 | ölçülecek | 52675 | 0.000053 | `0xaeb351f3…` |
| settle | 4 | ölçülecek | 52675 | 0.000053 | `0x66863c58…` |
| withdraw | 4 | ölçülecek | 70947 | 0.000071 | `0xffd9a3d0…` |
| startClose | 6 | ölçülecek | 46224 | 0.000046 | `0x1a70ecf3…` |
| finalize | 2 | ölçülecek | 59933 | 0.000060 | `0x040641d8…` |

### Mod B (oturum 5)

| Tür | Makbuz (ms) | Kesinleşme (ms) | Gas limiti | Ücret (MON) | İşlem |
| --- | --- | --- | --- | --- | --- |
| open | 2 | ölçülecek | 260354 | 0.000260 | `0x36f0b5f4…` |
| settle | 5 | ölçülecek | 52649 | 0.000053 | `0x125725d0…` |
| settle | 5 | ölçülecek | 52649 | 0.000053 | `0xea60077a…` |
| settle | 3 | ölçülecek | 52675 | 0.000053 | `0x6d68ba93…` |
| startClose | 6 | ölçülecek | 60804 | 0.000061 | `0x98fd98fb…` |
| finalize | 3 | ölçülecek | 63013 | 0.000063 | `0x4429652e…` |
| withdraw | 3 | ölçülecek | 70947 | 0.000071 | `0x0ae22d61…` |
