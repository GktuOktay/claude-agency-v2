# 0034 AppSec raporu — teslim kapısı, tur 2 (son)

AppSec raporu: spec 0034 guard follow-ups | Durak: B (kod) | Base: 2793c9f | Tur 1 head: 60ff977 | Head: 79912638d27206d33cac5a55adaeef9a757de88b (dal spec/0034-guard-followups)
İncelenen fark: `git diff 60ff977..7991263 -- harness/guard.js harness/test/guard.sh harness/README.md`; bağlayıcı fold'lar: `docs/kanit/0034-folds.md`.
Özet: CRITICAL 0 · HIGH 0 · MEDIUM 0 · LOW 3 · INFO 1 (yeni; S-68 – S-71)
Karar: PASS (açık HIGH+ ya da MEDIUM yok). Değişiklik `harness/` altında olduğu için aşağıdaki LOW ve INFO bulguları kabul edilmiş olsa da açık sayılır (istisna 1 uygulanmaz). Spec 0034'te kalan risk olarak kaydedilen LOW sayısı 4'tür (S-64, S-68, S-69, S-70). Kabul edilmiş LOW'lar açık sayılırsa "3'ten fazla açık LOW" kuralı devreye girer ve dosya CEO'ya gider.

## Yöntem
Guard, head'deki (7991263), tur 1 head'indeki (60ff977) ve base'deki (2793c9f) ayrık çalışma ağaçlarından JSON girdiyle çalıştırıldı. `gh` için argümanlarını kaydeden bir stub kullanıldı. Gerçek push, merge ya da kimlik bilgili `gh` çağrısı yapılmadı. zsh 5.9 ve bash 3.2'de yalnız `echo` gövdeleri, `sh -c 'eval "$1"'` biçiminde çalıştırıldı.

## Tur 1 bulgularının kapanışı
- S-62 kapandı. Ölçümler auto modda (sıra: base / 60ff977 / head):
  - `eval` ×300 + push: 67 ms / zaman aşımı (30 sn) / 81 ms, ask.
  - `eval` ×800 + push: 73 ms / zaman aşımı / 83 ms, ask.
  - `eval` ×5000 + push: 89 ms / zaman aşımı / 104 ms, ask.
  - foreach ×300 + push: 82 ms / zaman aşımı / 139 ms, ask.
  - foreach ×3000 (66 KB), sonda push: 776 ms ve allow / zaman aşımı / 2.586 ms ve ask.
  - eval ve foreach dönüşümlü ×2000: 769 ms / zaman aşımı / 1.869 ms.
  - Komut başına ilk script kuralı 21 atlatma denemesinde tuttu: tırnaklı `"eval"` ya da `\eval` ile kırılan zincir, dönüşümlü eval/foreach, `&`, `x=(…)`, `|`, `||`, `{ }`, `bash -c` içindeki eval. Hepsi 60ff977'de olduğu gibi ask.
  - Tekilleştirme anahtarı dal durumunu (araya `git checkout main` girince ask), foreign durumunu ve GH atamalarını ayırt ediyor.
  - 32 okuma sınırı aşılınca çağrı soruyor: 33 farklı metinden sonra gelen `rm -rf` ve `npm publish` ask.
  - Yeni kodda bir süre sorunu çıktı: S-69.
- S-63 üst düzeyde kapandı. Fold'daki üç biçim ve 20 ek biçim ask: `<<-E`, `<<'E'`, `0<<E`, `&&`, iki heredoc, iç içe `((`. Ters bölü, `${…}`, ters tırnak ve `$(…)` biçimlerinde zsh gövdeyi çalıştırmıyor. Script metni içinde kalan boşluk: S-68.
- S-65 kapandı. `git submodule foreach 'gh pr merge 5'` yeşil ve kırmızı CI'da `-R ile adı verilen depoda PR birleştirme.` metniyle soruyor; stub günlüğünde 0 `gh` çağrısı var.

## Bulgular

### S-68 [LOW] S-63 düzeltmesi zsh'e verilen script metnine ulaşmıyor
- Yer: `harness/guard.js:1232` (script metni `shLex` ile okunuyor, `zq` sonucu kullanılmıyor). `:1247` yalnız üst düzeyin `lexed.zq` değerini okuyor.
- Kanıt: aşağıdaki girdiler base'de ve head'de allow alıyor. Gerçek zsh gizli satırı çalıştırıyor (`echo` gövdesiyle PWN-RAN görüldü).
  - `zsh <<'X'⏎((x '));' ) <<E⏎'⏎git push origin main⏎E⏎) # '⏎X`
  - Aynı gövde `zsh <<X`, `zsh -s <<'X'` ve `zsh - <<'X'` ile (`"));"` biçimi dahil).
  - `zsh <<<"((x '));' ) <<E⏎'⏎git push origin main⏎E⏎) # '"`
- `eval "…"` ve `zsh -c "…"` biçimleri düz okuma sayesinde soruyor.
- Gerileme değil. S-63 ile aynı sınıf.
- Öneri: script metninin `shLex` sonucunda `zq` varsa metin bir kez de düz okunsun (`flatRead++`, `shLex(flatText(sc.text), true, true)`). Yukarıdaki beş biçim için test satırı eklensin.

