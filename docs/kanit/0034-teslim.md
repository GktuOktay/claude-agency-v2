# Spec 0034 teslim kaydı: guard takip düzeltmeleri

Durum: teslim edildi, 2026-12-20. Spec 0034, Lane 3. QA ve AppSec tur 2: GEÇER. İç denetim 3 maddeyi CEO'ya yükseltti; HIGH ve üstü ile MEDIUM yok.

## Teslim yolu
- Kod head `79912638d27206d33cac5a55adaeef9a757de88b`.
- PR https://github.com/GktuOktay/claude-agency-v2/pull/89, `spec/0034-guard-followups` -> `dev`. CI zamanında head `e351e4b` (kod head'inden sonra yalnız belge commit'leri).
- CI `check`, head `e351e4b`: SUCCESS, 2026-12-19T18:32:24Z - 18:42:38Z, 10 dk 14 sn, sınır 20 dk. Spec §9 süre ölçümü bununla karşılandı (A-7).
- PR #89 -> `dev`, head `28a98bf`, CI yeşil, birleştirme `b0a4626`.
- PR #90, `dev` -> `test`, head `b0a4626`, CI yeşil, birleştirme `a6a07b2`.
- PR #91, `test` -> `main`, head `a6a07b2`, CI yeşil; CEO 2026-12-20'de imzanın geçerli olduğunu bildirdi ve birleştirmeyi sohbette onayladı, ana oturum birleştirdi: `86a6b09`.
- S-64, S-68, S-69, S-70 sonraki guard spec'ini bekliyor.

## Doğrulama
- QA tur 2: GEÇER. Rapor: `docs/kanit/0034-qa.md`; tur 1 metni `docs/kanit/0034-qa-r1.md`.
- AppSec tur 2: GEÇER. Rapor: `docs/kanit/0034-appsec.md`; tur 1 metni `docs/kanit/0034-appsec-r1.md`.
- Bulgu ve düzeltme eşlemesi: `docs/kanit/0034-folds.md`, `docs/kanit/0034-fold-table.md`; kapı turları `0034-gates-r1.md`, `0034-gates-r2.md`.
- Yerel tam `harness/bin/check` ana checkout'ta kırmızıydı (lint, lint kuralları, desk.sh, tool-watch PB-1). Denetçinin olası nedeni bu spec dışındaki commit edilmemiş değişikliklerdir; desk.sh izlenmedi, bu yüzden neden doğrulanmış değil. Temiz head üzerindeki CI yeşil.
- `((` için 20.000 tekrarda guard süresi: ölçüldü, medyan 63,6 ms (aralık 61,7 ile 70,6 ms, 5 koşu), cevap izin; öncesi 70 ms, kötüleşme yok. Kanıt: `0034-qa.md`, Koşular, 2026-12-20.

## Davranış değişiklikleri (görünür)
- S-67: `GH_HOST=ghe.com gh pr merge 5`, `export GH_HOST=ghe.com; gh pr merge 5` ve `GH_REPO=ghe.com/o/r gh pr merge 5` kırmızı CI'da artık ret yerine sorar (ask). Dayanak §7.2 ve REQ-9 (`GH_REPO` ve `GH_HOST` `-R` gibi okunur); §13.9 yalnız `-R`, PR URL'si ve geç kontrol sorgusunu sayar. Kod değişikliği yok. (fold S-67)
- S-71: `git submodule foreach gh pr merge 5` ve `bash -c 'git submodule foreach "gh pr merge 5"'` kırmızı CI tabanında ret yerine sorar; tırnaklı biçim `60ff977`de zaten reddediliyordu. S-65 düzeltmesi bunu söyler, §13.9 saymaz. INFO, kabul edilen artık risk. Kod değişikliği yok. (fold S-71)
- Q-3: `guard.sh` satırları `gh pr merge 5 -R` ve `gh pr merge 5 -t -R` `A@@` iken `D@@` oldu. Bu, imzalı AC-9 istisnası ve bir sıkılaştırma.

## İç denetim bulguları (A-1..A-7)
- A-1: QA raporunda AC-9, AC-13, AC-14 satırları yanlış etiketlenmiş.
- A-2: AC-10 kırmızıdan yeşile kanıtı yalnız son 3 çift için var.
- A-3: Kodu bozarak testin kırıldığını gösteren (break-the-code) kanıt yok.
- A-4 (açık, belge düzeltmesi): (a) fold Q-3 AC-8 ve §13.9'a atıf yapıyor, imzalı istisna AC-9; (b) fold kimliği "Q-1" (README) QA tur 2'nin Q-1'i (AC-10) ile aynı; (c) tur 1 fold'ları `0034-appsec.md` ve `0034-qa.md`'ye işaret ediyor, tur 1 metinleri artık `-r1` dosyalarında.
- A-5: 32 okuma sınırından sonraki READWHY mesajı yanıltıcı.
- A-6: README G-43 S-64/66/68/69/70'i kapsamıyor.
- A-7 kapandı: bu dosya (teslim kaydı) ve yukarıdaki CI süresi.

## Açık kalanlar / CEO'ya
Açık LOW: S-64, S-68, S-69, S-70, Q-3 (5 adet; bir spec'te 3'ten fazla LOW CEO'ya gider).
- CEO, 2026-12-20 oturum sohbetinde bu 5 LOW'u kalan risk olarak kabul etti. S-64, S-68, S-69 ve S-70 sonraki guard spec'ine gider. Bu kabul `main`'e birleştirme onayı değildir.
- [x] `harness/test` altında değişen (silinen) satır var; kural 4 gereği tüm PR CEO'ya gider. CEO onayladı (PR #91).
- [x] `main` birleştirmesi CEO onayı ister; ana oturum kendisi birleştirmez. CEO onayladı; PR #91 `test` -> `main` birleştirildi (`86a6b09`).

## Kararlar (Ruling)
- Ruling: tur 2 düzeltmeleri tek commit setinde toplandı — `.claude/rules/routing.md` "fix rounds" — gate'ler en fazla 2 tur çalıştı — fazladan tur maliyeti.
- Ruling: LOW ve INFO bulgular `docs/kanit/0034-folds.md` içinde; kabul edilen artık risk olarak kayıtlı — CLAUDE.md "Folds after signature" — yanlışsa spec değişir ve yeniden imza gerekir.

## Varsayımlar
- Assumption (Type 3): CI süresi ölçüldü: 10 dk 14 sn, sınır 20 dk. Önceki "yerel tam check 18 dk" varsayımının yerini aldı.

## Masa (desk)
2026-12-20 salt okunur sorguda TabTab'de 0034 için teslim ya da soru kaydı bulunmadı; bu dosya kayıttır.
