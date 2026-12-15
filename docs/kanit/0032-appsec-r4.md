# Spec 0032 AppSec raporu, 4. tur (imzadan sonraki 2. ve son tur)

AppSec raporu: spec 0032, 3. tur düzeltmeleri | Durak: B (kod) | Baş: 6fa0b7c3dee7e59c7e991c3e763440f47bff6d33 | Taban: b515d20, önceki baş: 51baafa
Özet: CRITICAL 0 · HIGH 0 · MEDIUM 0 · LOW 3 açık (S-39'un kalanı, S-41, S-43) · INFO 2 açık (S-36, S-42)
Karar: Güvenlik kapısı için GEÇER. Açık HIGH ya da MEDIUM yok. Açık LOW sayısı 3, yani "3'ten fazla" sınırını aşmıyor. Teslim `harness/` dosyalarını değiştirdiği için açık ya da kabul edilmiş LOW ve INFO bulguları açık sayılır. Bu yüzden `main` birleştirmesi CEO'ya gider.

## Yöntem
- İncelenen fark: `git diff 51baafa..6fa0b7c -- harness` (`guard.js` +21/-22, `test/guard.sh` +64). `harness/test` altında silinen satır yok.
- Temiz worktree başta. `harness/guard.js` SHA-1 değerleri: 6fa0b7c 07ad75f…, 51baafa 82ce0f2…, b515d20 de6980a…. Oturum karalama alanındaki eski kopyalar bu değerlerle eşleşiyor.
- Mühendisin bıraktığı fark taraması (5.499 komut x 3 yapılandırma): Taramanın "şimdiki" guard'ı 15:46:43'te yazıldı, tarama 15:46:50'de başladı. Bu dosyanın içeriği bugün 6fa0b7c ile aynı (hash 07ad75f…). Zayıflayan 158 satırın hepsi 6fa0b7c üzerinde yeniden koşturuldu ve 158'i de aynı sonucu verdi.
- Kendi denemelerim: 75 elle yazılmış değişken, 2 yapılandırmada ve 2 guard ile denendi (b515d20 ve baş). Değişkenlerin bir kısmı 3 guard ile de denendi. Ayrıca süre ve bozuk girdi denemeleri yapıldı.
- Kabuk davranışı yalnız zararsız `echo` betikleriyle doğrulandı (bash 3.2, zsh).
- İncelenen komutların hiçbiri çalıştırılmadı. Gerçek `gh`, ağ ya da anahtar kullanılmadı.

## Soru 1: S-37 ile S-40 kapandı mı?
- **S-37 [MEDIUM]: kapandı.** `guard.js:508`: `{` artık yalnız `ext` okumasında iç içe sayılıyor. Olağan okumada `}` dalına `bd` 0 iken hiç girilmiyor, yani olağan okuma b515d20 ile aynı.
  - `guard.sh`'taki 10 satır iki modda soruyor.
  - Benim denediğim değişkenler, b515d20 ask -> baş ask: `{ N=${L/{/x}; <P>; }`, `{ N=${L//\{/}; <P>; }`, `echo "${B:-{}"; { <P>; }`, `{ N=${A:-${B:-{}}; <P>; }`, `{ N=${L%%{*}; gh pr merge 5; }`. Sonuncusu kırmızı CI'da her iki sürümde de ret.
- **S-38 [LOW]: kapandı.** `guard.js:582`: aralığı artık okuyucu buluyor. Tırnak, yorum, heredoc gövdesi, `$(...)`, ters tırnak ya da `${X:-((}` içindeki `((` aralık açmıyor.
  - Bu biçimlerin her biri ile, ayrıca `\(\(` ve `[[ =~ ((x|y)z) ]]` ile yazılan gizleme satırları ask -> ask.
  - Fark taramasında 51baafa'ya göre zayıflayan 117 satırın 117'si b515d20 ile aynı sonucu veriyor. Hepsi S-38'in kaldırdığı yanlış sorular, gevşeme değil.
  - Önceki S-35 açığı da yeni bulunanlar: `f(){ (( a = 1 << 2 )); }`, `(( a = 1 << 2⏎))` ve `case … a) (( y = 1 << 3 ));;`, arkalarından gelen `<P>⏎cat <<E⏎2⏎E` ile birlikte. b515d20'de sessiz, başta ask.
- **S-39 [LOW]: boş değer kısmı kapandı.** `guard.js:1011-1014`. Bir kontrol kırmızıyken ret veren yazımlar: `-R ''`, `-R ""`, `--repo=`, `--repo ''`, `--repo=""`, `-sR=`, `-sR ""`. Sahte `gh` ile yapılan sorgularda `--repo` geçmiyor (suite r3 stub).
  - Kalan kısım imzalı metindir (§7.4 "A missing or run-time value: no lookup, ask"). Aşağıda kalan risk olarak yazıldı.
- **S-40 [LOW]: kapandı.** `guard.js:997-1005`. Aşağıdakilerin hepsi yeşilde ask, kırmızıda ret:
  - `-sR o/r`, `-dRo/r`, `-sdRo/r`, `-rR o/r`, `-dsR=o/r`, `-R=o/r`, `"-sR" o/r`, `-s"R" o/r`
  - alt komuttan önce: `gh pr -sR o/r merge 5`, `gh pr -R=o/r merge 5`, `gh -sR o/r pr merge 5` (b515d20'de kırmızıda bile sessizdi)
  - `-R=o/r` sorgusu artık `--repo=o/r` (suite: `--repo==` sayısı 0).
  - `t b F A` kümeyi bitiriyor: `-tR`, `-bxR y` ve `-FR x` değer sayılıyor, sonuç b515d20 ile aynı (yeşilde sessiz, kırmızıda ret).

## Soru 2: b515d20'ye göre gevşeme
Fark taramasında b515d20'ye göre zayıflayan 41 satırın sınıflandırması:
- 41/41 imzalı davranış. Hepsi `feat/red/auto` yapılandırmasında ve hepsinde deny -> ask.
- Değer ya eksik (`-R` sonda, `-R o/r -R`, `-t -R`, `-s -t -R`) ya da çalışma anında oluşuyor (`-R "$X"`).
- An.js'in "other" diye ayırdığı 6 satır da aynı sınıfta: `-R` satırın sonunda duruyor, ardından yeni satır ya da `; }` geliyor.
- Kaldırılmış yanlış soru ya da gerçek gevşeme: 0.

Kendi denemelerimde aynı sınıftan ek satırlar çıktı: `-sR` (sonda), `-mdR "$X"`, `--subject -R`, `-b -R`. Sonuç deny -> ask. Bunlar S-39'un kalanına dahil.

Dar konularda sonuçlar:
- `$(...)`'ın içinde derinlik: `(( x = $(cat <<\E…) ))` ask. İç listenin kendi `arBase` değeri var, bash ile uyumlu.
- `case`, `( (`, fonksiyon, `for ((…;…;…))`, `((` içinde `;` ya da yeni satır: hepsi ask ya da b515d20 ile aynı.
- Kapanmayan `((`: sonraki komutlar ask olarak kalıyor (`((` x 20.000 -> ask).
- `((` arkasındaki yorum ve `comments=false` ile ikinci okuma (`(( #x ))`, `(( x = 1 )) # ((`): ask. `cEnd` yorum satırındaki `((` için aralık açmıyor. İkinci okumada yorum gövdesi boşluklanmadığı için orada da açılmıyor.
- `gh` kümeleri, `pr` dışındaki alt komutlar:
  - `release create -dR`, `release -dR o/r create`, `issue delete -yR`, `workflow run -rR`, `secret set -bR`, `api -XR DELETE`, `-aR api -X DELETE`: hepsi ask, b515d20'de de ask.
  - `gh -dR o/r release create v1` ve `gh issue -yR o/r delete 5`: sessiz -> ask, yani sıkılaştı.
  - `gh repo -yR delete x`, `gh -R release create v1`, `gh -xR release create v1`: iki sürümde de sessiz. Bu biçimlerde `R` alt komut adını değer olarak yutuyor; `gh` de bunları geçersiz sayar (S-42 sınıfı). Gevşeme yok.

### S-43 [LOW] `((` ile başlayan iç içe alt kabuk, içindeki heredoc'u açmıyor
- Yer: `harness/guard.js:582` (`arBase = depth`), `:584`, `:593` (`shift = arBase !== null`).
- b515d20'ye göre gerileme. 51baafa'da da vardı. Bu turda yeni değil, 3. turda gözden kaçmış.
- Neden: `((cat) <<\E` ya da `((cd a; ls); cat <<\E` biçiminde `((` hiç `))` ile kapanmıyor. Guard onu aritmetik sayıyor, heredoc açmıyor ve gövdeyi komut olarak okuyor. Gövdedeki tek tırnak sonraki satırları tırnak içine alıyor.
- Kabuk davranışı: bash 3.2 ve zsh bu yazımı iç içe alt kabuk olarak çalıştırıyor. Doğrulama zararsız bir betikle yapıldı: `((cat) <<\E⏎it's⏎E⏎)⏎echo REACHED⏎echo 'x'` çıktısı `it's`, `REACHED`, `x`.
- Tekrar üretme (`feat/x`, auto). Sıra b515d20 / 51baafa / 6fa0b7c:
  - `((cat) <<\E⏎it's⏎E⏎)⏎git push origin main # don't` -> ask / sessiz / sessiz
  - `((cd a; ls); cat <<\E⏎it's⏎E⏎)⏎git push origin main⏎cat <<\E⏎don't⏎E` -> ask / sessiz / sessiz
  - `((cat) <<\E⏎it's⏎E⏎)⏎git reset --hard # don't` -> ask / sessiz / sessiz
  - `((cat) <<'E F'⏎it's⏎E F⏎)⏎git push origin main # don't` -> ask / sessiz / sessiz
- Etkilenmeyenler: `<<E`, `<<"E"` ve `<<'E'`. İkinci heredoc okuması bunları yakalıyor. Ayrıca `( (cat) …`, `x=$((cat) …)` ve tırnakları dengesiz olup okuması bozulan metinler de etkilenmiyor.
- Ters yönde yanlış soru: `((cat) <<'E'⏎plain git push origin main⏎E⏎)` -> sessiz / ask / ask.
- Spec: §7.4'teki "without a closing `))` the rest of the text counts as inside" cümlesi bu davranışı doğrudan getiriyor. Davranış imzalı metne uyuyor.
- Derece LOW. Etki S-37 ile aynı: sorulmadan `main`'e push ya da sert reset. Olasılık çok düşük, çünkü dört koşul birlikte gerekiyor:
  1. `((` ile başlayan alt kabuk yazımı (seyrek ve okunması zor),
  2. `\E` ya da boşluklu bir bitiş sözcüğü,
  3. gövdede tek tırnak,
  4. sonrasında ikinci bir tek tırnak.
- Düzeltme (yalnız soru ekler): `((` yalnız bitişik `))` ile kapandığında aritmetik sayılsın. Kapanmazsa metin bir kez daha, heredoc'lar açık olarak okunsun; iki okumadan birinin sorması yeter. Yukarıdaki dört satır `guard.sh`'a eklenmeli. Düzeltme denenmedi. Ayrı hızlı spec önerilir, çünkü imzalı cümleye dokunuyor.

## Soru 3: Süre ve bozuk girdi
Tek ölçüm, makine yükü 40-230 arasındaydı. Sıra b515d20 / 51baafa / 6fa0b7c:
- `((` x 20.000: 77 / 75 / 70 ms
- `((a))` x 10.000: 105 / 107 / 109 ms
- `$((` x 1.000: 85 / 93 / 92 ms
- 3.000 satır `(( x << 4 ))`: 873 / 577 / 589 ms (S-36 sınıfı, kötüleşmedi)
- 3.000 satır `# ((`: 51baafa 241 ms, baş 230 ms. b515d20 ölçümü bu sırada makinenin uykuya geçmesiyle bozuldu, sayı kullanılmadı.
- `${a:-{` x 3.000: düz metinde ve `bash -c` içinde iki sürümde de 70-80 ms ve sessiz.
- `gh pr merge 5 -s…(100.000 harf)R o/r`: 101 -> 108 ms, sessiz -> ask.
- `gh pr merge 5` ve ardından 20.000 kez `-sR o/r` (160 KB): 430 -> 1.476 ms, sessiz -> ask. Fazladan süre, artık yapılan sahte sorgulardan ve sorudan geliyor olabilir; neden ölçülmedi. Bulgu değil.
- Bozuk girdi:
  - boş, `{` ve `null`: üç sürümde de ret
  - `[]` ve `command` alanı sayı olan girdi: üç sürümde de sessiz (daha eski durum, aracın üretmediği girdiler)
  - Yeni bir açık kapı yok.

## S-30 ile S-43 arası, bu baştaki durum
| Bulgu | Derece | Durum |
|---|---|---|
| S-30 | MEDIUM | Kapandı (2. tur). Fark taramasında b515d20'ye göre gevşeme yok. |
| S-31 | MEDIUM | Kapandı (2. tur). Aynı kanıt. |
| S-32 | LOW | Kapandı (2. tur). Aynı kanıt. |
| S-33 | LOW | Kapandı (delta, 3. tur). |
| S-34 | LOW | Kapandı (delta, 3. tur). |
| S-35 | LOW | Kapandı (delta, 3. tur). Bu turda okuyucu düzeyinde daha da sıkılaştı. |
| S-36 | INFO | Kalan risk. Değişmedi, sayılar yukarıda. |
| S-37 | MEDIUM | Kapandı. |
| S-38 | LOW | Kapandı. |
| S-39 | LOW | Boş değer kısmı kapandı. Eksik ya da çalışma anında oluşan değer, imzalı metin gereği kalan risk. |
| S-40 | LOW | Kapandı. |
| S-41 | LOW | Kalan risk. Değişmedi; küme yazımları da artık sorguya `--repo=<değer>` ile gidiyor (aynı sınıf). |
| S-42 | INFO | Kalan risk. Değişmedi. |
| S-43 | LOW | Yeni kayıt, 51baafa'dan beri var. Kalan risk, imzalı cümleye bağlı. |

CEO'ya giden: açık MEDIUM yok. `harness/` teslimi kuralı gereği PR yine CEO'ya gider.

## Sınıflandırma
| Sınıf | Bulgular |
|---|---|
| Bu turun getirdiği gerileme | yok |
| b515d20'ye göre gerileme, imzalı metinden | S-39 kalanı, S-43 |
| Bu deltanın getirdiği yeni davranış | S-41 |
| Daha eski | S-36, S-42 |

Accepted: S-36, S-39 (kalan kısım), S-41, S-42, S-43. Kalan risk olarak kabul edilmiştir; `harness/` teslimi olduğu için açık sayılırlar.

Residual: S-36 (INFO) - docs/kanit/0032-appsec-r4.md - kapanmamış `<<` sayısıyla süre karesel artar; 3.000 satır `(( x << 4 ))` yaklaşık 0,6 sn - değişiklik planlanmadı - §7.4 Reading the words
Residual: S-39 (LOW) - docs/kanit/0032-appsec-r4.md - eksik ya da çalışma anında oluşan `-R` değeri, kırmızı CI'da ret yerine sorar (`gh pr merge 5 -R`, `-R "$X"`, `-t -R`, `--subject -R`, `-sR`); imzalı metin - ayrı hızlı spec: değer yoksa sorgu seçeneksiz yapılsın - §7.4 gh with -R
Residual: S-41 (LOW) - docs/kanit/0032-appsec-r4.md - `-R` değeri, CEO cevap vermeden yapılan `gh pr view` sorgusunun sunucusunu seçer (`-R evil.example/o/r`, `-sR evil.example/o/r`) - ayrı hızlı spec: yalnız `OWNER/REPO` ya da `github.com/OWNER/REPO` biçiminde sorgu, sorgulara toplam süre sınırı - §7.4 gh with -R
Residual: S-42 (INFO) - docs/kanit/0032-appsec-r4.md - `bash -c` içinde klasör adında ayırıcılar, alt komuttan önce `-R` dışı seçenek, `(( ))` dışındaki kaydırma (`let`) - README G-42 ve sonraki hızlı spec - §7.4 Reading the words
Residual: S-43 (LOW) - docs/kanit/0032-appsec-r4.md - `((cat) <<\E⏎it's⏎E⏎)⏎git push origin main # don't` sessiz (b515d20 ask) - `((` yalnız bitişik `))` ile kapanırsa aritmetik sayılsın, yoksa heredoc'lar açık olarak bir okuma daha yapılsın; ayrı hızlı spec - §7.4 Reading the words

## Bakılmayanlar
- Kendi rastgele karışım taramam (2.500 komut) makine uykusunda sonuç yazmadan öldü. Bu kapsam yalnız mühendisin 5.499 komutluk taramasına ve 75 elle yazılmış değişkene dayanıyor.
- Fark taramasının 6fa0b7c ile tam yeniden koşusu, yük nedeniyle 8.000/49.491 işte durduruldu. Yerine taramanın yeni guard'ının 6fa0b7c ile aynı olduğu zaman damgası ve hash ile gösterildi, ayrıca zayıflayan 158 satır yeniden koşturuldu.
- `guard.sh`, `check` ve CI tam koşuları QA'nın işi. Koordinatöre göre CI başarılı. Yük altında görülen tek auto hatası (`N=$((1<<4))⏎git push origin feat/x`, beklenen sessiz, gelen ask) daha sıkı yöndedir, güvenlik gevşemesi değil. Büyük olasılıkla Push 6'daki 10 sn sınırı ya da sorgu süresi; QA bakıyor, doğrulanmadı.
- Gerçek `gh` ve sunucu davranışı, Linux, ve bash 3.2 dışındaki bash sürümleri.
- Bağımlılık ve dinamik tarama: yapılmadı; delta bağımlılık eklemiyor.
- Eklenen satırlarda anahtar biçimi ya da ev dizini yolu bulunmadı.
