# 0034 Fold kaydı

Spec 0034 imzalıdır; bu dosya imzalı metne dokunmadan sıkılaştırmaları ve kabul edilen kalan riskleri ekler (CLAUDE.md, "Folds after signature"). Fold'lar yalnız ekler; çelişkide imzalı spec geçer. Gate raporları: `docs/kanit/0034-appsec.md` (tur 1, head 60ff977), `docs/kanit/0034-qa.md` (tur 1, head 60ff977).

## Düzeltme turu 2 (toplu) ile kapanan bulgular

Fold: S-62 — docs/kanit/0034-appsec.md — Chained `eval` and `git submodule foreach` inputs must end fast: per segment only the first `eval`, shell or `foreach` word adds a script text, texts are deduplicated per level, and the total script reads per guard call are capped; past the cap the guard asks with an existing text (REQ-10, no new text). New cases: `"eval "` x300 followed by `true; git push origin main` and a `git submodule foreach` chain x300 each answer ask well under 10 s (a bound that holds under load; appsec measured 91 s before the fix). — §7.3 (script text, exact read), AC-6, AC-7

Fold: S-63 — docs/kanit/0034-appsec.md — The zsh `((` closer search must also be computed without quote handling; when the two readings differ the segment is marked bad and read flat, so a heredoc body is not opened and the push shows. New case: `((x '));' ) <<E`, then `'`, then `git push origin main`, then `E`, then `) # '` asks in default and auto mode (also the `"));"` and `$'));'` forms). — §7.1 (S-43, `arBase` rule), AC-1

Fold: S-65 — docs/kanit/0034-appsec.md — `gh pr merge` read inside `git submodule foreach` counts as naming another repository (the `foreign` counter is read by `ghRules`): it asks with the existing text `-R ile adı verilen depoda PR birleştirme.` and no `pr view` query runs in the superproject. New case: `git submodule foreach 'gh pr merge 5'` asks on a green and on a red CI base. — §7.3 (last bullet), REQ-12, AC-8

Fold: Q-1 — docs/kanit/0034-qa.md — The sentence in the `harness/README.md` G-42 row that still names `bash -c` with a quoted `|` or `;` (cutting a `gh api` call before its flags) as an open gap is removed, because the head guard asks on `bash -c 'gh api -f t="a|b" -X DELETE repos/o/r'`, the `;` form and `echo "a|b"; gh api -X DELETE ...`. Docs-only change, done in fix round 2 with the G-43 text. — AC-12 (README rows G-42, G-43)

## Kabul edilen kalan risk

Fold: S-64 — docs/kanit/0034-appsec.md — Accepted residual risk (LOW). A `git checkout` or `git switch` inside a script text (`bash -ce 'git checkout main' && git push`, `bash -euo pipefail -c ...`, `bash <<<'git switch main'; git push`, `zsh -o pipefail -c ...; git push origin HEAD`) is undone after the script, so a bare push after it stays quiet. The fix (set the branch state to unknown, `st = { b: null, touched: true }`) changes the signed §7.3 rule on the branch state after a script text, so it needs a changed spec and a re-signature. It is not a regression: base is quiet on the same inputs. Goes to the next guard spec; no code change in 0034. — §7.3 (exact read: branch state after a script text), AC-7

Fold: S-66 — docs/kanit/0034-appsec.md — Accepted residual (INFO). Script text nested deeper than 3 levels stays quiet (four nested heredocs or `<<<`; `bash $X -c '...'`; `fish -c '...'`, `fish` is not in the shell word list; base is quiet too). Add these forms to the G-43 row in the next change to `harness/README.md`; a later spec may bind a third-level script text to ask or flat read. — §7.3 (nesting), AC-12 (G-43)

## Kayıt satırları

Fold: S-67 — docs/kanit/0034-appsec.md — Record in the delivery record that `GH_HOST` and `GH_REPO` naming another host (`GH_HOST=ghe.com gh pr merge 5`, `export GH_HOST=ghe.com; gh pr merge 5`, `GH_REPO=ghe.com/o/r gh pr merge 5`) move from refuse to ask on red CI. This follows from §7.2 and REQ-9 (`GH_REPO` and `GH_HOST` read like `-R`), though §13.9 names only `-R`, a PR URL and a late check lookup. No code change. — §7.2, REQ-9, §13.9

Fold: Q-2 — docs/kanit/0034-qa.md — The "within 13 s" row of 0032 AC-12 has a 3 s margin (each git call 3 s late, 10 s limit) and is fragile under load. On a wall-clock failure of that row, rerun it; never loosen or change the test (CLAUDE.md rule 7; §13.6). — 0032 AC-12 ("within 13 s"), 0034 §13.6

## Kabul edilen kalan risk (teslim kapısı tur 2, son tur)

