# Ölçek — Performans Değerlendirme

9, 10 ve 11. sınıf Türk Dili ve Edebiyatı, 1. dönem performans notlarını her sınıf düzeyinin referans Excel dosyasındaki yedi ölçeğe dağıtan web uygulaması. Sunucu, hesap, API anahtarı veya derleme gerektirmez. GitHub Pages üzerinde çalışır. Mevcut Chrome uzantısından bağımsızdır.

Canlı adres: https://mesutpeker.com/olcek/

## Kullanım

Uygulama dört adımlıdır. Sayfanın üstündeki adım şeridi hangi adımda olduğunuzu ve her adımın durumunu gösterir; adımlara tıklayarak ya da alttaki **Geri / İleri** düğmeleriyle geçebilirsiniz.

1. **Sınıf bilgileri:** İki bölümdür. **Okul ve öğretmen** (okul, öğretmen, yıl, rapor tarihi) bütün sınıflarda ortaktır; **Sınıf** (sınıf düzeyi 9, 10 veya 11, sınıf/şube, kitap adları) yalnızca o sınıfa aittir. Aynı oturumda başka bir şube için de ölçek hazırlayacaksanız **＋ Başka bir sınıf ekle** ile yeni sınıf açın; sınıflar arasında her adımda sayfanın üstündeki **Çalışılan sınıf** menüsüyle geçilir. Önceki bir çalışmaya devam etmek için yedek dosyasını buradan açın. Sınıf düzeyi çizelgeleri, ölçütleri ve not hesabını belirler. Düzey değiştirilirse elle girilen kriter puanları (eski ölçeklere ait oldukları için) kaldırılır, notlar yeni ölçeklere yeniden dağıtılır ve “9/C” gibi düzeyle başlayan sınıf adı yeni düzeye uyarlanır (“11/C”); bildirimdeki **Geri al** ile dönülebilir. Sınıf adı ile düzey uyuşmazsa (ör. “9/C” adlı sınıfa 11. sınıf seçilmişse) 1. adımda ve adım şeridinde uyarı görünür. Yeni eklenen sınıf, o an seçili sınıfın düzeyini alır.
2. **Öğrenci listesi:** e-Okul’un not giriş ekranında öğrenci listesini seçip kopyalayın ve kutuya yapıştırın (ya da **Panodan al**). Öğrenciler ayrı bir düğmeye basmadan listeye hemen eklenir; yapıştırılan metin kutuda görünmeye devam eder (sonraki yapıştırma onun yerine geçer), kutunun altında ne aktarıldığı yazar, bildirimdeki **Geri al** yapıştırmayı geri alır. Listedeki öğrenciler tablosunda numara ve adın yanında 1. ve 2. performans notları da görünür (notlar 3. adımda düzenlenir; kriterlerden hesaplanan not ✎ ile işaretlidir). “No / AD SOYAD” satırı ile o öğrencinin “Öğrenci Not Bilgisi” ile biten not satırı birlikte okunur. Türk Dili ve Edebiyatı’nda her sınavın kopyaya ayrı satırlar olarak gelen “Y D K Ort.” tablosu atlanır. Not satırı sondaki ortalamaya (“Puanı”) göre hizalanır, çünkü kopya notu olmayan öğrencilerde baştaki boş hücreleri tek sekmeye indirir; ortalama hiçbir zaman not olarak alınmaz. Panoda tablonun HTML’i de varsa (tarayıcıdan kopyalandığında olur) sütunlar oradan, boş hücreler dahil birebir okunur. Kopyada not sütunları varsa kutunun altında hangi sütunun hangi performansa alındığı gösterilir. e-Okul sütunlarının adı belliyse (1. Perf., 2. Perf., 3. Perf., Uyg., Proje) menüde bu adlarla görünür ve 1. Perf. → 1. performans, 2. Perf. → 2. performans kendiliğinden seçilir; ad belli değilse sütunu siz seçersiniz (varsayılan: aktarma; son seçim hatırlanır). Seçim değişince notlar listeye hemen yeniden işlenir. Her seçenekte örnek not ve kaç öğrencide dolu olduğu yazar. “G” (girmedi) olan not boş bırakılır. Sütun seçilmezse “yalnızca numara ve adlar aktarıldı” uyarısı görünür. Aynı numaralı öğrencinin adı güncellenir, yeni öğrenciler eklenir. Önceki listede olup kopyada olmayan öğrenciler (ör. örnek öğrenciler ya da başka bir şube) varsa kutunun altında sayıları yazar; **Listeden çıkar** ile tek tıkla kaldırılır, **Geri getir** ile geri gelir. Yapıştırmadan sonra liste elle değiştirilirse bu seçenekler kapanır, gerekirse liste yeniden yapıştırılır. Listedeki numara ve adlar düzenlenebilir; aynı numara iki kez girilirse kırmızıyla işaretlenir. Excel/CSV dosyasından aktarma, örnek öğrenciler ve listeyi temizleme de bu adımdadır. Özgün ölçek dosyasının ya da uygulamanın indirdiği Excel’in sınıf düzeyi kendiliğinden tanınır: boş sınıf dosyanın düzeyini alır, öğrencisi olan sınıfta düzey farklıysa önce düzeyi değiştirmeniz istenir.
3. **Notlar ve kriterler:** **Performans notları** tablosuna notları yazın. Notun yanındaki işaret: **✓** Excel aynı notu verir (**✓ 84,98** Excel’in ondalıklı hesabıdır, çizelgede 85 görünür); **Çıktıda 40 · Onayla** girilen not ölçekle üretilemiyor, onaylanırsa çıktıya 40 yazılır; **✎ Kriterlerden** not kriterlerden hesaplandı; **N kriter boş** elle girilen kriterlerde eksik var. Kriterlerden hesaplanan not tabloda kilitlidir (yanlışlıkla basılan bir tuş kriterleri silmez); notu yeniden kendiniz yazmak için yanındaki **↺** düğmesine basın (geri alınabilir). Kriter puanlarını girmek için **1. Performans çizelgeleri** veya **2. Performans çizelgeleri** açılır menüsünden bir ölçek seçin. Gri puanlar nottan otomatik dağıtılmıştır; bir puanı yazdığınızda o öğrencinin o performansı kriterlerden hesaplanır. Bir hücreye tıklamak ya da klavyeyle girmek değerini seçer, yazılan rakam eskisinin yerine geçer. Rakam yazınca imleç sonraki kritere geçer, `Enter` alt satıra iner; Excel’deki ölçek sayfasından kopyalanan blok yapıştırılabilir. Aynı adı taşıyan kriterlerin (ör. üç “Akıcılık”) başlığında açıklamasının ilk sözcükleri yazar; 11. sınıf ölçeklerinde başlıkta düzey aralıkları görünür ve her puanın üstünde düzeyinin rengi bulunur. **↺** kriterleri silip nota göre otomatik dağıtıma döner. Satırdaki **Kriterler** bağlantısı öğrencinin bütün kriterlerini açar.
4. **Yazdır / Excel:** Kontrol bekleyen madde varsa (geçersiz ya da onay bekleyen not, boş kriter, eksik ad, aynı öğrenci numarasının iki kez kullanılması) burada listelenir; maddeye tıklayınca ilgili hücreye gidilir, onay bekleyen not yanındaki **Onayla** ile doğrudan onaylanabilir. Her şey hazırsa sayfa sayısı gösterilir ve **Tümünü yazdır / PDF**, **Yalnızca ortak çizelgeyi yazdır**, **Yalnızca 7 ölçeği yazdır** ve **Excel indir** kullanılabilir. Sayfalar A4 yatay olarak tanımlanır (`@page { size: 297mm 210mm }`); Chrome, Edge, Firefox ve Safari 18.2 ve sonrası yazdırma penceresinde yatayı kendisi seçer. Sayfa yönünü okuyamayan eski bir tarayıcıda yazdır düğmesinin altında “Yatay’ı seçin” uyarısı görünür. **Yedek indir** ile çalışmayı sonra devam etmek üzere kaydedebilirsiniz.

