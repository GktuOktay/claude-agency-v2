# Spec 0030 teslim kaydı: python-engineer birimi

Durum: teslim edildi, 2026-12-13.

## Teslim yolu
- PR #81, `spec/0030-python-engineer` -> `dev`, birleştirme `bbdd8a9`.
- PR #82, `dev` -> `test`, birleştirme `2824bd0`.
- PR #83, `test` -> `main`, CEO birleştirdi, `ebe6a0f`. `main` ağacı `test` ile aynı.

## Doğrulama
- QA ve iç denetim `45204398e622e25de91657896a09f983b5e76710` üzerinde yapıldı; sonraki commit yalnız `docs/kanit/0030-*` dosyalarına dokunur. QA: `docs/kanit/0030-qa.md`. İç denetim: şartlı geçti; tek şart (IA-1) `876e84a` ile kapandı (`docs/kanit/0030-folds.md`).
- CI: PR #81 ilk denemede yeşil. PR #82'de koşu 49115733763 bir kez, PR #83'te koşu 49117501221 iki kez kırmızı çıktı; üçünde de tek hata `CB-5 two parallel runs` idi. Testte değişiklik yapılmadan yeniden çalıştırıldı ve ikisi de yeşil oldu.

## Açık kalanlar
- F-1 LOW: `python` yığınının `python-engineer` birimini açtığını doğrudan sınayan test yok; `harness/test/agency.sh` dosyasını açan bir sonraki imzalı spec ekler.
- `CB-5` ve `tool-watch.sh:685` (50 ms p95) aralıklı kırılıyor; bu teslimden kaynaklanmıyor. `CB-5` düzeltmesi spec 0032'de; `:685` hiçbir spec'in kapsamında değil.

## Varsayımlar ve sapmalar
- Spec uygulama sırasında bir kez yeniden imzalandı: `detector.test.js:91` sayısı spec'te eksikti (`docs/kanit/0030-delta.md`).
- AC-14'ün istediği yeşil hızlı kontrolü QA değil ana oturum ölçtü (`docs/kanit/0030-qa.md`, ek).
