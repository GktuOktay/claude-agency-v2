# 0058 teslim kaydı: paralel CI parçaları ve test kanıtının yeniden kullanımı

Kalite ofisi, 2026-12-25. Kod head `8468e389563894a926b2a92313285cc78a247781`; incelenen head `54e13b192ccd4879b16dae97493f104ae1adbb1a` (kod head'den sonra yalnız rapor ve plan). Base `c30c5a0fecb9ea20ce1c810bd3ad6f52d7095bf1`. Testleri ve CI'yi bu kapı koşmadı; aşağıdakiler kapı raporlarından aktarılmıştır.
## İzlenebilirlik (gereksinim → kriter → kanıt)
| REQ | AC (commit) | Kanıt | Durum |
|---|---|---|---|
| REQ-1 üç parça, her adım tek parçada | AC-1, AC-3, AC-7 (04194bd) | `0058-audit.md`: `check-fast.sh` 156/0, `cmp` ile workflow aynı | Kanıtlı |
| REQ-2 parçasız adım kırar | AC-2 (04194bd) | aynı `check-fast.sh` koşusu | Kanıtlı |
| REQ-3 yeşil yalnız hepsi geçince, atlanan iş yok | AC-2, AC-8, AC-11 | `ci-reuse.test.js` 61/0; run 51832611012 | Kanıtlı |
| REQ-4 aynı ağaçta suite tekrarlanmaz | AC-4, AC-5 (04194bd, 0a07945) | `check-fast.sh`; `ci-reuse.test.js` (yerel stub) | Stub ile kanıtlı; gerçek GitHub'da KANITSIZ (P-1) |
| REQ-5 sözdizimi, lint, parite, gizli bilgi her koşuda | AC-4 | `check-fast.sh`, `--reused` yolunda yedi adım | Kanıtlı |
| REQ-6 şüphede her şey koşar | AC-6 (0a07945) | `ci-reuse.test.js`; QA-01 mutasyonları kırmızı | Kanıtlı |
| REQ-7 hedef `dev` ise her şey koşar | AC-6, AC-11 | istek atılmadan `full`; iki run `CHECK GREEN (full)` | Kanıtlı |
| REQ-8 süreç kuralları | AC-9 (12eaa31) | numstat, lint 103/0, `site-data.js --check` | Metin yerinde; uyulması talimata bağlı |
| REQ-9 guard koşan/kırmızı/eksik check'te reddeder | AC-12 (8468e38) | QA bloğu 28/0, eski guard'da 11 satır kırmızı; `guard.sh` CI'de | Kanıtlı |
| Test zayıflatılmadı | AC-10 | `harness/test`: yalnız ekleme (80/0, 203/0, 49/0) | Kanıtlı |


Kopukluk: testsiz gereksinim yok; raporlarda gereksinimsiz test bildirilmedi (ayrıca taranmadı).
## Kapılar
- `qa-engineer` tur 2: pass (`0058-qa.md`). `appsec` tur 2: pass, S-09 kapandı (`0058-appsec.md`). `internal-auditor` tur 1: pass (`0058-audit.md`).
## CI kaydı (ana oturum okudu, `0058-audit.md`)
- Run 51828072622, `pull_request`, 04194bdfbd93d6f9c709498197e66849b7a02e7d: `CHECK GREEN (full)`, 6:26.
- Run 51832611012, `pull_request`, 8468e389563894a926b2a92313285cc78a247781: `CHECK GREEN (full)`, 6:16; part (1) 6:08, (2) 4:30, (3) 3:44, check 0:05, hepsi success. Denetim tablosundaki "bekliyor" notu bu kayıtla kapanır.
- Süre hedefi 5-6 dakika; aşım bulgu olarak duruyor (QA-03). Son head'in koşusu her merge öncesi okunur.
## Açık bulgular (2 LOW, 6 INFO; `0058-folds.md`)
- LOW QA-04: `guard.sh` içinde 7.6'nın bazı dalları için test yok. LOW S-10: 1 MiB üstü `gh` çıktısı "sorgu başarısız" sayılır (kod okumasıyla, ölçülmedi).
- INFO: QA-03 (süre), S-08 (depo public varsayımı), D-05 (skipped `check` yeşil sayılır), D-06 (listelenmemiş PR koşusu görülmez), D-07 (R-1..R-6 notlarda), D-08 (`workflowName` adı değişirse kural kapanır).
## Kararlar (Ruling)
- R-1: parça, `check` içinde adım etiketine göre seçilir. R-2: her parça GitHub'a kendi sorar. R-3: `CHECK GREEN (full)` yalnız tüm parçalar gerçekten koşunca yazılır.
- R-4: ağaç bilgisi run kaydından okunur, tek istek. R-5: `ci-reuse.test.js`, `check-fast.sh` içinden koşar. R-6: `check` içinde "wait" kelimesi yok, `step` satır sırası korunur.
- R-7: guard ham JSON'u jq ile değil JavaScript ile süzer.
## Varsayımlar
- A-1: 7 gün, 5 s, tek sayfa 100 run başlangıç değeridir. A-2: `lint-rules.sh` suite sayılır, reuse'da tekrarlanmaz. A-3: `r1`-`r3` çıktıları gelmezse `check` kırmızı olur.
## AGNCY-40 kartından sapmalar (`0058-notes.md`; kart bu kapıda okunmadı)
- Lane 0 ve 1 `test` aşamasını atlamaz. Değişmez imaj için yeni metin yok (REL-2, REL-3 zaten var).
## Uyum kontrol listesi (hukuki görüş değildir)
| Madde | Durum |
|---|---|
| Kişisel veri | UYGULANMAZ (spec §8, §11: kişisel veri yok) |
| Yeni bağımlılık ve lisans | UYGULANMAZ (yalnız Node yerleşikleri; denetim raporu) |
| Mağaza kuralları, erişilebilirlik (axe) | UYGULANMAZ (ekran ve mağaza yok) |
| Güvenlik referansı | MET (`appsec` pass; 1 LOW açık) |
| Public depoda gizli bilgi; token | MET (desen taraması temiz; token tek adımda, salt okunur) |


Sonuç: COMPLIANCE READY. Avukat gerektiren madde işaretlenmedi.
## Kanıtlanmayanlar
- P-1: gerçek yeniden kullanım yalnız `dev` → `test` PR'ında görülür. `CHECK REUSED: run <id>` beklenir; `CHECK GREEN (full)` de geçerlidir, o durumda `ci-reuse.js` neden satırı yeni issue olur.
- İmza: denetçi yalnız hash eşliğini gördü; doğrulama ana oturumun koşusuna dayanır (APPROVED, 8d8746183715).
- GitHub'ın `created` filtresi, liste sırası ve aynı head'de iki koşu durumu denenmedi (`0058-notes.md`).
## Geri alma
Merge commit'i revert edilir; workflow ve `guard.js` birlikte eski haline döner, her aşama yeniden tam koşar.
## `main` aşamasında CEO'nun bilmesi gerekenler
- Merge sana sorulur: `.github/workflows/check.yml` değişti; ayrıca `appsec` bulgusu açık ve 020d544 commit'i 0052'yi anıyor.
- `harness/guard.js` (merge kapısı) değişti. İki LOW açık: QA-04, S-10.
- 0052 spec'i `specs/active/` → `specs/done/` taşındı (içerik aynı).
- `test` ve `main`, `dev`'deki aynı ağacın koşusunu kabul eder; tarihe, runner imajına veya kararsızlığa bağlı bir hata orada tekrar aranmaz.
