# Monad Blitz: 90 saniyelik demo rehberi

Tek akış, tek ekran. Gerçek Monad Testnet işlemleri kullanılır; istasyon **simüledir** ve ekranda bu şekilde etiketlenir.

## Hazırlık (kayıttan önce)

```bash
npm run demo -- --network testnet      # http://localhost:5173
```

- Tarayıcıyı 1440 × 900 veya daha geniş bir pencerede açın.
- Bir benchmark koşusunun bitmiş olması gerekir: `npm run bench -- --network testnet`. Alt sağdaki karşılaştırma paneli bu sonuçtan beslenir.
- İtiraz penceresi dağıtımda sabitlenir (`DISPUTE_WINDOW_SECONDS`, varsayılan 30 sn). Pencere videoya sığmıyorsa kayıttan önce bir demo koşusu tamamlayın. Ekrandaki "Tek taraflı tahsilat" kartı bu **önceden sonuçlanmış** koşunun `startClose → finalizeClose` işlemlerini **gerçek süre etiketiyle** gösterir.

## Akış ve zamanlama

| Zaman | Ekranda | Anlatım |
| --- | --- | --- |
| 0–8 sn | Üst sıra: iki operatörün teklifi ve filo politikası | "Filonun aracı daha önce çalışmadığı bir istasyonda. Plug & Charge kimliği doğruladı. MonadCharge teminatı, enerjiye göre ödemeyi ve kapanışı üstleniyor." |
| 8–15 sn | **Başlat · eşik modu (B)** → Operatör 2 kartı kırmızı: `PriceAbovePolicy` | "Operatör 2'nin teklifi filonun fiyat tavanını aşıyor. Kontrat reddediyor; ajanın anahtarı ele geçirilmiş olsa bile sonuç aynı." |
| 15–22 sn | Operatör 1 kartı yeşil, teminat kilitlendi, MonadScan bağlantısı | "Araç, Operatör 1'in imzalı teklifini kendi adına kabul ediyor. Teminat ayrı bir oturum kaydına kilitlendi; fiyat ve imzacılar sabitlendi." |
| 22–40 sn | Sayaç artıyor, iki imza ışığı yanıp sönüyor, mahsup işlemleri akıyor | "Her fişi istasyon ve araç birlikte imzalıyor. Operatör alacağı 150 Wh eşiğine ulaştıkça mahsup ediyor." |
| 40–45 sn | **Araç imzasını kes** (kırmızı düğme) | "Aracın imzası kesildi." |
| 45–52 sn | Araç ışığı kırmızı, imzasız Wh göstergesi doluyor, "Durdu" yazısı | "İstasyon, son ortak fişten sonra kesme gecikmesi dahil tanımlı sınırda durdu. Tahsil edilemeyen enerji bu sınırla kapalı." |
| 52–75 sn | Tek taraflı tahsilat kartı: geri sayım, ardından hesaplaşma, iade ve çekim | "Operatör, zincire henüz yazılmamış son ortak fişi tek taraflı kapanışla sundu. Pencere dolunca hesaplaşma yapıldı, kullanılmayan teminat filoya bir kez iade edildi." Pencere uzunsa önceden sonuçlanmış koşuyu gerçek süre etiketiyle gösterin. |
| 75–90 sn | Alt sağ panel: Mod A ile Mod B yan yana | "Aynı iz, aynı kesinti. Tahsil edilemeyen Wh iki modda aynı. Eşik modu çok daha az işlem ücreti ödüyor; bedeli, kuyruğun tahsilatını itiraz penceresi kadar geciktirmesi. Ethereum L1 çubuğu bir model: 12 × (X − 1) sn." |

## Son 15 saniyenin ana metrikleri

1. **Tahsil edilemeyen Wh:** güvencenin korunduğunu gösterir; iki modda eşittir.
2. **Toplam ücret:** eşik bazlı mahsubun işlem maliyetine etkisini gösterir.
3. **Operatör tahsilat süresi:** eşik modunun bedelidir; itiraz penceresini içerir.

Makbuz gecikmesi ve kesinleşme süresi panelde ayrı satırlarda gösterilir. Ethereum L1 çubuğu bir ölçüm değil, bir modeldir.

## Kayıt kontrol listesi

- [ ] "Simüle istasyon" etiketi görünür
- [ ] En az bir MonadScan bağlantısı tıklanıp gösterildi
- [ ] Operatör 2'nin reddi ekranda okunuyor
- [ ] Durma anında imzasız Wh değeri sınırın altında
- [ ] İtiraz penceresi videodan uzunsa gerçek süre etiketi gösterildi
- [ ] Son 15 saniyede iki mod yan yana