**Doğru hesaplama için önlemler:** Kriter hücreleri yalnızca o kriterin geçerli puanlarını kabul eder (ör. 4, 6, 8, 10); geçersiz değer reddedilir ve önceki puan geri gelir, yapıştırmada atlanır. Boş kriter kalan performans hesaplanmaz ve yazdırma/Excel öncesinde uyarılır. Kriterlerden hesaplanan not, tablodaki ↺ düğmesine basılmadan değiştirilemez; ↺ kriterleri silip nota göre otomatik dağıtıma döner (Geri al ile dönülebilir). İndirilen Excel’de kriter hücreleri açılır listeyle yalnızca geçerli puanları kabul eder, toplam ve performans formülleri kilitlidir (şifresiz; Gözden Geçir → Sayfa Korumasını Kaldır) ve dosya her açılışta yeniden hesaplanır.

Silme, yapıştırma, sıralama, liste temizleme ve aktarma işlemleri bildirimdeki **Geri al** ile geri alınabilir. Notlar 0–100 arasında, en fazla iki ondalıklı olabilir. Bir sınıfta en fazla 500 öğrenci olabilir.

**Bilgiler kaydedilmez.** Aynı bilgisayarı art arda farklı öğretmenler kullanabileceği için sayfa her açıldığında (yenilemede de) boş bir çalışmayla başlar; öğrenci girilmişken sayfadan ayrılmak istenirse tarayıcı uyarır. Uygulamanın önceki sürümlerinin tarayıcıda bıraktığı kayıtlar ilk açılışta silinir. Çalışmaya sonra devam etmek için 4. adımdaki **Yedek indir** ile JSON yedeği alın ve 1. adımdaki “yedek dosyasını açın” bağlantısıyla yükleyin. Yedek tüm sınıfları içerir. Öğrenci girildiğinde sayfanın üstünde yedek durumu görünür (“Yedek alınmadı”, “Son yedekten sonra değişiklik var”, “✓ Yedek güncel”); bu düğme de yedeği indirir. Öğrenci bilgileri hiçbir sunucuya gönderilmez. (Yalnızca e-Okul sütun seçimi tercihi hatırlanır.)

