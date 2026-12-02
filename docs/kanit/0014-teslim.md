# Spec 0014 teslim kaydı (rules hygiene, 2026-12-02)

Yazan: polyglot-engineer. Doğrulama qa-engineer / internal-auditor'ındır (yapan doğrulamaz).

## Ön koşul (CB-2)
- base-sha: b647fb4d03a764661edec6576fc40c2e682c03b9 (0013 merge commit'inin kendisi; `merge-base --is-ancestor` çıkış 0).
- base'de `node harness/bin/lint.js`: LINT GREEN 77 ok, 0 failed.

## Boyut (CB-2, Delta 1: iki nokta)
| Nokta | CLAUDE.md | routing.md | Toplam |
|---|---|---|---|
| 1 base | 5315 B / 1324 tok | 6189 B / 1533 tok | 11504 B / 2857 tok |
| 2 final | 5212 B / 1298 tok | 6177 B / 1528 tok | 11389 B / 2826 tok |
- Fark: -115 B, -31 tok. Kapı "büyüme yok": geçti.

## İzlenebilirlik (CB-1, CB-5 b-c)
| # | Tür | Sonuç |
|---|---|---|
| T-1 | pointer | merge istisnası routing'den çıktı, `CLAUDE.md` rule 4'e işaret |
| T-2 | pointer | "done = fresh", "maker never verifies" çıktı; "rules 2-4 hold in every lane" |
| T-2b | kept | "(rule 1; lane 0 excepted)" |
| T-3 | pointer | envelope listesi routing'den çıktı, rule 4'e işaret |
| T-4 | kept | one-round ve Type 1 satırı routing'de |
| T-5 | merged | CLAUDE.md Lanes: "units report in caveman style" çıktı (Briefs'te var) |
| T-6 | pointer | chat-mode cümlesi çıktı, `terse-mode.md` işareti |
| T-6b | changed | "ready?/done?" satırı `[qa-engineer ‖ appsec]` (CB-4) |
| T-7..T-9 | kept | lint-pinned veya A-4; dokunulmadı |
- CB-4 anlamsal değişiklik (ayrı satır): lane 3 kod sonrası `qa-engineer → appsec` oldu `[qa-engineer ‖ appsec]`; lane 2 kapıları paralel yazıldı. Legend, sıra gerekçeleri ve fix-round satırı eklendi.

## Komut kanıtı
- CB-1: `grep -c "permanent deletion"` 0, `grep -c "verification chain"` 0 (routing.md).
- CB-4: legend, iki dizi, tablo satırı, fix-commit satırı `grep -cF` = 1 (hepsi).
- PB-1: pinli 3 satır diff'te yok; lint 77 ok. PB-3: kurallar 1-9 sırayla, 6 başlık aynı.
- PB-2: routing.md hunk'ları: tablo satırı, legend, lane 2/3, sıra satırları, Every lane. Satır 3, lane 0, Models, Briefs değişmedi.
- `./harness/bin/check`: LINT GREEN 77/77, LINT RULE TESTS 546 passed, `CHECK GREEN (full)`.

## Rulings / Assumptions
- Delta 1: whys kapsam dışı; re-sign sha12 08eb3f7c5098.
- Lane 3 satırında dizi sonuna nokta konmadı (grep -F eşleşmesi için). Lane 2/3 dizileri birim adları backtick'siz yazıldı (CB-4 tam metin).

## Açık / takip
- Lint pinlerini gevşeten harness spec'i (~1.8 KB azalma, whys oradan).
- QA (CB-1, PB-4 tablo gözden geçirme) ve internal-auditor henüz koşmadı.
