# OrtakHat · Dashboard yerleşimi

Yerel `feature/shadcn-dark-ui` dalında başlangıç noktası `a837b44`. Aşağıdaki ilk sütundaki görseller bu commit'ten korundu. V0 görüntüleri `~/Desktop/ortakhat-ui-reference` kaynaklarının geçici bir kopyası Next.js 16 ile çalıştırılarak alındı. Referanstaki örnek kişi, fiyat, karar, tarih ve durumlar yalnızca karşılaştırma görsellerinde yer alıyor.

## Görsel karşılaştırma

Her karşılaştırmada solda önceki arayüz, ortada v0, sağda yeni yerleşim var. Masaüstü genişliği 1440 px. [Mobil ekranları birlikte inceleyin](docs/redesign/compare-mobile.png).

| Ekran ve karşılaştırma | Önceki | v0 | Yeni masaüstü | Tablet | Mobil |
| --- | --- | --- | --- | --- | --- |
| [İhale fırsatları](docs/redesign/compare-discover.png) | [Önce](docs/ui/1440-discover.png) | [Referans](docs/redesign/reference/ref-discover.png) | [1440 px](docs/redesign/1440-discover.png) | [768 px](docs/redesign/768-discover.png) | [375 px](docs/redesign/375-discover.png) |
| [Belge yükleme](docs/redesign/compare-upload.png) | [Önce](docs/ui/1440-upload.png) | [Referans](docs/redesign/reference/ref-upload.png) | [1440 px](docs/redesign/1440-upload.png) | [768 px](docs/redesign/768-upload.png) | [375 px](docs/redesign/375-upload.png) |
| [Üretim ortakları](docs/redesign/compare-partners.png) | [Önce](docs/ui/1440-partners.png) | [Referans](docs/redesign/reference/ref-partners.png) | [1440 px](docs/redesign/1440-partners.png) | [768 px](docs/redesign/768-partners.png) | [375 px](docs/redesign/375-partners.png) |
| [Kâr ve nakit](docs/redesign/compare-finance.png) | [Önce](docs/ui/1440-finance.png) | [Referans](docs/redesign/reference/ref-finance.png) | [1440 px](docs/redesign/1440-finance.png) | [768 px](docs/redesign/768-finance.png) | [375 px](docs/redesign/375-finance.png) |
| [Onay ve tutanak](docs/redesign/compare-approval.png) | [Önce](docs/ui/1440-approval.png) | [Referans](docs/redesign/reference/ref-approval.png) | [1440 px](docs/redesign/1440-approval.png) | [768 px](docs/redesign/768-approval.png) | [375 px](docs/redesign/375-approval.png) |

- **Çalışma alanı** — Dosya seçimi yan menüye, daraltma kontrolü üst çubuğa alındı. Çerçeveli içerik alanı, daraltılmış menü ve mobil çekmece aynı navigasyonu kullanıyor.
- **İhaleler** — Önceki kart ızgarasının yerini dört özet kartı, aktif dosyanın nakit grafiği, karar paneli ve filtreli liste aldı. Filtreler liste toplamlarını değiştiriyor. Karar ve grafik aktif siparişi izliyor.
- **Belgeler** — Tek sütunlu form ikiye ayrıldı. Kaynak metnin yanında mevcut yerel çıkarım fonksiyonunun bulduğu alıntılar görünüyor. [Dolu örnek](docs/redesign/1440-evidence.png) ve [mobil önizleme](docs/redesign/375-evidence.png). İnceleme formunda kaynak metin ve düzenlenebilir alanlar yan yana.
- **Ortaklar** — Ayrı firma kartları yerine aynı başlıklar altında kapasite, fiyat, net katkı, uygunluk ve işlem sütunları var. Dar alanda firma başına etiketli satırlar gösteriliyor. Üstteki dağılım grafiği teyitli kapasiteyi ve açığı gösteriyor.
- **Finans** — Karar şeridi dördüncü gösterge kartına dönüştü. Referansın genel bakış hiyerarşisi kullanıldı. Geniş nakit grafiği, altında yatay senaryo kontrolleri, maliyet karşılaştırması ve karar gerekçeleri var. Nakit hareketlerinin zamanını korumak için basamaklı eğri kullanıldı.
- **Onay** — Karar ve kayıt geçmişi yan yana. İlerleme göstergesinin altında kaynak ve insan doğrulaması, ardından karar açıklaması ve kalan adımlar var.

## Son doğrulama

