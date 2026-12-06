# Kalite kaydı: spec 0025 (tabtab init, list_projects bağlama)

Head SHA: d54693e436886071b11f9a8756312daaef8ee58b. Kod head: 51230304e6aeccf6f6c99a9bdacd1920196c283a (kod head ile bu head arasında yalnız `docs/kanit/0025-qa.md`, `-appsec.md`, `-audit.md`, `-folds.md` değişti; `git diff --name-only 51230304..HEAD` ile doğrulandı).
Girdiler: spec §3 REQ-1..REQ-7, §5 AC-1..AC-14; QA, AppSec, audit, folds, teslim raporları.
Bu kayıt QA tablosunu kopyalamaz; REQ -> AC bağını ve kopuk halkaları kaydeder. Kanıtı bu birim üretmedi, QA ve AppSec raporuna atıf yapılır.

Verdict: COMPLIANCE READY (kalite ve izlenebilirlik: 0 kopuk halka; uyum: 0 açık madde). Teslimde CEO'ya iletilecek iki kabul edilmiş artık risk var (F-1, F-2), aşağıda.

## 1. İzlenebilirlik: REQ -> AC -> test -> kanıt

| REQ | AC | Test (QA raporundaki ad) | Kanıt | Durum |
|---|---|---|---|---|
| REQ-1 boş argüman nesnesi | AC-1 | `AC-14 init asked the server with list_projects` | QA: `tabtab.test.js` 117/0; mutasyon `project-input` yakalandı | MET |
| REQ-2 listelenen kod, `y` ile bağlama, harf büyüklüğü duyarsız | AC-3, AC-4, AC-5, AC-6 | `AC-15 ... no terminal / n / y`, `S-01 ...`, `AC-6a`, `AC-6b (tr_TR)`, `AC-6 init() has no toLocale...` | QA: 117/0; mutasyonlar (exact match, toLocaleUpperCase) yakalandı | MET |
| REQ-3 listede yoksa sormadan bağla | AC-2 | `AC-14 init binds a code the server does not list yet`, `AC-8 binds (99 items)` | QA: 117/0 | MET |
| REQ-4 okunamayan liste: `ERR maintenance project-list` | AC-7, AC-8 | `AC-7/8 refused (...)`, `AC-7 envelope refused (...)` | QA: 117/0; 8 mutasyon yakalandı (100 öğe, CODE_RE, hasMore, total, tek blok, type text vb.) | MET |
| REQ-5 sunucu metni çıktıda yok | AC-12 | `AC-12 prompt is exactly the expected bytes`, `AC-12 title marker in no prompt, stdout or stderr` | QA: 117/0; mutasyon `re-add [y/N]` yakalandı. AppSec: sunucu metni hostile-input harness, 43 durum | MET |
| REQ-6 fake sıkı reddeder ve sabit şekille yanıtlar | AC-9, AC-10 | `AC-9 non-empty arguments rejected ...`, `AC-9 absent or empty arguments accepted`, `AC-10 fake default answer deep-equals the fixture ok member` | QA: 117/0 | MET |
| REQ-7 şekiller tek fixture, uydurma değerler | AC-11 | `AC-11 fixture shape`, `AC-11 fixture holds no home path or UUID` | QA: 117/0; audit: fixture §7 bloğu ile bayt eşit | MET |
| (kapsam kontrolü, REQ yok) | AC-13 | QA elle diff: `harness/test/` altında tam üç dosya; `tabtab.test.js` yalnız eklenen satır; `fake-tabtab.js` 2 silinen satır izinli | QA ve audit bağımsız tekrarladı | MET |
| (kapsam kontrolü, REQ yok) | AC-14 | `harness/bin/check --fast` exit 0, 0 FAIL, 5033 ok; `lint.js`: `LINT GREEN: 86 ok, 0 failed`, `unlocks-header` ok | QA ve audit | MET |

Her REQ en az bir AC'ye bağlı. AC-1..AC-14 her biri QA tablosunda PASSED ve kanıtlı.

