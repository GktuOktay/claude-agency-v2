# 0054 gate turu 1 — bulgular ve spec'e işlenmeleri (2026-12-25, head: draft)

Sonuçlar: `spec-critic` FAIL (2 HIGH), `appsec` PASS, `architecture-board` koşullu onay (`0054-board.md`). HIGH bulgu olduğu için `spec-critic` 2. turu gerekir. Bölüm numaraları spec'e aittir; 7.1 içindeki kurallar LOC numarasıyla anılır.

| Bulgu | Önem | Bulgu (tek satır) | Değişen bölüm |
|---|---|---|---|
| C54-1 | HIGH | Temizliği kimin, nereden çalıştırdığı ve neyi sileceği kesin değildi | LOC-4, check LOC-4, LOC-1 (işaret veritabanı), Summary, §14 Q-1 |
| C54-2 | HIGH | Yeni referansa paralel iş akışından ulaşılamıyordu | Unlocks, Summary, 7.2 (10, 11), AC-2, AC-3, F1-T2 |
| C54-3 | MEDIUM | Üretimde ikiz reddinin koşulu belirsizdi | LOC-7 |
| C54-4 | MEDIUM | `appsec` tetikleyicisi ve "sapma yok" cümlesi LOC-4 ve LOC-13'ü kapsamıyordu | 7.2 (8, 9), AC-2 |
| S54-9 | C54-4 ile | Aynı kapsam eksiği | 7.2 (8, 9) |
| C54-5 | MEDIUM | Şablon adı ve yarım kalan şablon tanımsızdı | LOC-3 |
| C54-6 | LOW | Anahtar üretimi, port seçimi ve compose değişikliği belirsizdi | LOC-1, LOC-2 |
| C54-7 | LOW | İmaj ve paket sabitleme gevşekti | LOC-9, check LOC-9 |
| S54-7 | C54-7 ile | Aynı sabitleme eksiği | LOC-9 |
| C54-8 | LOW | `<base>` tanımsızdı | başlık, §5 |
| C54-9 | LOW | Kriterler sabit spec yoluna bağlıydı | §5, AC-1, AC-2 |
| S54-1 | MEDIUM | Port yönlendirmesi uzak sunucuyu loopback gösterir | LOC-13, check LOC-13, LOC-4 |
| S54-2 | MEDIUM | Süreç içi ikiz üretim derlemesinde seçilebilirdi | LOC-6, check LOC-6, check LOC-7 |
| S54-3 | MEDIUM | Webhook için imzasız istek, boş sır ve imza dışı alan durumları eksikti | LOC-8 (webhook) |
| S54-4 | LOW | Ortam tanımsızken sağlayıcı adresi ve parola denetimi yoktu | LOC-7, check LOC-7 |
| S54-5 | LOW | Anahtar komuttan önce denetlenmiyor, `FLUSHDB` diğer kodda serbestti | LOC-2, check LOC-4 |
| S54-6 | LOW | Uygulama ve ikiz portları ağa açık olabilirdi | LOC-2, LOC-6, check LOC-6 |
| S54-8 | LOW | Gerçek kişiye ait olabilecek seed değerleri serbestti | LOC-13, check LOC-13 |
| S54-10 | INFO | Elle girilen veri kaybolur; istisnanın sınırı yazılmalı | LOC-4, Summary |
| B54-1 | MEDIUM | Bogus gereksiz bağımlılık | LOC-10, kaynaklar, 7.3, AC-4, AC-5, §6, §12, Summary |
| B54-2 | MEDIUM | "version or digest" SRV-1'den gevşek | LOC-9, check LOC-9 |
| B54-3 | MEDIUM | LOC-1 Redis'i zorunlu gösteriyor, ikizlerin yerini söylemiyordu | LOC-1, check LOC-2 |
| B54-4 | LOW | §6'da iki alternatif eksikti | §6 |
| B54-5 | LOW | HTTP posta API'si Mailpit'e düşmez | LOC-8 (posta) |
| B54-6 | LOW | S3Mock ile tarayıcı CORS'u doğrulanmadı | LOC-8 (S3) |
| B54-7 | LOW | Yarım şablon son adı alabiliyordu | LOC-3 |
| B54-8 | INFO | `STACK.md`'de PostgreSQL ve Redis satırı yok | spec değişmedi; bir sonraki `STACK.md` değişikliğinde kayda alınır |

## İşlerken eklenen sıkılaştırmalar (2. turda bakılsın)
- LOC-4: ana checkout karşılaştırması `--path-format=absolute` ile yapılır; yoksa alt klasörde iki yol farklı yazılır ve ret çalışmaz.
- LOC-1, LOC-4: işaret, compose dosyasındaki `POSTGRES_DB: local_only` veritabanıdır (göreli bind mount gerekmez).
- LOC-13: izin verilen ad "şablon adı" yerine `<tpl>_build`; seed bu ada yazar (C54-5).
- LOC-2: S3 bucket adında `_` geçersiz olduğu için bucket adında `-` yazılır (kaynaktan doğrulanmadı).
- AC-2: `standards-index.md`'de iki ek aynı satırda olduğu için `grep -o` sayımı eklendi.

## Round 2 and rehearsal
Önem sütununda `-`: önem bildirilmedi.

| Bulgu | Önem | Bulgu (tek satır) | Değişen bölüm |
|---|---|---|---|
| S54R2-1 | - | Adın `_local` ya da `_ci` içermesi yeterliydi; artık bu ekle bitmeli | LOC-13 |
| S54R2-2 | INFO | Kabul edildi: test işçisi başına veritabanı için ürün spec'i gerekir | spec değişmedi |
| C54R2-1 | - | Var olan volume'da `local_only` veritabanı oluşmaz; bir kez elle oluşturulmalı | LOC-1 |
| C54R2-2 | LOW | Kabul edilen artık risk: `delivery-management` dışında temizlik söylenmiyor; sahipsiz veritabanları kalır, veri kaybı yok | spec değişmedi |
| D54-1 | - | 9. işaretçinin ekleme yeri ve metni: `REL-4`'ten hemen sonra | 7.2 (9) |
| D54-2 | - | Summary'de "eight pointer edits" yerine "pointers in 8 files" | Summary |