- `npm test` 15/15 geçti. `npx tsc --noEmit`, `npm run lint`, `npm run build` ve `git diff --check` başarılı. Next.js 15, next lint komutu için kullanımdan kaldırma bildirimi verdi.
- Chrome’da 1440, 768, 375 ve 320 px genişliklerde beş ekran kontrol edildi. Sayfa düzeyinde yatay taşma görülmedi. Mobilde görsel olarak gizlenen tablo başlıklarının iç genişliği, kırpılmış başlık alanından büyük. Görünür satırlarda etiketler ayrıca gösteriliyor.
- Masaüstünde iki tema ve 375 px koyu tema için axe-core otomatik renk kontrastı taraması yapıldı. Son taramada ihlal raporlanmadı. İlk geçişteki kontrast düşüşü giderildi. İki nakit grafiğinde de ilk çizim ve senaryo değişimi kontrol edildi.
- Örnek PDF, 1.520 karakter ve 14 yerel kanıt önizlemesi verdi. Firma seçimi dağılımı değiştirdi. İnsan doğrulaması ve kayıt, yenileme sonrasında korundu. Test kaydı açıldı ve silindi. Testler geçici Chrome profilinde çalıştı.
- 1.000 adet ve 600/400 paylaşımında %0 avansla 52,50 milyon ₺ nakit ihtiyacı, %25 avansla 37,50 milyon ₺ ihtiyaç ve 4,32 milyon ₺ net katkı görüldü. %10 malzeme artışı ve 30 gün tahsilat gecikmesiyle net katkı −660.000 ₺ ve karar ret oldu.
- Motor, API, modeller, paketler ve testler değiştirilmedi. Canlı Meta bu turda yeniden denenmedi. Önceki turda HTTP 401 alınmıştı. Safari, Firefox ve fiziksel cihazlar doğrulanmadı. Main'e merge veya push yapılmadı.

## Kaynaklar

`src/app/` altında dashboard.css, globals.css, layout.tsx ve page.tsx. `src/components/` altında WorkspaceShell, TenderDiscovery, ClauseVerifier, OrderEditor, WorkshopSelector, ProductionAllocation, DecisionCockpit, CashflowChart ve DecisionTools.

---

<details>
<summary>Önceki entegrasyon raporu · a837b44</summary>

# OrtakHat arayüz entegrasyonu

## Git ve kapsam

Çalışma dalı `feature/shadcn-dark-ui`. Başlangıçta çalışma ağacı temizdi. Yerel dal ile yerel `main` aynı commit’teydi (`c6dee84`). GitHub'daki `MehmetEminDanli/HackathonProje` deposundan güncel `origin/main` alındı. Çalışma dalı doğrudan ardıl `9a6dd76` üzerine ilerletildi. Yerel `main` yerinde kaldı. Uygulama değişiklikleri `fd16374` commit’inde, bu rapor ve 15 PNG onu izleyen yerel belge commit’indedir. Push veya merge yapılmadı.

Referans olarak `~/Desktop/ortakhat-ui-reference` içindeki globals.css, dashboard-shell, overview-screen, secondary-screen ve ui/button incelendi. Tailwind 3.4 sınıf tabanlı tema mekanizması ve CSS değişkenleri kullanıldı. Next.js 15 ve Recharts 2 korundu. V0 geçmişi, örnek verileri, kilit dosyası ve yapılandırması taşınmadı. Paket tanımları, karar motoru, domain, örnek senaryolar ve test dosyaları değişmedi.

## Değiştirilen kaynaklar

| Dosyalar | Uyarlama |
| --- | --- |
| src/app/layout.tsx, src/app/globals.css | Varsayılan koyu tema, #090a0b zemin, antrasit yüzeyler, açık tema, odak ve hareket stilleri. PartnerEditor dahil ortak form ve panel sınıfları. |
| src/components/WorkspaceShell.tsx | Dashboard menüsü ve üst çubuk, demo işareti, mobil tutanak düğmesinin erişilebilir adı. Aktif sipariş, tema, gezinme ve mobil diyalog korundu. |
| src/components/TenderDiscovery.tsx | Başlık, filtreler ve ihale kartları. Mevcut yerel tarama simülasyonu demo olarak etiketlendi. |
| src/components/ClauseVerifier.tsx, src/components/OrderEditor.tsx | PDF alanı, kanıtlar, doğrulama sayacı, analiz durumu ve uyumlu sipariş formu. Meta onay kutusu ve PDF API akışı korundu. |
| src/components/WorkshopSelector.tsx, src/components/ProductionAllocation.tsx | Firma kartları, seçili ortak durumu, hesaplanan üretim yüzdeleri ve kapasite çubuğu. |
| src/components/DecisionCockpit.tsx, src/components/CashflowChart.tsx, src/components/StressControls.tsx | Üç finans kartı, karar uyarısı, gerçek zaman çizelgesinden gün sayısı, mavi bakiye ve yeşil/kırmızı limit, senaryo kaydırıcıları. CSS ve Recharts hareketleri sistemin azaltılmış hareket tercihine uyar. |
| src/components/DecisionTools.tsx, src/components/HandoverSummaryModal.tsx | Onay durumunun ekran okuyucuya bildirimi, tutanak ve kayıt stilleri, demo belgelerinde görünür ve düz metin işareti. Mevcut localStorage kaydı korundu. |

