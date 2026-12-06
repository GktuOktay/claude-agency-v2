# Spec 0025 teslim notu

Spec: 0025, tabtab init list_projects binding düzeltmesi (imza sha12 92d6859163c7, spec değiştirilmedi).

## Commitler

- 8415e5a `test(0025): strict list_projects fake, items fixture, init cases`
- 113fa03 `fix(0025): init sends {} to list_projects, reads items[].code, fails closed`

## Rulings ve Assumptions

- Ruling: Mühendislik işi ana checkout'ta değil bu worktree'de yapıldı. G-14, spec 0022 ile kapandığı için imza worktree'den de görülebiliyor. Maliyet: yanlışsa işin ana checkout'ta yeniden yapılması gerekir.
- Ruling (yönlendirme sapması, CEO'nun tercihi): `harness/bin/desk/tabtab.js` düzenlemelerini ana oturum yaptı, Manual modda CEO diyaloglarıyla onaylanarak. Sebep: subagent'lar auto modda çalışır ve kapı bu dosyaya yazan düzenlemeleri reddeder.
- Ruling: Test sürücüleri `ttyOpen` modül seçeneğini kullanır.
- Ruling: AC-6b, geçici project.yml içinde kod DEM -> DIM olarak geçici yeniden yazılarak çalıştırıldı.
- Ruling: `tabtab.js` içindeki bir yorum yeniden ifade edildi, çünkü AC-6 grep'i o yorumla eşleşiyordu. Davranış değişmedi.

## Takip için bulgular

- (a) Ana checkout aynı anda yalnız bir aktif spec taşıyabiliyor. Worktree'deki ikinci imzalı spec, kod sınıfı yollar için imzasız görünüyor.
- (b) Oturum izin modu Manual'dan kendiliğinden auto'ya döndü.
- (c) Kapılı bir düzenleme, Manual modda bile subagent'a devredilemiyor.

## Çalıştırılan komutlar ve sonuçları

Ana oturum tarafından mevcut ağaçta doğrulandı:

- `node harness/test/fixtures/desk/tabtab.test.js` -> `desk-tabtab: 117 passed, 0 failed`
- `git diff -U0 harness/test/fixtures/desk/tabtab.test.js | grep -c '^-[^-]'` -> `0` (test dosyasından satır silinmedi)
- `harness/bin/check --fast` -> `CHECK GREEN (fast)` (log: /private/tmp/claude-501/s/124691127377/scratchpad/check2.log)

Push yapılmadı.
