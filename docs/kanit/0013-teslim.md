# Spec 0013 teslim kaydı (org steward, talent-capacity genişletme, 2026-12-02)

Yazan: ana oturum, birim raporlarından derlendi. Doğrulama qa-engineer / internal-auditor'ındır.

## Kanıt
- `./harness/bin/check`: LINT GREEN 77/77, `CHECK GREEN (full)`.
- Eval seti: 11 vaka.
- Boyut: +105 token, sınır +110 (Delta 1 ile belirlenen sınır).

## QA (qa-engineer)
- Karar: PASS-WITH-DEVIATION, smoke S1-S6.
- Sapma 1: smoke'lar general-purpose sonnet olarak, branch'teki agent dosyası + playbook yüklenerek koştu; oturumda main'in eski tanımı vardı, kayıtlı birim kullanılamadı.
- Sapma 2: paralel koşular tek worktree'yi paylaştı, bazı çıktılar üzerine yazıldı.

## Denetim (internal-auditor)
- Karar: CLEAN, notlarla.

## Rulings / Assumptions
- A-4 (CEO kararı): orchestrator tüm worker görevlerini delege eder.
- A-5 (Type 1): staffing guide İngilizce yazıldı.
- Delta 1: re-sign yapıldı (spec özeti a3aed829086e).

## Açık / takip
- S2 ve S4'ü izole worktree'lerde, gerçek kayıtlı birimle, yeni oturumda yeniden koş.
