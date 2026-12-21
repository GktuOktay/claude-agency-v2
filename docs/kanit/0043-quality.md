# Kalite ofisi raporu: spec 0043 (imzalı deploy onayı)

- Spec: 0043 (Lane 3, delta 1 sonrası yeniden imzalı, sha12 6cb864ec7866)
- Kapı: quality-office
- Tur: 1 (zincirin son halkası)
- Head: 26b919a (worktree `<scratchpad>/w43`, dal `spec/0043-deploy-approval`)
- Tarih: 2026-12-21
- Karar: OPEN ITEMS (5). Uyum kontrol listesi: COMPLIANCE READY (NOT MET 0, LAWYER REQUIRED 0). Açık kalemler izlenebilirlik ve teslim sürecindedir, hukukta değil.

Okunan girdiler: `specs/active/0043-deploy-approval.md` (bir kez), `docs/kanit/0043-qa.md` (tur 1-3 ve dev birleştirmesi sonrası yeniden kontrol), `docs/kanit/0043-appsec.md` (tur 1-3 ve son yeniden kontrol), `docs/kanit/0043-audit.md` (tur 1-2), `docs/kanit/0043-folds.md` (bağlayıcı), `docs/kanit/0043-delta-1.md`.

## 1. Bu ofisin çalıştırdığı komutlar (salt okunur, `<scratchpad>/w43` kökünden)
| Komut | Sonuç |
|---|---|
| `git -c core.quotePath=true diff --raw --no-renames origin/dev...HEAD` | 20 girdi; hepsi mod 100644, durum A veya M; hepsi `Unlocks:` ya da iş paketi dosyası ya da spec. Tırnaklı yol yok, 120000/160000 yok, `.github/workflows/` ya da `approvals/` altında değişiklik yok. Bağımlılık manifesti (`package.json`, `*.csproj`, lock dosyası) yok. |
| `git status --short` | boş (bu dosya yazılmadan önce) |
| `git check-ignore -v approvals/deploy__app__1.0__test.sig.json` | `.gitignore:5:*.sig.json`: deploy kayıtları ve kullanım işaretleri git dışında kalır (§10) |
| `git grep -c -E "BEGIN [A-Z ]*PRIVATE KEY" HEAD` | eşleşme yok (izlenen ağaçta özel anahtar başlığı yok) |
| `git ls-tree --name-only HEAD harness/keys/` | yalnız `.gitkeep` ve `ceo.pub.pem`; `deploy.pub.pem` yok (anahtar kurulumu CEO'da bekliyor) |
| `git diff --stat 0d78acc 26b919a` | yalnız `docs/kanit/0043-appsec.md`, `0043-audit.md`, `0043-qa.md`; son kapı kod head'inden (0d78acc) sonra kod değişmedi |
| `git diff --name-only origin/main...HEAD -- harness/test` | 9 yol; `fixtures/agency/helper.js`, `fixtures/desk/detector.test.js`, `fixtures/loop/*`, `loop.sh`, `lint-rules.sh` 0043'ün değil, henüz `main`'de olmayan 0037/0038 teslimlerinin yolları (denetim A-8'i doğrular) |
| `grep -n` `harness/README.md` (anahtar kurulumu satırları) | :291-:301 üç komut, `verify-deploy` tam komutu (bu depo ve diğer projeler), kurulum adımları 1-3, özel anahtar yolu; :308 G-3/G-4 sınırı ve CEO denetimi |

Testleri ben koşmadım. Aşağıdaki test kanıtı QA, AppSec ve denetime aittir; kendi ürettiğim kanıt gibi sunulmaz.

## 2. İzlenebilirlik: REQ → AC → test → kanıt
QA'nın kriter-kanıt tablosu (`docs/kanit/0043-qa.md`, "Criterion to evidence" ve tur 2 tablosu) tekrarlanmaz; burada gereksinim tarafı ve kırık halkalar var.

| Gereksinim | Kabul kriteri | Test | Kanıt (kimin, hangi head) | Durum |
|---|---|---|---|---|
| REQ-1 bağlama (uygulama, sürüm, commit, hedef, paket yolu, hash, 24 saat) | AC-1, AC-2, AC-9 (doğru girdi kayıt yazar) | `harness/test/deploy-approval.test.js` | QA yeniden kontrol 0d78acc: `DEPLOY APPROVAL TESTS GREEN: 157 passed, 0 failed` | MET |
| REQ-2 terminal yok, şifresiz anahtar, paket değişmiş, sürüm doğrulanmamış → imza yok | AC-8 (çıkış 3), AC-9 (7, 6, 4, 5), AC-10 | aynı suite | QA tur 2 bozarak doğrulama: S-05 şifresiz anahtar kontrolü kapatılınca testler düştü | MET |
| REQ-3 bağlı değer farklı, pencere geçmiş, kullanılmış → `DEPLOY NOT APPROVED` + tek neden | AC-2, AC-3, AC-5, AC-6 | aynı suite | QA tur 2: AC-5 tek kullanım kontrolü kapatılınca 13 test düştü | MET |
| REQ-4 `verify-deploy` yazmaz | AC-4 | aynı suite (ağaç hash'i önce/sonra) | QA tur 1 ve 0d78acc | MET |
| REQ-5 bir kez ve yalnız terminalden | AC-5, AC-8 | aynı suite | QA 0d78acc; AppSec S-03 (yerine geçen kayda işaret) testleriyle kapandı | MET |
| REQ-6 spec, desk olayı ve deploy imzaları birbirinin yerine geçmez | AC-7 (altı yön) | aynı suite | QA 0d78acc; AppSec tur 1 önek ayrımı incelemesi | MET |
| REQ-7 ortam değişkeni/seçenek anahtar, saat, terminal kontrolü, parolayı değiştirmez | AC-8, AC-11 (bilinmeyen seçenek çıkış 2) | aynı suite | QA 0d78acc; AppSec tur 1 "`dp*` kodu ortam değişkeni okumaz" (kod okuma); denetim tur 1 `dpSign` parola okuyucu kontrolü | MET (bkz. kırık B-2) |
| REQ-8 tırnaklı `sign*`/`keygen` ve `.js`'siz `approval` yolu guard'da yakalanır | AC-12 | `harness/test/guard.sh` | Denetim tur 2 (27841a1): `GUARD TESTS GREEN: 3564 passed, 0 failed`; QA tur 2 S-01 bozarak doğrulama | MET, kalıntı S-01 (fold) |
| REQ-9 paket tek hedef ve tam commit; rollback kendi paketi ve imzası | AC-11 (satır biçimi), AC-13 (`devops-sre/SKILL.md` metni) | suite + `grep -F`/numstat | QA tur 1 AC-13; yeniden kontrol `routing.md` numstat `1 1` | MET |
| (süreç) kapsam, silinen satır, tam check | AC-14 | `git diff`, `sh harness/bin/check` | QA yeniden kontrol 0d78acc `CHECK GREEN (full)`; silinen satır ve yol kuralı `origin/dev`'e karşı temiz | UNPROVEN (literal metin `main...HEAD`; A-8) |

### Kırık halka kontrolü
- Yetim test: yok. Tur 2'de eklenen S-03, S-05, S-07 testleri (AC-9 altında) ve S-01 guard durumları sırasıyla REQ-5/REQ-3, REQ-2, REQ-1 (önizleme), REQ-8'e bağlı.
- B-1 Eski kanıt: kod kanıtının head'i 0d78acc; PR head 26b919a. Aradaki fark yalnız üç rapor dosyası (yukarıdaki `git diff --stat`). Kod ya da test değişmedi; ama `CLAUDE.md` rule 4 birleştirilen head'in zincirin raporladığı head olmasını ister. Kanıtı geçersiz kılmaz; son PR head'inde tek bir kapanış ölçümü gerekir (denetim tur 2 kaynak notu).
- B-2 REQ-7'nin "saat" ve "anahtar yolu" kısmı için ayrı bir test yok; AC-8 yalnız `COMPANY_TEST_MODE`, `COMPANY_TEST_PASSPHRASE`, `COMPANY_PUBKEY`'i dener. Saat ve anahtar yolunun değişmezliği AppSec kod okumasına dayanır. Spec AC-8'i böyle yazdığı için kriter karşılanmıştır; INFO.
- B-3 REQ-2 "paket değişmiş" ifadesi AC-9'daki `--expect` uyuşmazlığıyla (çıkış 5) kanıtlanır. AC-10'da istem sırasında değiştirilen paket için ilk baytların kaydı yazılır ve `verify-deploy` `package changed` der; imza CEO'nun okuduğu baytları kapsar. Çelişki yok; INFO.
- AC-14: `main...HEAD` olarak yazılmış. QA ve AppSec `origin/dev`'e karşı ölçtü; bunu kaydeden bir ruling yok. `origin/main...HEAD` `harness/test/` altında 0037'den silinmiş satırlar ve 0036-0039'dan yaklaşık 60 kapsam dışı yol gösteriyor (denetim A-8, burada yeniden üretildi). Açık.

## 3. Fold izleme (bağlayıcı, `docs/kanit/0043-folds.md`)
| Fold | Kapı raporu ve bulgu | Durum |
|---|---|---|
| S-01 LOW | `0043-appsec.md` tur 2 bölümü, S-01: guard yalnız `\xNN` çözer; sekizli, `\u`, süslü parantez, parametre varsayılanı, node bayrakları geçer; README:310 fazla iddia eder | kabul edilmiş kalıntı; takip spec'i. Rule 4 için açık sayılır (`harness/` değişiyor) |
| S-04 LOW | `0043-appsec.md` tur 2 bölümü, S-04: sarkan sembolik bağ, `dpDeployPub` bağı izler; CEO `test ! -L harness/keys/deploy.pub.pem` ve mod 100644 kontrolünü yapar | kabul edilmiş kalıntı; README adımı 2 bu kontrolü içermiyor (denetim A-6): CEO bildiriminde verilmeli |
| S-R3-01 INFO | `0043-appsec.md` tur 3 bölümü: README kontrolü geçse de düşse de bir şey basmaz; CEO `... grep -q ENCRYPTED && echo OK` koşar, `OK` arar | kabul edilmiş kalıntı; CEO bildiriminde verilmeli |

Üç fold da yalnız ekler, bir kapı raporuna ve bölüme atıf yapar, kapsamı değiştirmez. 2 LOW + 1 INFO, 3 LOW sınırının içinde.

## 4. Uyum kontrol listesi
| Kalem | Durum | Kanıt / kaynak |
|---|---|---|
| Kişisel veri | NOT APPLICABLE (kişisel veri işlenmiyor) | Kayıt alanları §7.2: format, app, version, target, commit, package, packageSha256, signedAt, expiresAt, nonce, signature. Kişiye ait alan yok; "Prepared by" bir birim adı (`devops-sre`). Spec §11 "None". Kayıtlar yerel ve git dışında (`*.sig.json`). |
| Bağımlılık lisansları | NOT APPLICABLE (bağımlılık eklenmedi) | §6 "No new dependency"; `origin/dev...HEAD` farkında manifest ya da lock dosyası yok; AppSec tur 1 "Node built-ins only". `npm ls`/`dotnet list package` çalıştırılmadı: değişen paket yok. |
| Sırlar: anahtar materyali depoda değil | MET | İzlenen ağaçta özel anahtar başlığı eşleşmesi yok; `harness/keys/` yalnız genel anahtar ve `.gitkeep`; test anahtarları çalışma zamanında `mkdtemp`'te üretilip silinir (AppSec tur 1); QA tur 3 `ok    no token or private key patterns`, `CHECK GREEN (full)`; deploy kayıtları git dışında. |
| Sırlar: README anahtar kurulumu | MET, iki ek CEO adımı bildirimde | `harness/README.md:296-301`: `env -u` önekli `keygen`, `test ! -e` korumaları, `Passphrase:` istemi ve `ENCRYPTED` başlık kontrolü, yayınlanan genel anahtarın kopyası, özel anahtar yolu, kayıp/sızıntıda yenileme. Eksik kalan ve fold ile CEO'ya düşen: `test ! -L harness/keys/deploy.pub.pem` ve mod 100644 kontrolü (S-04), `&& echo OK` (S-R3-01). |
| Sırlar: parola | MET (kalıntı bilinçli) | README:309 parolanın tek koruma olduğunu söyler; en az 5 rastgele kelime kuralı (AppSec S-06 kapandı). |
| Mağaza kuralları | NOT APPLICABLE (mobil iş yok) | Uygulama mağazası teslimi yok. |
| Erişilebilirlik | NOT APPLICABLE (ekran yok) | §4 "No screen"; `site/index.html`'de yalnız üreticinin yazdığı `map-data` satırı değişti (delta 1). |
| Güvenlik referansı | MET, kalıntılarla | AppSec son yeniden kontrol 0d78acc PASS (CRITICAL 0, HIGH 0, MEDIUM 0); açık: S-01 LOW, S-04 LOW, S-R3-01 INFO (fold). `harness/` değiştiği için rule 4 Exception 1 uygulanamaz; ana PR CEO'ya gider. |
| Hukuk | NOT APPLICABLE | Spec §11 "None"; kişisel veri, lisans yükümlülüğü ya da mağaza kuralı yok. Avukat gerektiren bir kalem bulunmadı. |

Deploy yapıldığına dair kanıt yok (denetim tur 1: `approvals/` içinde `deploy__*` kaydı ya da kullanım işareti yok; `harness/keys/` içinde `deploy.pub.pem` yok).

## 5. Bulgular (son tablo)
| # | Önem | Kaynak | Bulgu | Durum / öneri |
|---|---|---|---|---|
| A-8 | MEDIUM | denetim tur 2; burada yeniden üretildi | AC-14 `main...HEAD` için yazılmış; ölçüm `origin/dev`'e karşı yapıldı. `main`'e karşı `harness/test/` altında 0037'den silinmiş satırlar ve 0036-0039 yolları görünüyor. | AÇIK. 0036-0039 `main`'e ulaştıktan sonra ana oturum AC-14'ü harfiyen yeniden ölçer (`git diff --numstat main...HEAD`, `git -c core.quotePath=true diff --raw --no-renames main...HEAD`, PR head'inde `sh harness/bin/check` → `CHECK GREEN (full)`). "dev'e karşı ölç" ruling'i imzalı kriteri gevşetir; önerilmez. |
| Q-1 | LOW | bu rapor; spec iş paketi F2-T1 | Bu rapor brief gereği `docs/kalite/0043-quality.md` yolunda. Spec F2-T1 paket dosyası `docs/kanit/0043-quality.md`. `docs/kalite/...` yolu commit edilirse AC-14 yol kuralını bozar (A-1 ile aynı sınıf) ve PR CEO'ya gider. | Commit edilmedi. Öneri: ana oturum içeriği `docs/kanit/0043-quality.md` olarak commit eder ya da `docs/kalite/` dosyasını PR dışında bırakır. Ardından QA/AppSec raporlarının PR head'ini adlandırması için kapanış ölçümü (B-1). |
| A-4 | LOW | denetim tur 1-2 | 2026-12-21 CEO kararları (F-5 için tur 3; A-1..A-3 belge/birleştirme paketi) okunabilir bir kayıtta değil. | Bu raporun DESK satırı `create_delivery` ile kaydeder. Gönderim sonucu `tt digest`'te görülür; reddedilirse `ops-steward`. |
| S-01, S-04, S-R3-01 | LOW, LOW, INFO | AppSec tur 2-3; folds | Kabul edilmiş kalıntılar; `harness/` altında oldukları için rule 4'te açık sayılır. | CEO birleştirmede görür; takip spec'i (allowlist, `dpDeployPub` için sembolik bağ okumayan yol, README:310 ve kurulum satırı düzeltmesi). |
| A-5, A-6 | LOW, INFO | denetim tur 1 | README:310 kapatılanı abartır; S-04 ve S-R3-01 CEO adımları README'de değil. | CEO birleştirme ve kurulum bildirimine girer. |
| A-7, A-10 | INFO | denetim tur 2 | Ana checkout'ta delta öncesi bayat spec kopyası; QA raporunda bayat "F-2 unchanged" satırı. | Ana oturum bayat kopyayı yeniler ya da kaldırır; bitmiş rapor düzenlenmez, bildirimde not edilir. |
| B-2, B-3 | INFO | bu rapor | REQ-7 saat/anahtar yolu kod okumasıyla kanıtlı; REQ-2 "paket değişmiş" AC-9 çıkış 5 ile kanıtlı. | İşlem yok; takip spec'inde REQ-7 için açık test önerilir. |

Kapanmış (bilgi için): QA F-1 HIGH (delta 1), F-2 MEDIUM (= A-2, 9cdfc7a ile kapandı), F-3, F-4, F-5; AppSec S-02, S-03, S-05, S-06, S-07; denetim A-1, A-2, A-3.

## 6. Karar
OPEN ITEMS (5): A-8, Q-1, A-4, CEO bildirim kalemleri (A-5, A-6, S-04 ve S-R3-01 adımları), PR head kapanış ölçümü (B-1).

- Uyum tarafı hazır: NOT MET 0, LAWYER REQUIRED 0. Kişisel veri, lisans ve mağaza kalemleri bu iş için uygulanmaz; anahtar materyali depoda değil.
- A-8 açık kalır. Ana oturum 0036-0039 `main`'e ulaştıktan sonra AC-14'ü harfiyen `main...HEAD`'e karşı yeniden ölçer: `harness/approval.js`, `harness/guard.js` ve `harness/test/` altında 0 silinen satır, yalnız `Unlocks:`/paket dosyaları/spec/imza yolları, PR head'inde `CHECK GREEN (full)`. O zamana kadar AC-14 UNPROVEN'dır.
- Kalıntılar `harness/` altında açık sayıldığı için ana PR, rule 4 gereği her durumda CEO'ya gider.
- Deploy çalıştırılmadı. Anahtar kurulumu (§10 adım 1-3) CEO'da bekliyor; kurulana kadar araç `no deploy key` der.
- Bu ofis teslimi durdurmaz; açık kalemleri CEO'ya bildirir. Hukuki görüş verilmemiştir.