## Doğrulama

İlk yerel sürümde 14/14 test geçti. Güncel kaynakta ilk denemede eski node_modules içindeki eksik unpdf nedeniyle PDF testi yüklenemedi. Mevcut kilit dosyasındaki paket kuruldu. UI çalışması başlamadan 15/15 test geçti.

| Son kontrol | Sonuç |
| --- | --- |
| npm test | 15 geçti, 0 başarısız, 0 atlandı |
| npx tsc --noEmit | Geçti |
| npm run lint | ESLint hatası veya uyarısı yok. Next.js, next lint komutunun kullanımdan kaldırılacağını bildiriyor. |
| npm run build | Üretim derlemesi ve 7/7 sayfa üretimi başarılı |
| git diff --check | Geçti |

### 1.000 adetlik demo sipariş

Ana üretici 600, ortak 400 adet. Nakit limiti 40 milyon ₺. Aşağıdaki değerler tarayıcıda klavyeyle değiştirilen senaryolardan okundu. Mevcut motor testleri %25 avans için 3.180.000 ₺ faiz ve stres için ret kararını da doğruluyor.

| Avans | Malzeme artışı | Ek vade | Net katkı | En yüksek nakit ihtiyacı | Asgari avans |
| --- | --- | --- | ---: | ---: | ---: |
| %0 | %0 | 0 gün | +2.520.000 ₺ | 52.500.000 ₺ | %20,83 |
| %25 | %0 | 0 gün | +4.320.000 ₺ | 37.500.000 ₺ | %20,83 |
| %25 | %10 | 0 gün | +960.000 ₺ | 40.500.000 ₺ | %25,83 |
| %25 | %10 | 30 gün | −660.000 ₺ | 40.500.000 ₺ | %25,83 |

### Chrome kontrolleri

Playwright ile yerel üretim derlemesinde beş ekran 1440, 768, 375 ve 320 piksel genişlikte açıldı. Sayfa düzeyinde yatay taşma gözlenmedi. 320 pikselde azaltılmış hareket kullanıldı. Masaüstünde iki temada, 375 pikselde koyu temada axe-core renk kontrastı kontrolü yapıldı. Otomatik taramada ihlal bulunmadı.

- Menü daraltma, mobil çekmece, aktif ihale seçimi, filtre, tema geçişi, firma formu, grafik ve kaydırıcılar denendi. Farklı ortak seçimi dağılımı değiştirdi.
- Örnek PDF, mevcut yükleme akışında 1.520 karakter verdi. Meta onayı verilmeden yerel çıkarım ile sipariş düzenleyici açıldı. Form dört genişlikte kontrol edildi.
- Tutanak penceresinde Tab ve Escape denendi. Geçici tarayıcı profilinde son madde onaylandı ve adlandırılmış tutanak kaydedildi. Yenilemeden sonra 4/4 onay ve kayıt görüldü.

### Ekran görüntüleri

| Ekran | Masaüstü | Tablet | Mobil |
| --- | --- | --- | --- |
| İhale Fırsatları | [1440 px](docs/ui/1440-discover.png) | [768 px](docs/ui/768-discover.png) | [375 px](docs/ui/375-discover.png) |
| Belge Yükle | [1440 px](docs/ui/1440-upload.png) | [768 px](docs/ui/768-upload.png) | [375 px](docs/ui/375-upload.png) |
| Üretim Ortakları | [1440 px](docs/ui/1440-partners.png) | [768 px](docs/ui/768-partners.png) | [375 px](docs/ui/375-partners.png) |
| Kâr ve Nakit | [1440 px](docs/ui/1440-finance.png) | [768 px](docs/ui/768-finance.png) | [375 px](docs/ui/375-finance.png) |
| Onay ve Tutanak | [1440 px](docs/ui/1440-approval.png) | [768 px](docs/ui/768-approval.png) | [375 px](docs/ui/375-approval.png) |

## Doğrulama sınırları

Mevcut yerel Meta ayarıyla yalnızca sentetik bir bağlantı testi yapıldı. Servis HTTP 401 döndürdü. Canlı model yanıtı doğrulanamadı. Anahtar ve ortam dosyaları Git’e eklenmedi. Tarayıcı testleri Chrome ile sınırlı. Fiziksel cihaz, Safari, Firefox, yazıcı ve sistem panosu ayrıca doğrulanmadı.

</details>