## Excel’in puanlama mantığı

### 9. sınıf

Kaynak: `9.SINIFLAR   1. DÖNEM PERF. ÖLÇEĞİ 2026.xlsx`.

| Ölçek | Kriter | Her kriterin geçerli puanları | Ham toplam |
| --- | ---: | --- | --- |
| 1. Tema Konuşma | 10 | 4, 6, 8, 10 | 40–100 |
| 2. Tema Konuşma | 10 | 4, 6, 8, 10 | 40–100 |
| 1. Tema Yazma | 9 | İlk 8 kriter: 4, 6, 8, 10; Özgünlük: 8, 12, 16, 20 | 40–100 |
| 2. Tema Yazma | 10 | 4, 6, 8, 10 | 40–100 |
| 1. Tema Kitap Okuma | 14 | 1, 2, 3 | 14–42 |
| 2. Tema Kitap Okuma | 14 | 1, 2, 3 | 14–42 |
| Ders İçi Gözlem | 6 | 1, 2, 3 | 6–18 |

**1. performans:** Her ölçeğin ham toplamı %25 ile çarpılır ve ayrı ayrı tam sayıya yuvarlanır. Sonuç bu dört katkının toplamıdır. Kaynak: `1. DÖNEM 1. PERFORMANS PUANI!E4:I4`. Bu yüzden dört ham toplamın ortalamasını sonradan yuvarlamak aynı işlem değildir. 40–100 arasındaki her tam not üretilebilir.

