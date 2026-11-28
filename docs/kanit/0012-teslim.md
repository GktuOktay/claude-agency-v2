# Spec 0012 teslim kaydı (yazım görevleri, 2026-11-28)

Yazan: polyglot-engineer. Doğrulama qa-engineer / internal-auditor'ındır; burada yalnız yazarın taze çıktısı var.

- `./harness/bin/check`: `CHECK GREEN (full)`.
- `node harness/bin/eval.js self evals/flutter-engineering.md`: EVAL SET OK (7 cases), exit 0; `swift-engineering.md`: EVAL SET OK (7 cases), exit 0. "Adversarial (QA)" sayısı 1 + 1. Bu vakaları yazar taslakladı; qa-engineer kendi taslağıyla değiştirebilir.
- Boyutlar: flutter-engineer.md 1221 B, swift-engineer.md 1168 B (tavan 1500); açıklamalar 142 / 138 karakter; playbook 6999 / 6695 B (tavan 10000).
- footprint: always loaded 3903 est. token (taban ölçümü temiz olmadı, QA T-1 ile karşılaştırsın); per-spawn flutter 2730, swift 2643, en büyük mevcut devops-sre 4132 (yeni maksimum yok).
- routing.md net +145 B (5650 -> 5795; tavan 300). `site-data.js --check` geçti; site-data yazıldı; prose 3 yerde "23 agent".
- harness/README G-41 satırı eklendi; ACIK-ISLER A11, KARARLAR girdisi eklendi; STACK satırları 31-32 güncellendi (T-6 normalde architecture-board'un).

Açık (qa/auditor): T-1 taban ve AC-6 ölçümü, T-7 smoke işleri (AC-5, `eval.js grade`), Adversarial vaka taslağı, AC-8 görsel kontrol (iki tema, 375 px), AC-9 diff allowlist, T-8 kanıt tablosu ve denetim; `install-global.sh` CEO'nun.
