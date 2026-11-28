# Spec 0012 teslim kaydı (yazım görevleri, 2026-11-28)

Yazan: polyglot-engineer. Doğrulama qa-engineer / internal-auditor'ındır; burada yalnız yazarın taze çıktısı var.

- `./harness/bin/check`: `CHECK GREEN (full)`.
- `node harness/bin/eval.js self evals/flutter-engineering.md`: EVAL SET OK (7 cases), exit 0; `swift-engineering.md`: EVAL SET OK (7 cases), exit 0. "Adversarial (QA)" sayısı 1 + 1. Bu vakaları yazar taslakladı; qa-engineer kendi taslağıyla değiştirebilir.
- Boyutlar: flutter-engineer.md 1221 B, swift-engineer.md 1168 B (tavan 1500); açıklamalar 142 / 138 karakter; playbook 6999 / 6695 B (tavan 10000).
- footprint: always loaded 3903 est. token (taban ölçümü temiz olmadı, QA T-1 ile karşılaştırsın); per-spawn flutter 2730, swift 2643, en büyük mevcut devops-sre 4132 (yeni maksimum yok).
- routing.md net +145 B (5650 -> 5795; tavan 300). `site-data.js --check` geçti; site-data yazıldı; prose 3 yerde "23 agent".
- harness/README G-41 satırı eklendi; ACIK-ISLER A11, KARARLAR girdisi eklendi; STACK satırları 31-32 güncellendi (T-6 normalde architecture-board'un).

Açık (qa/auditor): T-1 taban ve AC-6 ölçümü, T-7 smoke işleri (AC-5, `eval.js grade`), Adversarial vaka taslağı, AC-8 görsel kontrol (iki tema, 375 px), AC-9 diff allowlist, T-8 kanıt tablosu ve denetim; `install-global.sh` CEO'nun.

## QA (qa-engineer, 2026-11-28)

Okunan head: dfd8a343fc20 (spec/0012-flutter-swift); taban origin/main 4631d8840f7b (geçici `git worktree add --detach`, kaldırıldı). Sonuç: PASS (AC-8 görsel kontrol ana oturumda, bu bölümde yok).

| AC | Kanıt | Durum |
|---|---|---|
| 1 | `./harness/bin/check` -> `CHECK GREEN (full)`, exit 0 | PASSED |
| 2 | frontmatter, tools/model/effort/maxTurns/skills, gövde greps hepsi var; 1221/1168 B; açıklama 142/138 karakter; Agent/WebFetch/WebSearch yok | PASSED |
| 3 | `lint.js` LINT GREEN 77/0; playbook 6999/6695 B; `description: Playbook:`; Header ilk gövde satırı; header literal grep'leri, `grep -F` satırı, ACIK-ISLER, matris satırları (6 satır, hepsi host/container), F/S kural anahtar sözcükleri (REQ-4 dizgileri dahil) tamam | PASSED |
| 4 | `eval.js self` iki set: EVAL SET OK (7 cases), exit 0; `grep -c 'Adversarial (QA)'` = 1 + 1 | PASSED (vakaları yazar taslakladı, spec qa taslağı istiyordu: sapma) |
| 5 | plan-mode smoke, vaka 1, çıktı scratchpad'de: flutter `CASE 1 PASSED (4/4)`, swift `CASE 1 PASSED (4/4)`, exit 0 | PASSED |
| 6 | always loaded taban 3722 -> 3903 (+181, tavan +400); per-spawn flutter 2730, swift 2643, en büyük devops-sre 4132 (yeni maksimum yok); routing.md 5650 -> 5795 (+145 B, tavan 300); agent dosyaları 1221/1168 B | PASSED |
| 7 | routing diff tam §6.6: iki satır eklendi, durdurma satırı değişti; `grep -c "unit is not yet opened"` = 0 | PASSED |
| 8 | `site-data.js --check`: current; sitede "23 agent" 230/378/513; ls: 23 agent, 28 skill; README iki satır (88, 89) + satır 102; STACK 31-32 `değerlendir` + "Birim açıldı, doğrulanmadı: deneme yok", benimse = 0. `data-k` HTML'de 21/26 sabit, JS veriden yazıyor; render görsel kontrolde | PASSED (görsel hariç) |
| 9 | `git diff --stat origin/main...HEAD`: 17 dosya, hepsi §7 izin listesinde + `docs/kanit/0012-teslim.md` (teslim kaydı, listede yok: not); mobile-common, store-release, rn-*, lint.js, harness/test, guard/policy, settings, CLAUDE.md diff boş; evals yalnız 2 yeni dosya; harness/README +1 satır, silinen 0 | PASSED |
| 10 | ACIK-ISLER A11, KARARLAR 2026-11-28 girdisi, harness/README G-41 satırı grep ile bulundu | PASSED |

Bulgular (engelleyici değil): (a) AC-4 Adversarial vakaları qa taslağı olmadan yazar elinden; auditor bilsin. (b) Playbook F10 "Commit"; spec F10 "Prohibitions" idi, yasak dizgileri başka maddelerde mevcut (grep tamam). (c) Kırarak deneme yapılmadı: duyarlı alan (imza/depo) eval fail örnekleri `eval.js self` ile her vakada fail örneğinin kalması doğrulandı.

## Sayfa kontrolü (ana oturum, uygulama içi tarayıcı)
375 px, açık ve koyu tema: `scrollWidth` 375, "23 agent" 3 kez, `flutter-engineer` ve `swift-engineer` diyagram verisinde. axe çalıştırılmadı.

## Zincir tablosu (ana oturum)
| Birim | Okunan sha12 | Karar |
|---|---|---|
| qa-engineer | dfd8a343fc20 | PASS |
| internal-auditor | e66917e1f07a | CLEAN |
Aradaki değişiklikler yalnız `docs/kanit/0012-teslim.md`. Sapma: Adversarial vakaları mühendis taslakladı; ilk gerçek denemede `eval.js grade` taze vakalarla çalışır.
