# Spec 0035 — delta plan (yeniden imza)

Spec: `specs/active/0035-desk-writes-reach-tabtab.md` (Lane 1, Status ve başlık aynı). Tarih: 2026-12-20.

## Neden
- CB-6 `ack_answers`, `update_issue`, `move_issue` için `ERR not_supported` döndürür (istek yok). `harness/test/fixtures/desk/tt-read.test.js` bu üç op'un eski istek şeklini iki kontrolle sınar; dosya `Unlocks:` içinde değil ve PB-3 "düzenlemesiz geçer" diyor. Sonuç: tt-read 66 geçti, 2 FAIL (`docs/kanit/0035-teslim.md`).
- Mühendis `tabtab.test.js` içinde, spec'in adını anmadığı AC-16 kontrollerini (gate kimliğiyle gönderim; gate token yokken kuyruk, flush'ta bekleme, token gelince gate kimliğiyle gönderim) "refused" kontrolüne çevirdi. Kural 7 test zayıflatmayı yasaklar; `connection()` (`tabtab.js:151-159`) davranışı hâlâ duruyor.

## Değişen satırlar (spec)
| Yer | Önce | Sonra |
|---|---|---|
| `Unlocks:` | ...`tabtab-schemas.json`, `.claude/rules/desk.md` | ...`tabtab-schemas.json`, `harness/test/fixtures/desk/tt-read.test.js`, `.claude/rules/desk.md` |
| PB-3 | `tt-read.test.js` düzenlemesiz geçenler listesinde | listeden çıktı; "iki kontrolle (A-6), başka düzenleme yok" |
| Test tablosu CB-6 | `update_issue`, `request_approval`, `request_git_action`, `ack_answers` | `move_issue` eklendi, "get_project yok", tt-read örnekleri A-6'ya bağlı |
| Test tablosu PB-1..4 | diff PB-2/PB-3 dosyalarına dokunmaz | ek: `tt-read.test.js` yalnız A-6'daki iki kontrolde |
| A-6 | 409 ve AC-17 taşınır | ek: envelope alanları `envelopeFloor` çıktısında; gate kimliği alt maddesi; tt-read alt maddesi |

## İki tt-read kontrolü ne koruyor
- Satır ~174 (S-07): jenerik read'in main şekli `{upTo, project, limit}` ve `get_project` yok. Geniş koruma, korunur: `get_context --upTo 5` ile aynı beklenen nesne. `ack_answers` için yeni kontrol: `ERR not_supported`, istek yok. "get_project yok" kontrolü get_issue/list_issues/create_issue kontrollerinde de duruyor.
- Satır ~300-304 (S-02): update_issue/move_issue eski şekli. Yalnız bu iki op'u korurdu; CB-6'ya taşınır. Main şeklini koruyan geniş kontrol `create_issue` ilk denemesi (satır ~220, PB-1) olarak kalır.

## Gate kimliği kontrolleri
Yol var: elle yapılmış kuyruk girdisi `COMMON.queueAdd(cache, {op:'comment', args, idem, role:'hook:qa-engineer', tokenRole:'agency-gate', at})`. `roleAllowed` hook rolü için `comment` kabul eder (`desk-floor.js:36-45`), `flush` `e.tokenRole`'u adapter'a geçirir (`tt.js:83`), `connection()` token'ı ona göre seçer, yoksa kuyruğa alır (`tabtab.js:151-159`). Kontroller: token yok, flush girdiyi tutar; token gelir, flush gönderir, fake rolü `agency-gate` kaydeder. Kapsam kaybı: gate op'u üzerinden hook'tan gate token'a uçtan uca yol artık yok (iki gate op'u `not_supported`); parçalar ayrı kapsanıyor (`chooseIdentity` kontrolleri duruyor).

## AC-17
A-6 kontrolün CB-6 reddine taşınmasını önceden söylüyordu; envelope alanlarının `envelopeFloor` çıktısında doğrudan sınanması A-6'ya bir cümleyle açıkça yazıldı.

## Kapsam etkisi
Yeni kriter yok (14 kriter), Lane 1, kod davranışı aynı. Yalnız bir test dosyası `Unlocks:` ile açılır.

## Risk
Düşük. Test dosyası değişikliği; A-1'in durdurma kuralı (izinli anahtar dışı, host/token rolü, `@<file>`) tetiklenmedi. Dosya `harness/test/**` korumalı kümede: PR zaten CEO'ya gider.

## İmza gereği
Evet. `Unlocks:` büyüdü (CLAUDE.md kural 1 ve Folds): yeniden imza gerekir. İmza düşer; CEO kendi terminalinde yeniden imzalar, sonra mühendis iki test dosyasını düzeltir.
