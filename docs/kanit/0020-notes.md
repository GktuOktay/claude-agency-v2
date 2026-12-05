# 0020 tool-watch: gerekçe ve notlar (bağlayıcı değil)

Bağlayıcı metin `specs/draft/0020-tool-update-watch.md` içindedir; bu sayfa yalnızca gerekçeyi taşır.

## Bulgular (BA, yalnız dosya taraması; ağ ve kabuk yok)
- Pinler: `harness/docker/Dockerfile:6,7,27,28` (claude-code 2.1.316, graphify 0.9.54, playwright 1.64.1, axe 4.14.0); `showcase/agency-tower/package.json:20-27` (three, @types/three 0.187.0, jsdom 31.0.1, vitest 5.1.0; `docs/architecture/STACK.md:25,26`). Taban imaj `dotnet/sdk:10.0` yüzen etiket, pin değil: tohuma alınmadı.
- Penpot 2.17.2 pini CEO'nun verdiği değerdir; yeri bu repoda değil (eski masa), bu yüzden `where` yok.
- `.gitignore:2` zaten `.company/` satırını içerir; durum dosyası için ek ayar gerekmez.
- Ana oturum kararları (2026-12-02): BookStack emekli, sorular 0016 masa kanalından (`ask_question`, birimin raporunun sonundaki `DESK` bloğu); tek SessionStart giriş noktası 0016'nın `harness/session-start.js` dosyası; bu yüzden `.claude/settings.json` değişmez.

