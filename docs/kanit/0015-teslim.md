# Spec 0015 teslim kanıtı (graph-refresh)

Spec sha12 `db70c3cd36ee`. Taban: main `ed7e660`. Dal: `feat/0015-graph-refresh`. Kancalar bu repoda kurulmadı (`ls .git/hooks`: yalnız `*.sample`).

## A-5 kanıtı (kodlamadan önce, graphify 0.9.54, geçici kopya, sandbox, ağ yasak, API anahtarları yok, curl/claude/wget kanaryaları)
- `update --no-cluster harness`: 427 düğüm, 717 kenar; çıktı `graph.json`, `manifest.json`, `cache/`, `.graphify_root`; ~1 s. `update` (kümeli): 427 düğüm, 40 topluluk; `GRAPH_REPORT.md`, `graph.html` da üretilir.
- İki çalıştırmada da kanarya ateşlenmedi, ağ denemesi yok, `claude` süreci yok. Sürüm çıktısı `graphify 0.9.54` (son sözcük sürüm).
- `graphify query "approval"` `--no-cluster` çıktısında çalışır (437 düğüm, BFS sonucu döner). Sonuç: spec boşluğu yok, `--no-cluster` korundu (kümeli çalıştırma kanıtı yalnız bilgi).
- Bulgu: `update` `.md` dosyalarını okur (başlıklar düğüm olur: `SENTINEL_MD_XYZ doc`). CB-5 gerçek testi bunun çıkmamasını ister.

## Kararlar (Ruling, Type 2)
- Ruling: hazırlanan kopyaya yalnız kod uzantılı dosyalar girer (allowlist: js, sh, py, ts, cs, go, java ...), `.md` ve diğer belgeler girmez; parmak izi ve sayılar da böyle — A-5 bulgusu gereği — geri alma maliyeti: bir regex.
- Ruling: yardımcı iş (NUL listesi, SHA-256, süre aşımı, kopya) `perl` ile yapılır; macOS ve CI'da hazır, ek bağımlılık yok.
- Ruling: sandbox profili `(allow default)(deny network*)` tek sabit; `GRAPH_REFRESH_FAIL_HOOK` yalnız `COMPANY_TEST_MODE=1` ile geri alma testi içindir.
- Not (spec ile test arasında): yol karakter kümesi `_` içermediği için testler `/tmp` altında çalışır; `$TMPDIR` altında `_` olan kurulum yolları zaten CB-10 gereği reddedilir.

## Çıktılar
- `harness/bin/graph-refresh.sh`, `harness/graph-paths.txt` (`harness`), `harness/test/graph-refresh.sh`, `harness/bin/check` (adım eklendi), `harness/README.md`, `.claude/skills/graph-usage/SKILL.md` (üç düzenleme).
- Sonuç: `sh harness/test/graph-refresh.sh` ve `GRAPH_REFRESH_REAL=1` ile gerçek bölüm: `GRAPH REFRESH TESTS GREEN: 149 passed, 0 failed`.
- Gerçek ölçüm: tam güncelleme 1 s (tavan 120 s), değişiklik yok 0 s; `harness/graphify-out/graph.json` git-ignored; `git status`, `.git/hooks` listesi ve `~/.claude` önce/sonra aynı.

## CHECK: KIRMIZI, spec boşluğu
- `./harness/bin/check` tek nedenle kırmızı: `site/index.html: node-map data is stale` (AC-6 lint alt testleri bunun ardıl etkisi). Taban `ed7e660` temiz; `SKILL.md` CB-14 düzenlemesi harita verisini bayatlatıyor (ayrı doğrulandı).
- Çözüm `node harness/bin/site-data.js --write` ile `site/index.html` içindeki `map-data` satırını yeniden yazmak; `site/index.html` Unlocks'ta yok (PB-2 yalnız Unlocks yollarına izin verir). Delta plan + yeniden imza gerekir; kodlama durdu.
- Tüm yeni testler yeşil: 149 geçti, 0 kaldı (gerçek bölüm dahil).

## CEO'ya kalan (Beklenen)
1. Kendi terminalinde: `sh harness/bin/graph-refresh.sh --install-hooks` (`INSTALL` yaz). 2. `sh harness/bin/graph-refresh.sh --status`. Betik ya da `graph-paths.txt` değişirse komutu yeniden çalıştır.
Delta 1: site/index.html Unlocks'a eklendi, site-data.js --write ile üretildi; check yeşil.
Delta 2: QA ek testleri (appsec M2, M5): "CB-1 hook mode ignores graphify first in PATH (fake counter 0)" ve "CB-5 dir symlink" (symlinkli dizin stage ve graph disinda); betik degismedi.
- CI fix (Linux): hook-mode tests (CB-8, CB-10) need sandbox-exec, which hook mode requires and Linux lacks; on Linux they print SKIP (linux) and assert instead that hooks refuse unconfined (graphify never called, git commit/merge still succeed).
