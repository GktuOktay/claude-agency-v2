# 0051 — kırma denemeleri (F1-T1)

`<base>` = `cb61444450d32649cd4f016a0ddaf3a7fc737275`

Denemeler oturum scratchpad'indeki `brk0051` scratch clone'unda, F1-T1 commit'i üzerinde yapıldı. Clone commit edilmez.

## AC-3

| Deneme | Sonuç |
|---|---|
| (a) `vue: 'vue-engineer'` yerine `vue: 'angular-engineer'` | F1-T1'de yapılmadı. QA 1. turda koştu (head `37de1fc`, `docs/kanit/0051-qa.md`): çıkış 1, tek kırmızı satır `FAIL  0051 init stack vue enables vue-engineer` |
| (b) `recommendDesign` içinden `, 'vue', 'angular'` silindi | `helper.js design` çıkış 1, tam üç satır kırmızı |

```
FAIL  0051 recommend surface=none stacks=vue (none want penpot)
FAIL  0051 recommend surface=none stacks=angular (none want penpot)
FAIL  0051 recommend surface=none stacks=dotnet+vue (none want penpot)
```

AC-1'in `onboard` koşusu F1-T1 oturumunda yapılmadı: ana checkout'ta `onboard` komutunu `grep` ile birleştiren satırı şirket guard'ı reddetti (glob kelimesi: `.config/tabtab`, `.config/agency`, `.cache/agency`). Komut o oturumda başka biçimde yeniden denenmedi. QA 1. turda koştu (`docs/kanit/0051-qa.md`): `node harness/test/fixtures/agency/helper.js onboard` çıkış 0, beş `ok 0051 init stack <s> enables <s>-engineer` satırı.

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

İlk satır bu denemede beklenmiyordu; ürün hatası değil. QA 1. turda aynı satırı yeniden üretti (`docs/kanit/0051-qa.md`): scratch clone'daki düzenlemede `.yml` içindeki sondaki boşluk düştü, iki ad birleşti (`react-engineer,software-architect`). Boşluk yerindeyken yalnız `FAIL  AC-35 solo-web names every unit exactly once` çıkıyor, çıkış 1. Yukarıdaki koşuda da nedenin bu olması olası, doğrulanmadı.

3. `scout` `backend-only.yml` ve `backend-only.md` içindeki tüm yerlerinden silindi:

```
FAIL  AC-35 backend-only.yml matches the markdown unit for unit
FAIL  AC-35 backend-only names every unit exactly once
```

Burada da `.yml matches` satırı beklenmiyordu: ad iki dosyadan da silinmişti. QA'nın kendi koşusunda (`docs/kanit/0051-qa.md`) yalnız `FAIL  AC-35 backend-only names every unit exactly once` çıktı, çıkış 1. Yukarıdaki koşuda da nedenin 2. denemedeki düşen boşluk olması olası, doğrulanmadı.

## `loop.sh` (notes 8.2) ve kurulum denemesi (notes 8.6)

Kırma durumları test dosyalarının içinde; ana checkout'ta yeşil koşuda:

```
ok    0051 a hook that stops there turns the case red
ok    0051 break: without the agents loop the missing link is reported
ok    0051 break: without the skills loop the missing link is reported
ok    0051 break: without the rules loop the missing link is reported
ok    0051 break: a call without CLAUDE_HOME fills the decoy
```