## Tetikleyici seçenekleri
| Seçenek | Eyleme geçebilen oturuma ulaşır mı | Kurulum | Karar |
|---|---|---|---|
| **A. `session-start.js` çağrısı, 7 günlük kapı** (seçilen) | evet: çıktısı oturum bağlamıdır | yok (0016'nın giriş noktası; imza yeter) | tespitten brief verebilen tek tarafa en ucuz yol |
| B. launchd haftalık iş | hayır: yalnız dosya yazar; okumak için yine bir kanca gerekir | CEO plist kurar, repo ve imza dışında | reddedildi: ikinci mekanizma gerekir, yalnız macOS, gözden geçirilmiş repo dışında |
| C. Ajanla yoklama (cron/poll) | n/a | n/a | reddedildi: token harcar, CEO istemedi |

## Akış: oturum başlangıcından CEO sorusuna ne olur?
```mermaid
flowchart LR
  S[session-start.js] --> D{son başarılı çalışma 7 günden eski?}
  D -- evet --> B[ayrık sorgu durumu yazar]
  D -- hayır --> P[duyurulmamış bulguları yaz]
  B --> P
  P --> M[ana oturum satırı görür]
  M --> C[scout haiku: o sürümün changelog özeti]
  C --> Q[öneriyle ask_question, DESK bloğu]
  Q --> U[CEO ayrı bir yükseltme spec'ini imzalar]
```
Açıklama: kanca hızlı ve bulgu yoksa sessiz; yalnız bir bulgu model uyandırır; yükseltme ayrı ve imzalı bir spec'tir. Metin karşılığı: giriş noktası, (vadesi geldiyse arka planda sorgu), duyurulmamış bulguları yaz, ana oturum scout'u haiku ile çağırır, öneriyle soru (güvenlik düzeltmesi varsa önce appsec), CEO kararı, ayrı hızlı spec pini değiştirir.

## Tehdit modeli gerekçesi
Registry yanıtı dışarıdan gelen, zehirlenebilir metindir ve oturum açılışında modelin bağlamına girer. Bu yüzden yalnız manifestten doğrulanmış adlar ve sürüm biçimli dizeler yazdırılır, hata nedenleri kapalı bir kümeden gelir ve `session-start.js` ikinci bir regex süzgeci uygular. `harness/bin/tool-watch` her oturum başında çalışır; eski A-11 (ayrı izleme spec'i) kapatıldı: CB-12 ile `harness/policy.js` listesine bu spec içinde eklenir.

## Tur 1 kapanış tablosu: bulgu -> değişen bölüm
| Bulgu | Değişen bölüm / AC |
|---|---|
| C-1 | CB-4 (`--quiet`, manuel çalışma, `tool-watch: busy`), Tanımlar (B satırı), CB-9 (B düşer), CB-3/4 test satırı |
| C-2 | CB-5 (`tools[name]` = `{latest?, reason?}`, hepsi başarısız örnek durum), CB-7 (uyarı bir kez), CB-5 ve CB-6/7 test satırları |
| C-3 | CB-6 (adım 3: `lastAttempt` kilit altında, spawn öncesi; adım 1: ana taraf manifest doğrulama, `warn manifest: malformed`), CB-5 (yazılamayan durum: exit 0), CB-1 (`manifest` ayrılmış ad), A-4 |
| C-4 | CB-6 (`--lines 0` yalnız spawn; sıra: duyur, sonra spawn), CB-9 (n<2 ise `--lines 0`) |
| C-5 | CB-7 (`+k more` kalan öğe varsa; n=3 başlık+öğe+G3, n=2 öğe+G3), CB-4 (aynı kaynak/sürüm tek satır), Tanımlar (G1 virgüllü ad) |
| C-6 | CB-7 (yalnız dilbilgisine uyan basılan satırlar kaydedilir, yazma flush sonrası), Tanımlar (paylaşılan regex, metin eşitliği testi) |
| C-7 | CB-5 (yalnız bilinmeyen ad düşer; yapısal ihlalde tüm dosya atılır) |
| C-8 | CB-10 (ARG/JSON/`name@pin` aynı satır, `^`/`~` ret, ad sınırı), CB-1 (yeni `var` alanı), tohum tablosu, CB-10 test satırı. Not: Dockerfile pinleri `ARG VAR=pin` olduğundan (satır 6,7,27,28) adı aynı satırda taşımaz; bu yüzden `var` eklendi |
| C-9 | Unlocks (`harness/policy.js`), CB-12 (ENFORCEMENT/ANYWHERE girişi), T-3, Kapsam dışı (A-11 satırı kaldırıldı), Özet |
| C-11 | CB-10 (`github-release` tohumsuz, A-4), CB-2 (403/429 = `http <kod>`), Live smoke (geçici manifestle bir github-release satırı) |
| C-12 | A-4 (worktree başına durum, kapsayıcıda ağ hatası kabul) |
| C-13 | A-5, Test tablosu "Preconditions (before T-4)" satırı, T-4 (eski CB-13 kalktı) |
| S-01 | CB-9 (kalın metin, `__dirname` yolları, `mainWorktree(top)` koşulu), CB-9 test satırı (canary) |
| S-02 | CB-9 son cümle: SHA-256 sabiti gereksiz (moot), çünkü CB-12 betiği zorlama listesine alır |
| S-03 | CB-11 madde (2) `git status --porcelain` + Bilinen boşluklar satırı, CB-10 to CB-12 test satırı |
| S-04 | CB-11 madde (3): 7 gün, appsec Stop B bağımlılık kontrolleri, "upgrade now" yalnız appsec CVE kararıyla |
| S-05 | CB-9 (`spawnSync(process.execPath, [abs betik, --session, --lines, n], {shell:false, timeout:1000...})`, env CB-6'daki gibi, `NODE_OPTIONS` yok) |
| S-06 | CB-5 (temp dosya `wx`, 0600, rastgele sonek; eski kilit benzersiz adla yeniden adlandırılıp `wx` yeniden denenir), CB-8 (`crypto`, `os` eklendi) |
| S-07 | Tanımlar (Test seam: `TOOL_WATCH_MANIFEST`/`_STATE_DIR` yalnız `realpath(os.tmpdir())` altında), CB-2 test satırı |
| C-10 | verilmedi |
| N-1 | CB-6 (çocuk env: test modunda `TMPDIR`), CB-8 (env listesi `TMPDIR`), CB-6/CB-7 test satırı |
| N-2 | CB-10 (pin düz metin, regex-escape), CB-10 to CB-12 test satırı (`ARG X=0x9y54`, pin 0.9.54: ret) |
| N-3 | CB-1 (`where`: `..` yok, mutlak değil, `lstat` symlink değil), CB-1 test satırı |

Yapı değişiklikleri: kriter sayısı 13 CB + 4 PB = 17 idi, şimdi 12 CB + 2 PB = 14. CB-12 (zaman) ve CB-13 (önkoşul) test tablosu satırlarına taşındı (yeni CB-12 = zorlama sınıfı); PB-2..4 PB-2'de birleşti (şablon "en az 2 PB" ister, bu yüzden tek PB yerine PB-1 + PB-2).