**2. performans:** Kitap toplamları 42’ye, gözlem toplamı 18’e bölünerek 100 ile çarpılır. Her 100’lük karşılık ayrı ayrı tam sayıya yuvarlanır. Ardından %33 + %33 + %34 ile ağırlıklı toplam hesaplanır. Kaynak: `1. DÖNEM 2. PERFORMANS PUANI!E4:H4`. Son toplam kaynak Excel’de yuvarlanmaz. En düşük sonuç 33’tür. Her hedef not tam olarak mümkün değildir; örneğin 85 için en yakın sonuç 84,98; 90 için 89,99’dur. 33–100 arasındaki 68 tam sayıdan yalnızca 14’ü tam olarak üretilebilir. Kaynak dosya bu hücreleri `0` sayı biçimiyle gösterdiği için her tam sayı hedefte çizelgede görünen not girilen notla aynıdır (en büyük fark 0,32); uygulama bu durumu onay istemeden kabul eder.

### 10. sınıf

Kaynak: `10.SINIFLAR 1. DÖNEM 1. ve 2. PERFORMANS PUANI DEĞERLENDİRME ÖLÇEKLERİ.xlsx`.

| Ölçek | Kriter | Geçerli puanlar | Ham toplam |
| --- | ---: | --- | --- |
| 1. Tema Konuşma | 11 | 1, 2, 3 | 11–33 |
| 2. Tema Konuşma | 6 | 1, 2, 3 | 6–18 |
| 1. Tema Yazma | 10 | 1, 2, 3 | 10–30 |
| 2. Tema Yazma | 7 | 1, 2, 3 | 7–21 |
| 1. ve 2. Tema Kitap Okuma | 14 | 1, 2, 3 | 14–42 |
| Ders İçi Gözlem | 6 | 1, 2, 3 | 6–18 |

**1. performans:** Her ölçeğin toplamı 100’lük sisteme çevrilip ayrı ayrı tam sayıya yuvarlanır (`ROUND(toplam/en çok*100,0)`), 1. performans bu dört puanın ortalamasıdır (`AVERAGE`, `0` sayı biçimiyle gösterilir). En düşük sonuç 33’tür; 33–100 arasındaki her tam not tam olarak üretilebilir, yalnızca 99 için en yakın sonuç 99,25’tir (çizelgede 99). Kriter sayfalarında “ÖLÇÜTLER” ve “AÇIKLAMALAR” sütunları vardır; 3 puan iyi, 2 orta, 1 geliştirilebilir anlamına gelir.

**2. performans:** 9. sınıfla aynıdır (%33 + %33 + %34).

### 11. sınıf

Kaynak: `11.SINIFLAR 1. DÖNEM PERF. ÖLÇEĞİ 2026.xlsx`.

| Ölçek | Ölçüt | Geçerli puanlar | Ham toplam |
| --- | ---: | --- | --- |
| 1. Tema Konuşma | 6 | 16 puanlık ölçütler 1–4 · 5–8 · 9–12 · 13–16; 18 puanlıklar 1–4 · 5–9 · 10–14 · 15–18 | 6–100 |
| 2. Tema Konuşma | 5 | 1–5 · 6–10 · 11–15 · 16–20 | 5–100 |
| 1. Tema Yazma | 6 | 16 puanlıklar 1–4 · 5–8 · 9–12 · 13–16; 18 puanlıklar 1–5 · 6–10 · 11–14 · 15–18 | 6–100 |
| 2. Tema Yazma | 5 | 1–5 · 6–10 · 11–15 · 16–20 | 5–100 |
| Ders İçi Gözlem | 6 | 1, 2, 3 | 6–18 |
| 1. ve 2. Tema Kitap Okuma | 14 | 1, 2, 3 | 14–42 |

Her düzey bir puan aralığıdır; aralıktaki her tam puan verilebilir. Uygulamada bu ölçütlere puan yazılır (öğrenci penceresinde düzeyi yanında gösterilir), Excel’de hücre yalnızca 1–16 gibi aralıktaki tam sayıları kabul eder.

