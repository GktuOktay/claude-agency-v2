# 0020 teslim kanıtı (canlı smoke)

Tarih: 2026-12-05, dal `spec/0020-tool-update-watch`, head 119eb2b.

## Preconditions

0015 teslim merge: `0074311 harness: spec 0015 graph refresh (#45)`. 0016 teslim merge: `2298fa4 spec 0016: desk bridge (#46)`.

```
$ git merge-base --is-ancestor 0074311 origin/main; echo $?   # 0015
0
$ git merge-base --is-ancestor 2298fa4 origin/main; echo $?   # 0016
0
```

`.claude/settings.json` satır 109-117: `SessionStart` kancası `node "$CLAUDE_PROJECT_DIR/harness/session-start.js"` çalıştırıyor. Dosya var (0016 AC-31 koşulu sağlandı).
Not: merge gövdesinde `Delivers: 0015/0016` satırı yok (`git log --grep 'Delivers:'` boş); teslim merge'ler konudan bulundu.

## Live smoke

### 1. Gerçek manuel çalışma (harness/tools.json)

```
$ harness/bin/tool-watch
graphifyy 0.9.54→0.9.126 (patch)
@anthropic-ai/claude-code 2.1.316→2.1.337 (patch)
playwright-core 1.64.1→1.65.2 (minor)
@axe-core/playwright 4.14.0→4.14.1 (patch)
vitest 5.1.0→5.1.2 (patch)
penpotapp/frontend,penpotapp/backend,penpotapp/exporter,penpotapp/mcp 2.17.2→2.19.5 (minor)
```

Her satır G1 gramerine uyuyor; warn satırı yok (tüm araçlar çözüldü). Durum dosyası tasarım gereği `.company/tool-watch.json`; izlenen dosya değişmedi (`git status` yalnız önceden var olan değişiklikler).

### 2. Geçici manifest, tek `github-release` satırı

Test seam'i kullanıldı (`COMPANY_TEST_MODE=1`, manifest ve state dizini tmp altında; gerçek ağ).

```
$ cat <scratchpad>/tw-manifest.json
{"tools": [{"name": "cli/cli", "pinned": "1.0.0", "source": "github-release", "id": "cli/cli", "where": "none"}]}
$ TMPDIR=<scratchpad> COMPANY_TEST_MODE=1 TOOL_WATCH_MANIFEST=<scratchpad>/tw-manifest.json \
  TOOL_WATCH_STATE_DIR=<scratchpad>/tw-state harness/bin/tool-watch; echo exit=$?
cli/cli 1.0.0→2.106.1 (major)
exit=0
```

`<scratchpad>` = `/private/tmp/claude-501/s/508906949750/scratchpad`. github-release kaynağı gerçek ağda çözüldü.

### 3. Gerçek oturum başlangıcı

ÇALIŞTIRILMADI. Ajanın Bash kancası (`harness/guard.js`) şu iletiyle reddetti: "masaüstü kanca dosyaları (desk-hook, desk-floor, session-start) bir Bash komutuyla çalıştırılamaz, yüklenemez veya adlandırılamaz." Guard'ı aşmaya çalışılmadı.
Açık: CEO kendi terminalinde `echo '{}' | node harness/session-start.js` çalıştırıp çıktıyı (başlık + bulgu satırı) buraya yapıştırmalı, ya da yeni bir Claude oturumu açıp başlangıç çıktısını göstermeli (A-3).

## Spec ile şekil uyuşmazlığı

- Manuel çalışma ve geçici manifest: uyuşmazlık yok (G1 gramerine uygun, kapalı küme dışı çıktı yok).
- Spec "stdin boş obje ile hook gibi çalıştır" adımı ajan ortamında guard nedeniyle yapılamadı; bu bir şekil uyuşmazlığı değil, ortam kısıtı.
- Manifestteki `where` alanı için geçici satırda `"none"` kullanıldı; tool-watch kabul etti.

## Live smoke 3 — gerçek oturum başlangıcı (CEO terminali, 2026-12-05)
Komut: `echo '{}' | node harness/session-start.js` (head 119eb2b)
Çıktı:
```
agency: no project config -> onboarding (harness/agency/onboarding.yml) defaults: en tabtab dotnet, react web
```
Değerlendirme: bu repoda geçerli desk yapılandırması (`.agency/project.yml`) yok. Spec §Trigger: `tool-watch --session` "only when the desk config is valid" çalışır; bu yüzden başlık ve bulgu satırı basılmadı. Bu beklenen davranıştır (kapı doğru). Başlık + satır gösterimi bu repoda canlı gösterilemez; CI'daki CB-9 satırları (pass-through, n sınırı, worktree) bunu stub ile kanıtlar. Shape uyumsuzluğu yok.