## 2. Kopuk halka kontrolleri
- REQ AC'siz: yok.
- AC kanıtsız: yok (AC-1..AC-14 hepsi QA'da PASSED).
- Öksüz test (REQ'siz test): yok bulundu; QA "yalnız uygulamayı doğrulayan test bulunmadı" diyor. Ben testleri tek tek açmadım, bu QA'ya dayanır.
- Eski kanıt: yok. QA, AppSec ve audit kod head 51230304 üzerinde koştu; sonraki commitler yalnız rapor dosyaları.
- Not (QA INFO-2): mevcut test adları eski suite numarasını taşıyor (`AC-14 init ...`, `AC-15 ...`); eşleme davranışa göredir, spec AC numarasına göre değildir. Kanıtı etkilemez, izlenebilirlik okuyucusu için not.
- Not: QA raporu "No folds file exists" diyor, folds dosyası sonradan eklendi (audit sonrası). Zamanlama tutarlı, çelişki yok; foldlar yalnız süreç bulgusu ve INFO.

## 3. Fold izi
| Fold | Kaynak rapor | Bulgu | Önem | Durum |
|---|---|---|---|---|
| F-1 | `0025-audit.md` F-1 | `4dd76e0 chore(0020)` 0025 dalında; `main` PR'ı zaten CEO'ya gidiyor | LOW | kabul edilmiş artık risk; PR gövdesinde adı geçecek |
| F-2 | `0025-audit.md` F-2 | canlı okuma ana oturumun TabTab MCP bağlantısıyla yapıldı (saklı kimlik bilgisi), routing probe kuralına uymuyor | LOW | kabul edilmiş artık risk; CEO teslimde onaylamalı |
| I-1 | `0025-audit.md` I-1 | teslimde "G-14 closed by 0022" ifadesi routing.md ile çelişiyor | INFO | ayrı spec ile düzeltilecek |
| I-2 | `0025-audit.md` I-2 | teslim `4dd76e0` ve `0025-live-shape.md` anmıyor | INFO | teslime dokunulunca eklenecek |

Açık LOW sayısı 2 (en fazla 3). Açık MEDIUM yok. AppSec açık bulgu: 0, PASS. Not: F-2 bir güvenlik değil süreç bulgusu, ama kimlik bilgisiyle ilgili olduğu için CEO bilgisine sunulur.

## 4. Uyum kontrol listesi (`templates/uyum-kontrol.md` sırası)
| Alan | Durum | Gerekçe / kanıt |
|---|---|---|
| Kişisel veri | NOT APPLICABLE (kişisel veri yok) | Spec yeni veri toplamaz, saklamaz; fixture uydurma değerler (AC-11: gerçek kod, id, başlık, ev yolu, UUID yok; testle kanıtlı). Canlı okumada yalnız anahtar adları ve sayılar kaydedildi (`0025-live-shape.md`, F-2). Özel alan (kimlik, sağlık, ödeme, konum, çocuk) yok |
| Bağımlılık lisansları | NOT APPLICABLE (yeni bağımlılık yok) | `git diff --name-only 4dd76e0..HEAD` içinde package, lock veya csproj dosyası yok. Değişen: tabtab.js, fake-tabtab.js, fixture, test, teslim ve kanıt dosyaları |
| Mağaza kuralları | NOT APPLICABLE (mobil iş yok) | Spec harness/CLI işi |
| Erişilebilirlik | NOT APPLICABLE (arayüz yok) | CLI komutu; ekran değişikliği yok |
| Güvenlik referansı | MET | `0025-appsec.md`: Verdict PASS, açık bulgu 0, head 51230304 (kod head) |
| Hukuki değerlendirme | NOT APPLICABLE | Hukuk görüşü gereken madde saptanmadı; bu kayıt hukuki görüş vermez |

Sonuç satırı: COMPLIANCE READY (0 açık madde).

## 5. Sınırlar
- Testleri bu birim koşmadı; sayılar (117/0, check --fast, lint 86 ok) QA, AppSec ve audit raporlarından atıftır.
- Bağımlılık yokluğu `git diff` dosya adlarından çıkarıldı; `npm ls` koşturulmadı çünkü yeni paket yok.
