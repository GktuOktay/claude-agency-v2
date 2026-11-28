# Spec 0009 teslim kaydı

## T-2: Türkçe dosyalarda güncellenen cümleler (AC-5)

Komut (T-2 öncesi): `grep -n "main'e\|tek tek\|her seferinde\|Tip 1\|park" README.md docs/GEREKSINIM-ANALIZI.md site/index.html`. Satır numaraları T-2 öncesi dosyalara aittir.

### Değişti

| Dosya:satır | Önce | Sonra |
|---|---|---|
| README.md:16 | belirsizlikte "park et", kota | Tip 1 belirsizlikte birim işi park edip öneriyle bildirir, ana oturum öneriyi uygular ve Varsayımlar'a yazar; kota |
| docs/GEREKSINIM-ANALIZI.md:72 (GEN-02) | prod deploy, main'e push, mağaza | prod deploy, main'e push/merge (tek istisna: imzalı spec'in teslim PR'ının merge'ü; imza bunu da onaylar, CI yeşil ve doğrulama zinciri temiz olmalıdır), mağaza |
| docs/GEREKSINIM-ANALIZI.md:74 (GEN-04) | görevi park et, bildirim gönder, bağımsız görevlere devam et. | birim görevi park eder, soruyu önerisiyle bildirir, bağımsız görevlere devam eder; ana oturum önerilen seçeneği uygular, Varsayımlar'a "Tip 1" diye yazar, CEO'ya tek satırla bildirir ve CEO itiraz ederse geri alır (zarf eylemi, güvenlik/veri kaybı konusu ve imzalı spec değişikliği hariç). |
| docs/GEREKSINIM-ANALIZI.md:75 (GEN-09) | Park edilen Tip 1 soruları anında masaüstü bildirimiyle gelir; | Park edilen Tip 1 soruları önerisiyle birlikte anında masaüstü bildirimiyle gelir (ana oturum öneriyi uygular, CEO itiraz ederse geri alınır); |
| docs/GEREKSINIM-ANALIZI.md:232 (DEL-05) | birleştirme CEO onayıyla, tek tek (GEN-02). | birleştirme: imzalı spec'in teslim PR'ı için imza bunu da onaylar (CI yeşil, doğrulama zinciri temiz; ana oturum sormadan birleştirir ve raporlar); main'e giden başka her push/merge CEO onayıyla, tek tek (GEN-02). |
| site/index.html:401 | plan, issue, PR · main: sen onaylarsın | plan, issue, PR · main: imzan onaylar |
| site/index.html:427 | plan, issue, PR; main: sen onaylarsın | plan, issue, PR; main: imzan onaylar |
| site/index.html:507 | Bir onay bir sonrakine geçmez. Kural anayasada yazılı. | Bir onay bir sonrakine geçmez. Tek istisna: imzaladığın spec'in teslim PR'ının main'e birleştirilmesi imzana dahildir (CI yeşil ve doğrulama zinciri temizse). Kural anayasada yazılı. |
| site/index.html:508 | `<span>main'e birleştirme</span>` | `<span>main'e diğer birleştirmeler</span>` (yedi kutu kaldı, "yedi" sayısı doğru) |
| site/index.html:572 (gömülü veri, Approver) | spec'i imzalar, main'e birleştirmeyi, deploy'u ve yayını tek tek onaylar. | spec'i imzalar (imza, teslim PR'ının main'e birleştirilmesini de onaylar), deploy'u ve yayını tek tek onaylar. |
| site/index.html:572 (gömülü veri, Delivery rolü, 2 yerde) | main'e gideni Approver'a bırakır. | PR'ı hazırlar, birleştirmez: imzalı spec'in teslim PR'ını ana oturum birleştirir, main'e giden diğer her şey Approver'a kalır. |

### Değişmedi (neden)

| Dosya:satır | Neden |
|---|---|
| README.md:13, 42 | "Deploy/yayın tek tek" doğru. Satır 42 guard kancasının davranışını anlatır; kanca değişmedi (spec §3 REQ-2, AC-6). |
| README.md:16 "Arası otonom", "iki insan kapısı" | İmza kapısı artık merge'ü de kapsar, ama cümle yanlış olmadı. |
| docs/GEREKSINIM-ANALIZI.md:235 (DEL-08), 302 (SOP-08), 368, 370, 384 | main'e merge ya da Tip 1 bekleme iddiası yok; deploy/yayın/mağaza tek tek onayı geçerli. |
| docs/GEREKSINIM-ANALIZI.md:381 (Q3), 389 (D1 merge) | Geçmişte verilmiş CEO cevaplarının kaydı; tarihsel kayıt yeniden yazılmaz. Güncel kural GEN-02, GEN-04, DEL-05'te. |
| docs/GEREKSINIM-ANALIZI.md:482 (T-N) | Kanca testi sonucu; main'e push reddi test senaryosu, kural cümlesi değil. |
| site/index.html:261 ("o işi park eder") | Genel otonomi anlatımı; Tip 1 bekleme iddiası yok. |
| site/index.html:271, 349, 369 ("tek tek") | Yayın/deploy onayı; doğru. |
| site/index.html:284 ("7 her seferinde onay") | Liste hâlâ yedi eylem. |
| site/index.html:506 | Başlık "Bu yedisi her seferinde sana sorulur"; 508'deki liste artık "diğer birleştirmeler" diyor, doğru. |
| site/index.html:572 (G18 "main'e birleştirme: Approver", "her seferinde onay penceresi") | Guard kancasının davranışı; kanca değişmedi. |
| site/index.html:572 (guard rolü, "main push/merge", "onay penceresi açar") | Aynı neden. |

## Sayfa kontrolü (site/index.html değişti)

Not verified: açık/koyu tema ve 375 px genişlikte yatay kaydırma yok kontrolü bu birim tarafından yapılmadı (tarayıcı aracı yok). Değişen metinler kısa Türkçe cümlelerdir; `qa-engineer` veya ana oturum gözle bakıp bu bölüme sonucu yazmalı. Ekran görüntüsü repoya girmez.

## Kaynak tablosu

| Bölüm | Kaynak | Doğrulandı |
|---|---|---|
| Yeni cümleler | spec 0009 §3 REQ-1, REQ-2, REQ-4; §7.1; §7.2 son madde | Evet (spec metni) |
| Hit listesi | grep çıktısı, T-2 öncesi | Evet |
| Sayfa kontrolü | yok | Hayır, açık |
- site/index.html:572 JSON rolleri site-data.js tarafından üretiliyor; elle düzenleme --write ile geri alındı. site-data.js 0009 Unlocks'ta değil: eski rol metni kaldı, açık iş.

## Sayfa kontrolü (ana oturum, 2026-11-28, uygulama içi tarayıcı)
- 375 px: `scrollWidth` 375, yatay kaydırma yok; zarf bölümü 7 çip, sağ kenar 351 px; yeni açıklama metni tam görünüyor.
- Açık tema ve koyu tema (`data-theme=dark`, gövde `rgb(12,19,29)`, çip `rgb(242,102,79)`): ikisinde de okunur, taşma yok. axe çalıştırılmadı.
- Ruling: `site-data.js` rol metni eski kaldı — 0009 Unlocks'ta yok, üretilen veri elle düzenlenemez — yanlışsa tanıtım sayfasında bir rol satırı eski kalır; sonraki spec'te düzeltilir.

## T-3 QA (qa-engineer, 2026-11-28)

Okunan head: `3e3429328f59` (dal `spec/0009-approval-cadence`). Karar: PASS.

Çalışma ağacı temiz (`git status --short` boş). Bu bölüm dışında dosya değişmedi.

### AC → kanıt

| AC | Komut / gözlem | Sonuç |
|---|---|---|
| AC-1 | `grep -n '^4\. ' CLAUDE.md`: 1 satır, §7.2 metniyle bayt bayt aynı (`diff` boş). `git diff -U0 main...HEAD -- CLAUDE.md`: hunk `-9 +9` (kural 4) ve `-20,3 +20,4` (Uncertainty gövdesi) | PASSED |
| AC-2 | `awk '/^## Uncertainty$/{f=1;next} /^## /{f=0} f && NF' CLAUDE.md` çıktısı §7.2'nin dört satırıyla aynı (`diff` boş) | PASSED |
| AC-3 | `grep -c '^\*\*Every lane:\*\*' .claude/rules/routing.md` = 1, §7.2 ile aynı; `git diff --numstat main...HEAD` = 1 ekleme, 1 silme | PASSED |
| AC-4 | `grep -c '^9\. ' .claude/skills/delivery-management/SKILL.md` = 1, §7.2 ile aynı; numstat 1/1 | PASSED |
| AC-5 | grep'in 24 vuruşunun hepsi yukarıdaki "Değişti" ya da "Değişmedi" tablosunda (README 13, 16, 42; GEREKSINIM 72, 74, 75, 232, 235, 302, 368, 370, 381, 384, 389, 482; site 261, 271, 284, 349, 369, 506, 507, 508, 572). Listelenmemiş vuruş yok. Hâlâ "main'e merge her zaman sorulur" ya da "Tip 1 CEO'yu bekler" diyen listeli cümle yok. Sayfa kontrolü: yukarıdaki "Sayfa kontrolü (ana oturum)" bölümü (375 px, açık/koyu tema), bu birim tarayıcıda yeniden bakmadı | PASSED (sayfa kontrolü ana oturum kaydına dayanır) |
| AC-6 | `./harness/bin/check`: `CHECK GREEN (full)`, çıkış 0; lint bölümünde `FAIL` satırı 0, `ok texts-0004`. `git diff --stat main...HEAD -- harness/ templates/ .claude/agents/ .claude/settings.json .claude/settings.local.json approvals/`: boş. `git diff --name-only main...HEAD`: `.claude/rules/routing.md`, `.claude/skills/delivery-management/SKILL.md`, `CLAUDE.md`, `README.md`, `docs/GEREKSINIM-ANALIZI.md`, `docs/kanit/0009-teslim.md`, `site/index.html`, `specs/**` (active, draft, done; serbest sınıf) | PASSED |

### Mutasyon probları (geçici kopyada, repoya yazılmadı)

| Prob | Sonuç |
|---|---|
| Kural 4'te `every time` yerine `sometimes` | AC-1 karşılaştırması farklı çıktı (öldürüldü) |
| Kopyada kural 1 metni değiştirildi (`COMPANY_LINT_ROOT` ile kopyada `lint.js`) | `FAIL  texts-0004 CLAUDE.md: rule 1 is not the exact text of spec 0004 §7.6`; değişmemiş kopyada FAIL 0 (öldürüldü) |

### Not
`site/index.html:572` rol metni (site-data.js üretimi) eski kaldı; yukarıda Ruling olarak kayıtlı, AC dışı.

## Zincir tablosu (ana oturum, PR 40)
| Birim | Okunan sha12 | Karar |
|---|---|---|
| qa-engineer (T-3) | 3e3429328f59 | PASS |
| internal-auditor (yeniden) | 04f68ceaa034 | CLEAN |
Aradaki değişiklikler yalnız `docs/kanit/0009-teslim.md` (§7.1). İmza PR başında APPROVED; spec, approvals ve anahtarlar değişmedi. Merge REQ-1 kapsamında.