**1. performans:** Her ölçek toplamının %25’i alınır ve toplanır; kaynak bu katkıları yuvarlamaz (ör. 86 → 21,5). 6–100 arasındaki her tam not tam olarak üretilebilir.

**2. performans:** Ders İçi Gözlem %34, 1. ve 2. Tema Kitap Okuma %33 + %33 (kaynaktaki sırayla).

**Kaynak dosyalardaki formül hataları (uygulamaya taşınmadı):** 10. sınıf dosyasında `I.Donem_Yazma_Per._Puanlar!E16:E43` bir satır kaymıştır; 13. öğrenciden itibaren her öğrenciye bir sonraki öğrencinin 1. Tema Yazma puanı yazılır. 11. sınıf dosyasında `1. Tema Konuşma` sayfasında 5., 10., 15. … 35. öğrencinin TOPLAM formülü (`K10`, `P10`, `U10`, `Z10`, `AE10`, `AJ10`, `AO10`) ilk ölçütü (Konu Seçimi) toplama katmaz. Uygulama her öğrenci için doğru formülü kullanır. Bu iki formül düzeltildiğinde, uygulamanın ürettiği kriter puanları özgün dosyalara yazılıp LibreOffice’te yeniden hesaplatılmış ve 1.208 durumun tamamında (her iki performans, 0–100 arası tam ve ondalıklı hedefler) sonuç uygulamayla aynı çıkmıştır.

### Dağıtım

Uygulama geçerli tüm ölçek toplamları arasından hedefe en yakın sonucu bulur. Aynı sonucu veren ölçek toplamları arasından her öğrenci için farklı bir seçim yapar: bir öğrenci yazmada, bir başkası konuşmada biraz daha yüksek puan alır. Her ölçek, en dengeli dağılımdaki puanından (100’lük sistemde) en fazla 12 puan uzaklaşır; yakın puanlar daha sık seçilir. Ölçek toplamı da kriterlere öğrenciden öğrenciye farklı dağılır. Kriterlerin çoğu ölçeğin genel düzeyine en yakın basamağı alır, bir kısmı bir basamak yukarıda ya da aşağıdadır, daha uzak basamaklar seyrektir. Böylece aynı notu alan öğrencilerin çizelgeleri birbirinin kopyası olmaz; hesaplanan not ve Excel’deki karşılığı bundan etkilenmez. Tam not (100) alan öğrencinin bütün kriterleri tam puandır. Kriterler yalnızca kaynakta belirtilen puan basamaklarını alır. Aynı öğrenci ve aynı notlar her zaman aynı dağılımı üretir (öğrenci, yedek dosyasıyla geri yüklendiğinde de). Bu ters hesaplama kaynak Excel’de bulunmayan, uygulamanın eklediği bir özelliktir. Toplam not tek bir kriter dağılımını belirlemez; üretilen dağılım, gerçekleşmiş gözlemleri yeniden elde ettiği iddiası taşımaz.

Kriter adları, alt ölçütler ve düzey açıklamaları kaynak dosyalardan alınmıştır. 11. sınıf metinlerinde dar sütun için tire ile bölünmüş sözcükler (ör. “gerçekleştiril-miştir”) birleştirilmiştir. Fazla boşluklar ve satır sonları düzenlenmiştir. `rubrics.js` ve `rubrics-10-11.js` kaynak dosyaların birebir kopyasıdır; kaynaktaki açık hatalar ayrı tutulan `corrections.js` ile, ölçekler yüklenirken düzeltilir. Her düzeltme değiştirdiği kaynak metni de içerir; kaynak metin bulunamazsa testler bunu bildirir. Düzeltilenler:

- Yazım hataları: “tartışırır” → “tartışır”, “üretirir” → “üretir” (bütün düzeylerin kitap okuma ölçekleri), “kuramuştur” → “kurmuştur”, “başarılır” → “başarılıdır”, eksik parantez “4 puan)”.
- 9. sınıf, 1. Tema Konuşma: açıklamadaki “yazma performans çalışması” → “konuşma performans çalışması”; “Söz varlığı” ölçütünün en alt düzeyi “Organizasyon” ölçütünden kopyalanmıştı, aynı ölçütün diğer düzeylerine göre yazıldı; “Beden Dili” ölçütünün en alt düzeyi “etkili kullanmış” diye olumlu okunuyordu, düzeyler 2. Tema Konuşma’daki gibi düzenlendi; “Temaya uygunluk” ve “zenginleşmiştir” ifadelerindeki dil hataları.
- 9. sınıf, 2. Tema Konuşma: konuşma görevindeki “Söz varlığı” ölçütü “Yazılı ürünü…” diye başlıyordu, “Sunumu…” yapıldı; “İçerik kurgusu” ölçütünün 2. ve 3. satırında başka ölçütlerden kopyalanan düzey metinleri aynı satırın diğer düzeylerine göre yazıldı; “planlama doğrultusunda”, “istenilen çok iyi”, “temasını” ifadeleri.
- 10. sınıf, 2. Tema Yazma: açıklama 2. Tema Konuşma’nın podcast görevini anlatıyordu (“BELİRLENEN BİR ŞAİR İLE İLGİLİ POTCAST HAZIRLANACAK”); ölçütler öğretici bir metnin edebî metne dönüştürülmesini ölçtüğü için “SEÇİLEN ÖĞRETİCİ BİR METİN EDEBÎ METNE DÖNÜŞTÜRÜLECEK” yazıldı.

Kaynak niyeti belirsiz kalan 9. sınıf 2. Tema Konuşma “İçerik kurgusu” ölçütünün ilk satırı (konuşma görevinde yazım ve noktalama kuralları) değiştirilmemiştir. Çıktılardaki birleştirilmiş kriter başlıkları, özgün dosyadaki birleşimleriyle korunur.

## Çıktı düzeni (yazdırma ve Excel)

Her sınıf düzeyinin ortak performans çizelgesi ve yedi ölçeği tek ve ortak bir tasarımla, yatay A4 sayfayı (10 mm kenar boşluğu) tam dolduracak şekilde oluşturulur:

- **Sütunlar öğrenci sayısı kadardır.** Boş öğrenci sütunu veya satırı oluşmaz.
- **Sayfa kuralı:** 25 öğrenciye kadar her ölçek tek sayfadır. 26–50 öğrenci en fazla iki sayfaya dengeli bölünür (ör. 34 → 17 + 17). Daha kalabalık sınıflarda sayfa başına en fazla 25 öğrenci olur. Bölünen tablolar aynı düzenle sonraki sayfada yeniden oluşturulur ve başlıkta sayfa numarası (1/2) yazar. Tüm ölçeklerde aynı öğrenciler aynı sayfa numarasındadır. Yazı boyutu, sayfaya sığacak en büyük değere kendiliğinden ayarlanır. Ortak çizelge, mümkünse bütün sınıfı tek sayfada gösterir.
- **Yazı boyutları birbirine yakındır:** Ölçüt adları kalın, düzey açıklamaları, puanlar ve adlar aynı ölçekte küçültülür. Başlık satırı gri, toplam satırı sarıdır.
- **Puanlar başlıkta:** Bir düzeyin puanı bütün kriterlerde aynıysa düzey başlığına yazılır ("Başlangıç Düzeyinde (4 puan)"). Açıklama hücrelerindeki tekrar eden "(4 puan)" notu kaldırılır. Puanı farklı olan kriterlerde (1. Tema Yazma "Özgünlük") not hücrede kalır.
- **Uzun adlar:** Üç ve daha fazla isimli öğrencilerin adı, ayrıca 16 karakterden uzun iki isimli adlar, dikey ad hücresinde iki dengeli satıra yazılır. Ortak çizelgede ad, ad sütununa sığıyorsa tek satıra yazılır; sığmıyorsa sayfa sayısını artırmadığı sürece iki satıra bölünür.
- **Baskı ve Excel ayrı ölçülür:** Yazdırma görünümü tarayıcının, Excel dosyası Excel'in yazı ölçüsüne (daha geniş satır aralığı, daha erken satır kaydırma) göre düzenlenir.
- **Excel'de satır yükseklikleri:** Kriter açıklaması satırlarının yüksekliğini Excel kendi yazı ölçümüyle belirler. Sayfa yapısı "1 sayfa genişliğinde, 1 sayfa yüksekliğinde" ve A4'tür. Böylece metin kesilmez, her sayfa tek kâğıda basılır. (Excel'in Sayfa Düzeni görünümü bu ölçeklemeyi göstermeyebilir; baskı önizlemesi ve PDF doğrudur.)
- **Formül bağlantıları:** Ortak çizelgedeki formüller her öğrencinin ilgili ölçek sayfasındaki toplam hücresine bağlıdır (ör. `ROUND('1. Tema Konuşma (2)'!H14*25/100,0)`). Elle girilen kriter puanları dosyanın belge özelliklerinde de saklanır, yeniden içe aktarılabilir.
- **10 ve 11. sınıf:** Aynı tasarım kullanılır. 10. sınıfın 1. performans ölçeklerinde ölçüt ve açıklama sütunları, 11. sınıfınkilerde dört düzey sütunu bulunur; bütün ölçütlerde aynı olan puan aralıkları (ör. 2. Tema Konuşma “1-5 puan”) düzey başlığına taşınır. 10. sınıf konuşma ölçeklerinde kaynakta not satırı olmadığından aynı dosyanın “3 puan iyi, 2 puan orta, 1 puan geliştirilebilir” notu kullanılır. 11. sınıf ölçeklerinin “Değerlendirme Sistemi” paragrafının son iki cümlesi değerlendirme satırına yazılır. Ortak çizelgenin sütunları ve formülleri her düzeyin kendi kaynak dosyasına göredir (10. sınıf: `AVERAGE`, 11. sınıf: `toplam*25/100`).
- **Az öğrencili sınıflar:** Değerlendirme satırı tarihin yanına sığmazsa tarih bir satır aşağı yazılır.
- **Kaynaktan farklar:** Kriter, düzey ve açıklama metinleri kaynak dosyadan alınır. 2. performans ölçeklerindeki kaynakta yarım kalan “NOT” cümlesinin yalnızca ilk cümlesi kullanılır. Bu ölçeklere kaynakta olmayan “en düşük/en yüksek puan” satırı eklenmiştir. Kaynakta “DEĞERLENDİRME ÖLÇEĞİ” ifadesi eksik olan 2. Tema Yazma başlığı tamamlanır. Kaynak metinlerdeki açık hatalar `corrections.js` ile düzeltilir (yukarıdaki listeye bakın). Okul adı boş bırakılırsa başlıklarda “………… LİSESİ” yazar.

## GitHub Pages’te yayınlama

1. Yeni bir GitHub deposu oluşturun.
2. Bu klasörün **içeriğini** deponun köküne yükleyin. `index.html` doğrudan kökte bulunmalı; `assets` klasör yapısı korunmalıdır. Kaynak Excel dosyasını veya öğrenci yedeklerini yüklemeyin.
3. Depoda **Settings → Pages → Build and deployment** bölümünü açın.
4. **Source: Deploy from a branch**, **Branch: main**, **Folder: /(root)** seçip **Save** düğmesine basın.
5. GitHub’ın gösterdiği Pages adresini açın.

Derleme adımı veya npm kurulumu gerekmez. Dosya bağlantıları göreli olduğu için proje alt adreslerinde de çalışır. `.nojekyll` dosyası pakete dahildir.

[GitHub’ın yayınlama belgesi](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Yerel çalıştırma

Depoyu indirip (Code → Download ZIP) bir klasöre çıkarın ve `index.html` dosyasını çift tıklayarak açın. Öğrenci ekleme, not dağıtımı, Excel ve PDF çıktıları internet bağlantısı veya yerel sunucu gerektirmez. `app.bundle.js` ve `assets` dahil paket dosyalarını aynı klasör yapısında tutun.

İsterseniz klasörde `python3 -m http.server 4173` çalıştırıp `http://localhost:4173` adresini de açabilirsiniz. Yerel dosya ve web adresi ayrı tarayıcı kayıtları kullanır; çalışmanızı aralarında taşımak için **Yedek indir / Yedek aç** kullanın.

Kaynak JavaScript dosyalarını değiştiriyorsanız ilk seferde `npm ci`, ardından `npm run build` çalıştırın. Bu işlem tarayıcının doğrudan yüklediği `app.bundle.js` dosyasını günceller. Kullanım ve GitHub Pages yayını için npm gerekmez; hazır paket bu dosyayı içerir.

## Testler ve dosyalar

- `node --test tests/core.test.js`: Üç sınıf düzeyinin ölçekleri ve formülleri, puan sınırları, tüm yasal ham toplamlar, 40–100 arasındaki ilk performans notları, ikinci performansın tüm 0–100 tam hedefleri için en yakın sonuç, yuvarlama, içe aktarma ve rapor kabul kuralları.
- `app.bundle.js`: `npm run build` ile kaynak modüllerden üretilen, yerel dosya ve GitHub Pages üzerinde çalışan tarayıcı paketi.
- `rubrics.js`: Öğrenci bilgisi içermeyen 9. sınıf kaynak ölçek tanımları (`tests/extract_source.py`).
- `rubrics-10-11.js`: 10 ve 11. sınıf kaynak ölçek tanımları (`python3 tests/extract_grades.py <10. sınıf.xlsx> <11. sınıf.xlsx>` ile üretilir).
- `levels.js`: Sınıf düzeyleri; her düzeyin ölçekleri, ortak çizelge sütunları ve performans formülleri.
- `core.js`: Dağıtım ve hesaplama.
- `layout.js`: Ortak çizelge ve yedi ölçeğin sayfa yerleşimi, sayfalara bölme ve formül bağlantıları (yazdırma ve Excel için ortak).
- `corrections.js`: Kaynak metinlerdeki açık hataların düzeltmeleri; her düzeltme değiştirdiği kaynak metni içerir.
- `reports.js`: Baskı görünümü ve çıktı öncesi kontroller.
- `xlsx.js`: OOXML şablonunu ortak rapor düzeniyle doldurma ve Excel okuma (sınıf düzeyi indirilen dosyanın özelliklerine yazılır; özgün ölçek dosyasında 1. Tema Konuşma sayfasının ilk ölçütünden tanınır).
- `template.js`: Kişisel örnek verileri temizlenmiş Excel şablonu (biçemler, kaynak başlık ve not metinleri).
- `assets/jszip.min.js`: Yerel paketlenmiş JSZip; lisansı aynı klasördedir. Uygulama harici CDN çağırmaz.

Excel formülleri, kaydedilen sayısal sonuçlar ve tarayıcı çıktıları test edilmiştir. Uygulamanın indirdiği Excel dosyası Microsoft Excel’de açılmış; sayfa koruması, kriter hücrelerindeki geçerli puan listesi ve bir kriter değiştirildiğinde toplam ile performans notunun yeniden hesaplandığı doğrulanmıştır. Ayrıca uygulamanın ürettiği kriter puanları özgün kaynak dosyaya yazılıp Excel’de yeniden hesaplatılmış; 1. performansın 40–100 arasındaki tüm notlarında, 2. performansın 33–100 arasındaki tüm tam sayı hedeflerinde ve sınır dışı değerlerde Excel sonucu uygulamanın sonucuyla aynı çıkmıştır.
