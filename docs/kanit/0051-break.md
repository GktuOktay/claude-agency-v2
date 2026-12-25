# 0051 — kırma denemeleri (F1-T1)

`<base>` = `cb61444450d32649cd4f016a0ddaf3a7fc737275`

Denemeler oturum scratchpad'indeki `brk0051` scratch clone'unda, F1-T1 commit'i üzerinde yapıldı. Clone commit edilmez.

## AC-3

| Deneme | Sonuç |
|---|---|
| (a) `vue: 'vue-engineer'` yerine `vue: 'angular-engineer'` | Yapılmadı. QA'ya kaldı |
| (b) `recommendDesign` içinden `, 'vue', 'angular'` silindi | `helper.js design` çıkış 1, tam üç satır kırmızı |

```
FAIL  0051 recommend surface=none stacks=vue (none want penpot)
FAIL  0051 recommend surface=none stacks=angular (none want penpot)
FAIL  0051 recommend surface=none stacks=dotnet+vue (none want penpot)
```

AC-1'in `onboard` koşusu da bu oturumda yapılmadı: ana checkout'ta `onboard` komutunu `grep` ile birleştiren satırı şirket guard'ı reddetti (glob kelimesi: `.config/tabtab`, `.config/agency`, `.cache/agency`). Komut başka biçimde yeniden denenmedi. QA koşmalı.

## AC-7

Üç koşunun üçü de çıkış 1.

1. `scout` yalnız `profiles/solo-web.yml`'den silindi:

```
FAIL  AC-35 solo-web.yml matches the markdown unit for unit
```

2. `scout` `solo-web.yml` ve `solo-web.md` içindeki tüm yerlerinden silindi:

```
FAIL  AC-35 solo-web.yml matches the markdown unit for unit
FAIL  AC-35 solo-web names every unit exactly once
```

İlk satır bu denemede beklenmiyor. Olası neden: dosyaları geri alan `git checkout` aynı mesajda gönderildi ve koşuyla çakıştı (doğrulanmadı). QA bu denemeyi tekrarlamalı.

3. `scout` `backend-only.yml` ve `backend-only.md` içindeki tüm yerlerinden silindi:

```
FAIL  AC-35 backend-only.yml matches the markdown unit for unit
FAIL  AC-35 backend-only names every unit exactly once
```

Burada da `.yml matches` satırı beklenmiyor: iki dosyadan da silindi ve bu koşuyla aynı anda geri alma yapılmadı. Neden incelenmedi; QA bakmalı.

## `loop.sh` (notes 8.2) ve kurulum denemesi (notes 8.6)

Kırma durumları test dosyalarının içinde; ana checkout'ta yeşil koşuda:

```
ok    0051 a hook that stops there turns the case red
ok    0051 break: without the agents loop the missing link is reported
ok    0051 break: without the skills loop the missing link is reported
ok    0051 break: without the rules loop the missing link is reported
ok    0051 break: a call without CLAUDE_HOME fills the decoy
```