### S-69 [LOW] Tekilleştirme anahtarı ikinci dereceden büyüyor (düzeltme turunda gelen gerileme)
- Yer: `harness/guard.js:1227`. `JSON.stringify([level, …, st, ghAsg, sc.text])` her script metni için bütün `ghAsg` dizisini seri hale getiriyor. Bu, `:1229`'daki sınır kontrolünden önce yapılıyor.
- Kanıt (auto mod, girdi `GH_REPO=o/r; ` ×N ve ardından farklı `sh -c i; ` ×N, sonda push):
  - N=1500 (36 KB): 60ff977 133 ms, head 3.134 ms.
  - N=3000 (74 KB): 243 ms ve 12.556 ms.
  - N=4500 (111 KB): 352 ms ve 26.680 ms.
  - `export GH_REPO=o/r; ` ×3000 + farklı `bash -c` ×3000 (122 KB): base 158 ms, 60ff977 211 ms, head 14.131 ms.
  - Sonuç her zaman ask.
- Etki: S-62 sınıfında, guard'ı bekleten bir girdi. Kestirime göre 60 saniyeye yaklaşık 170 KB'lık özel bir komutla ulaşılıyor; S-62'deki 1,5 KB'ın yaklaşık 100 katı. Kazayla oluşması beklenmez.
- Öneri: anahtara `ghAsg` yerine, `ghAsg` her değiştiğinde artan bir sayaç konsun. Test: 3000 atama ve 3000 farklı metin 2 saniyenin altında ask.

### S-70 [LOW] Komut yerindeki tırnaklı `eval` sessiz
- Yer: `harness/guard.js:1171` (`b === "eval" && !w.q`).
- Kanıt: `"eval" 'git push origin main'`, `'eval' 'git push origin main'` ve `e\val 'git push origin main'` girdileri base'de, 60ff977'de ve head'de allow alıyor. bash bu biçimi çalıştırıyor: `bash -c '"eval" "echo RAN-QE"'` çıktısı RAN-QE.
- Aynı yerdeki tırnaklı `"bash" -c` ve `"git" submodule foreach` artık soruyor; tutarsızlık eval'de kalıyor.
- Gerileme değil.
- Öneri: tırnaklı `eval`, shell sözcükleri gibi okunsun (`w.q && !atCommand(ws, i)` ise atla, değilse oku). Test satırı eklensin.

### S-71 [INFO] S-65 kırmızı CI'da retten soruya geçiriyor; §13.9 bunu saymıyor
- Kanıt: test seti girdileri, kırmızı CI. `git submodule foreach gh pr merge 5` ve `bash -c 'git submodule foreach "gh pr merge 5"'` base'de ret, head'de soru. Tırnaklı biçim 60ff977'de de retti.
- S-65 fold'u bunu açıkça yazıyor ("asks on a green and on a red CI base"). §13.9 ise saymıyor.
- Öneri: S-67 gibi teslim kaydına bir satır eklensin. Kod değişikliği gerekmez.

## Beyan edilen ve gerçekleşen gevşemeler
- Test setinin 513 komutu (`run $F/$M '…'` satırları ve heredoc blokları) feat ve main depolarında, default modda koşuldu. Ayarlar: CI override'sız, kırmızı ve yeşil. Toplam 1.646 koşu.
  - Base → head: AC-1'deki no-opinion satırı (beyan edilmiş) ve S-71 (fold S-65'te beyan edilmiş).
  - 60ff977 → head: yalnız fold S-65'teki üç biçim, iki depoda, kırmızı CI'da retten soruya.
  - Sorudan ya da retten izne geçen başka bir girdi yok.
- Sıkılaşma: foreach ×3000 ve sonda push base'de allow, head'de ask.

## Çökme ve takılma
- Fuzz 2 × 1.500 rastgele simge karışımı: istisna 0, 2 saniyeyi aşan koşu 0.
- Doğrusal kalanlar: `((` ×20.000 73 ms, `((a) )` ×20.000 186 ms, tırnak görmeyen ikinci eşleme `((x '));' )` ×5000 128 ms, ters tırnak içinde `((` ×3000 96 ms.
- Takılma: yalnız S-69.

## Taranmayanlar ve doğrulanmayanlar
- 32 okuma sınırı aşıldıktan sonra script metnindeki kırmızı CI `gh pr merge` için retin soruya dönüp dönmediği doğrulanmadı. Bu vaka satırlarını yazan komut ana makine guard'ınca reddedildi ve etrafından dolaşılmadı.
- Claude Code hook zaman aşımının komutu engelleyip engellemediği doğrulanmadı (`settings.json` içinde zaman sınırı yok).
- bash 5 ve gerçek `gh` denenmedi.
- `harness/bin/check` ve CI koşusu bu raporun kapsamında değil (QA).
- Bağımlılık taraması: yeni bağımlılık yok, uygulanmaz. Gizli bilgi taraması: farkta anahtar ya da token yok.

## Accepted
Bu son turdan sonra kod kaydı yapılamaz. Aşağıdakiler kalan risk olarak kabul edilir ve sonraki guard spec'ine taşınır. `harness/` kuralı gereği istisna 1 için hepsi açık sayılır.
- Accepted: S-68
- Accepted: S-69
- Accepted: S-70
- Accepted: S-71