Fold: S-68 — docs/kanit/0034-appsec.md — Accepted residual risk (LOW). The S-63 fix (zsh `((` closer read without quote handling) reaches only the top level of a command. A script text handed to zsh is read with `shLex` and its `zq` result is not used, so `zsh <<'X'` (also `zsh <<X`, `zsh -s <<'X'`, `zsh - <<'X'`) with the body `((x '));' ) <<E`, `'`, `git push origin main`, `E`, `) # '`, and the same body in `zsh <<<"..."`, still allows the hidden push (appsec saw the real zsh run it). `eval "..."` and `zsh -c "..."` ask through the flat read. Not a regression; same class as S-63. The fix (read the script text once more flat when its `shLex` result has `zq`, with `flatRead++`) changes signed §7.3 behavior and adds test lines, so it needs a changed spec and a re-signature; no code change in 0034. Goes to the next guard spec. — §7.1 (S-43, `arBase` rule), §7.3 (exact script text read), AC-1, AC-7

Fold: S-69 — docs/kanit/0034-appsec.md — Accepted residual risk (LOW). The deduplication key for script texts in `guard.js` serializes the whole `ghAsg` array for every script text, before the read cap is checked, so the cost grows with the square of the input (regression from fix round 2). Measured in auto mode, `GH_REPO=o/r; ` x N followed by different `sh -c i; ` x N and a final push: N=1500 (36 KB) 3.1 s, N=3000 (74 KB) 12.6 s, N=4500 (111 KB) 26.7 s; the answer is always ask. Reaching 60 s takes a deliberate command of about 170 KB, about 100 times the S-62 input; an accident does not produce it. The fix (put a counter that rises whenever `ghAsg` changes into the key instead of `ghAsg`; test: 3000 assignments and 3000 different texts ask in under 2 s) is a code change after the last allowed round, so it is not made in 0034. Goes to the next guard spec. — §7.3 (script text, deduplication), AC-6, AC-7

Fold: S-70 — docs/kanit/0034-appsec.md — Accepted residual risk (LOW). A quoted or escaped `eval` in command position stays quiet: `"eval" 'git push origin main'`, `'eval' 'git push origin main'` and `e\val 'git push origin main'` are allowed (the check at `b === "eval" && !w.q`), and bash runs them. The quoted `"bash" -c` and `"git" submodule foreach` forms already ask, so `eval` is the one inconsistent word. Not a regression (base and 60ff977 allow it too). The fix (read a quoted `eval` like the shell words: skip when `w.q && !atCommand(ws, i)`, read otherwise, plus a test line) is a code change after the last allowed round. Goes to the next guard spec. — §7.3 (eval, quoted words), AC-7

Fold: S-71 — docs/kanit/0034-appsec.md — Accepted residual risk (INFO). Record in the delivery record that `git submodule foreach gh pr merge 5` and `bash -c 'git submodule foreach "gh pr merge 5"'` move from refuse to ask on a red CI base (the quoted form was already refused at 60ff977); the S-65 fold states this, but §13.9 does not count it. Same kind of line as S-67. No code change. — §13.9, REQ-12, AC-8

Fold: Q-3 — docs/kanit/0034-qa.md — Accepted residual risk (LOW). In `harness/test/guard.sh`, two existing lines changed their expected answer from `A@@` to `D@@`: `gh pr merge 5 -R` and `gh pr merge 5 -t -R`. This is a tightening (ask becomes refuse) and follows from §13.9, which makes a missing `-R` value refuse. It is not a loosened or deleted test (CLAUDE.md rule 7). Because a changed line under `harness/test/` sends the whole PR to the CEO (CLAUDE.md rule 4, exception 1), the delivery record names both lines for the CEO's review of the PR. No code change. — §13.9, AC-8, CLAUDE.md rule 4

## QA tur 1'in doğrulayamadıkları (QA tur 2 kapatacak)

QA tur 1 (`docs/kanit/0034-qa.md`, "Doğrulanmadı") şunları bitiremedi; tur 2 her birini yeni head'de kanıtlar ya da "doğrulanmadı" diye açık bırakır:

- AC-10 test-önce sırası: 9efcc1e, 2f8f33a ve 5980188 test kayıtlarının tek tek koşusu (yalnız yeni davranış satırlarında kırmızı olmalı) ile 4052149 ve 63f8dd8 düzeltme kayıtlarının yeşil koşusu. Bununla AC-6, AC-7 ve AC-8 için test-önce sırası.
- AC-11: `harness/bin/check --fast` koşulmadı.
- Kırarak sınama: S-43 eşleşmesi, eksik `-R`, gh süre sınırı ve betik metni okuma (madde 6) düzeltmesiz kodda; kapı scratchpad kopyasının düzenlenmesini reddetti. Betik metni okuma için kırılma kanıtı hiç yok.
- "Test kaydında zaten geçen yeni satırlar" listesinin eksiksiz hâli (satır bazında eşleme yapılmadı).
- Düzeltme turu 2'nin yeni davranışı (S-62, S-63, S-65, Q-1) için kırmızı-önce ve yeşil kanıt: yeni head'de bu fold'ların vakaları.
- Ek (AppSec tur 1'den): Claude Code hook zaman aşımının engelleyici olup olmadığı doğrulanmadı; doğrulanırsa S-62 HIGH olurdu, düzeltme turu 2 bunu zaten kapatır. bash 5 ve gerçek `gh` denenmedi.
