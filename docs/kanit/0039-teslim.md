# Teslim kaydı: spec 0039 (standart skill dosyaları)

- Spec: `specs/active/0039-standards-skills.md` (Lane 2), imza: APPROVED (`harness/approval.js verify`, audit)
- Branch: `spec/0039-standards-skills`
- Plane: AGNCY-29, AGNCY-30, AGNCY-31
- Durum: kapanış. AC-14 (tam check) PR head üzerinde CI ile yeniden gösterilecek (QA-4).
- Ön koşul: spec 0037 `main`e alınmadan 0039 alınmaz (QA-3).

## Ne çıktı

- Dokuz refs dosyası (yeni, `.claude/skills/*/refs/`):
  - software-architecture: `ai-engineering.md`, `api-realtime.md`, `architecture-patterns.md`, `resilience-logging.md`
  - application-security: `access-scope.md`, `payments.md`, `prod-hardening.md`
  - qa-verification: `test-speeds.md`
  - business-analysis: `standards-index.md` (standart indeksi; dokuzun biri, ek dosya değil)
- Dört `SKILL.md` dosyası (software-architecture, application-security, qa-verification, business-analysis): her birine bir Inputs satırı eklendi. Başka satır değişmedi.
- Dört eval seti (`evals/`): software-architecture, application-security, qa-verification, business-analysis. Mevcut case'ler değişmedi. qa-verification case 5'in Task satırı bir kez düzeltildi (commit `465ed8a`, bkz. QA-5).
- Site haritası: `site/index.html`, bir satır (`site-data.js --write`). `site-data.js --check`: "site map data is current".

## Kanıt zinciri

- QA round 1 (head `755e05c`): AC-12 ve AC-13 kanıtlanmamış. QA-1 (trial çıktısı yok), QA-2 (AC-13 kurulum kanıtı, agent oturumunda guard tarafından reddedildi), QA-3, QA-4 açıldı.
- QA round 2 (`755e05c`): dokuz trial ve iki kontrol derlendi. Case 5 (qa-verification) FAILED 2/4. Diğer sekiz trial ilk denemede PASSED. QA-5 açıldı, QA-1 onun yerine geçti.
- QA round 2b (`465ed8a`): Task satırı düzeltildi, case 5 PASSED 4/4. QA-5 kapandı. AC-12 PASSED.
- QA round 2c (`eae263d`): AC-13 kurulum kanıtı CEO'nun terminalinde üretildi (`install-global.sh --core-only`, exit 0). QA-2 kapandı. Tüm AC'ler kanıtlı; AC-14 PR head'de yeniden gösterilecek.
- Audit round 1 (head `1e3feaf`): sonuç CLEAN. Dosya kapsamı Unlocks ve work packet ile eşleşiyor, `harness/` ve `harness/test/` değişmemiş, satır silinmesi yok, mod 100644. Rapor: `docs/kanit/0039-audit.md`.
- Tam check (`harness/bin/check`, `755e05c`): CHECK GREEN (full), 7172 ok, 0 FAIL, 0 SKIP. Tek WARN (`fixture-sanitized ... pretooluse-main.json`) 0039'dan önce vardı.
- Lint (`harness/bin/lint.js`, audit head): LINT GREEN, 90 ok, 0 failed.
- Trial sonuçları ve ham çıktılar: `docs/kanit/0039-trials.md`. Kontrollerin (referans dosyasız) geçmesi, dosyaların etkisini ölçmez (QA-6).

## Bulguların son durumu

| ID | Seviye | Durum |
|---|---|---|
| QA-1 | HIGH | Kapandı (round 2, QA-5 ile değiştirildi) |
| QA-2 | MEDIUM | Kapandı (round 2c) |
| QA-5 | — | Kapandı (round 2b) |
| QA-3 | INFO | Açık, kabul edilen risk: 0039'un kendi diff'i temiz; 0037 önce alınmalı |
| QA-4 | INFO | Açık, kabul edilen risk: AC-14 PR head'de CI tam check ile gösterilecek |
| QA-6 | INFO | Açık, kabul edilen risk: iki kontrol referans dosyasız geçti; lift ölçülmedi, raporlandı |
| QA-7 | INFO | Açık, kabul edilen risk: süreç dersi (aşağıda); imzalı spec değişmedi |
| AUD-1 | INFO | Kapandı: sekiz trial çıktısı `docs/kanit/0039-trials.md` içinde, verbatim fenced block olarak |

Fold dosyası (`docs/kanit/0039-folds.md`) yok ve gerekmedi: QA ve audit, bırakılan bir madde ya da değişen criterion olmadığını doğruladı. Ortada MEDIUM ya da HIGH+ açık bulgu yok.

## Ders: QA-7

- AC-13 (kurulum kanıtı) yalnız CEO'nun terminalinde üretilebildi. Agent oturumu `auto` modda guard tarafından reddedildi. Guard atlatılmadı.
- Routing kuralına göre, yalnız CEO terminalinin üretebileceği kanıt bir spec defect'tir.
- Gelecek spec'lerde agent'ın çalıştırabileceği bir biçim kullanılmalı. Örnek: `install-global.sh`'ın her skill klasörünü bütün bağladığını ve `refs/` listesini doğrulayan statik kontrol.
- `spec-critic`, kurulum veya CEO terminali gerektiren kriterleri işaretlemeli.
- Bu spec imzalı olduğu için değiştirilmedi.
- Ek ders (QA-5): eval Task satırı, criteria'nın aradığı etiketleri açıkça yazmalı (`unit:`, `load:`). "One per item" ifadesi yetmedi. Task ile criteria eşleşmeli.

## Kararlar (Type 2)

1. `Ruling: üç skill paketi paralel izolasyon worktree'lerinde ayrık dosyalarda çalıştırıldı, cherry-pick ile birleştirildi — ayrık dosya çakışmayı önler — yanlışsa: cherry-pick çakışması (bu kez olmadı)`.
2. `Ruling: worktree'lerde gate, spec'in anchor checkout'ta active olmasını istedi (policy.js). İmzalı spec'in untracked, byte birebir kopyası ana checkout'un specs/active klasörüne konuldu; hiçbir guard atlatılmadı — kopya imza doğrulamasını değiştirmez — yanlışsa: kopya commit'e girerse yanlış dosya PR'a çıkar. Kopya commit edilmez ve teslimden sonra silinir.`
3. `Ruling: QA-5 Task metni business-analyst tarafından bir kez düzeltildi (spec §9) — yalnız Task satırı değişti, criteria ve pass/fail blokları aynı kaldı — yanlışsa: criteria değişseydi imza bozulurdu; audit diff'te yalnız o satırı doğruladı.`

## Assumptions

- Type 1: yok.

## Açık notlar

- PR merge öncesi: 0037 önce `main`e alınır; PR head'de CI tam check yeşil olmalı (AC-14).
- Audit head `1e3feaf`, QA round 2c head `eae263d`. Merge öncesi PR head'in hangisi olduğu teyit edilmeli.
- `plans/0039-plan.md` commit'te yok (audit). F2-T1 work packet'inde adı geçiyor; kapsam dışı bırakılabilir ya da commit edilebilir.
- Çalışma ağacında 0039 teslim listesinde olmayan iki refs dosyası daha var: `application-security/refs/mobile-masvs.md`, `qa-verification/refs/e2e-mobile-web.md`. Bu kayıt bunların kökenini doğrulamadı.
