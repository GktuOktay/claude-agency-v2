# 0034 AppSec raporu — teslim kapısı, tur 1

AppSec raporu: spec 0034 guard follow-ups | Durak: B (kod) | Base: 2793c9f | Head: 60ff977186d5825e807cb18177da37f1240e24fc (dal spec/0034-guard-followups)
İncelenen fark: `git diff 2793c9f..60ff977 -- harness/guard.js .github/workflows/check.yml`
Özet: CRITICAL 0 · HIGH 0 · MEDIUM 1 · LOW 3 · INFO 2
Karar: FAIL. S-62 (MEDIUM) bir düzeltme turu gerektiriyor. Değişiklik `harness/` altında olduğu için LOW ve INFO bulguları da açık sayılır.

## Yöntem
Guard, head'deki (60ff977) ve base'deki (2793c9f) ayrık çalışma ağaçlarından JSON girdiyle çalıştırıldı. Aynı girdi iki sürüme verildi. `gh` için argümanlarını kaydeden bir stub kullanıldı. Gerçek push, merge ya da kimlik bilgili `gh` çağrısı yapılmadı. Kabuk davranışı yalnız `echo` gövdeleriyle, bash 3.2 ve zsh 5.9 üzerinde `sh -c 'eval "$1"'` biçiminde denendi.

## Bulgular

### S-62 [MEDIUM] Zincirlenmiş `eval` ve `foreach` guard'ı dakikalarca kilitliyor (gerileme)
- Yer: `harness/guard.js:1161` (scriptsOf, eval dalı), `:1163` (foreach dalı), `:1199-1202` (judgeList, 3 seviyeli okuma).
- Neden: bir segmentteki her tırnaksız `eval` sözcüğü, kalan sözcüklerin hepsini ayrı bir script metni olarak ekliyor. Her metin bir sonraki seviyede aynı biçimde çoğalıyor. 3 seviyede maliyet yaklaşık N^4. `git submodule foreach` zinciri de aynı biçimde büyüyor.
- Kanıt (auto mod, feat dalı):
- `"eval "×300 + "true; git push origin main"` (1526 bayt): base 67 ms, head 90.943 ms (sonuç ask).
- `"eval "×200 + "true"`: base 47 ms, head 15.977 ms.
- `"eval "×800 + "true"` (4 KB): head 120 sn içinde bitmedi.
- `"git submodule foreach "×150 + "true"` (3,3 KB): base 54 ms, head 90.091 ms.
- Aynı zincir ×300 ve sonunda `git push origin main`: head 120 sn içinde bitmedi.
- Etki: 1,5 KB'lık bir komut oturumu bir buçuk dakika bekletiyor. Birkaç KB'lık bir komut, hook zaman sınırını büyük olasılıkla aşıyor. Claude Code zaman aşımına uğrayan bir hook'u engellemeyen hata sayarsa komut guard kararı olmadan çalışır (push, merge, silme dahil). Bu davranış bu turda doğrulanmadı. Doğrulanırsa bulgu HIGH olur.
- Öneri: segment başına yalnız ilk `eval`, shell ya da `foreach` script'i alınsın (sonrakiler zaten onun metninin içinde). Script metinleri seviye başına tekilleştirilsin. Bir guard çağrısındaki toplam script okuması 32 gibi bir sınırla tutulsun; sınır aşılırsa mevcut bir metinle sorulsun (yeni metin yok, REQ-10). Test: `"eval "×300 + "true; git push origin main"` 2 sn altında ask; foreach zinciri ×300 aynı şekilde.

### S-63 [LOW] zsh `((` sınırını ararken tırnağı tanımıyor; heredoc gövdesi sessiz çalışıyor
- Yer: `guard.js:476` (`closers`), `:513` (`isArith`).
- Kanıt: `((x '));' ) <<E⏎'⏎git push origin main⏎E⏎) # '` girdisi head'de ve base'de izin alıyor (default ve auto). zsh ise `'))'` içindeki `))` karakterini aritmetiğin sonu sayıyor ve gövde satırını komut olarak çalıştırıyor (echo gövdesiyle PWN-RAN çıktısı görüldü). bash 3.2 tırnağı tanıyor ve çalıştırmıyor. Aynı sonuç `"));"` ve `$'));'` biçimlerinde de var.
- Gerileme değil (base de sessiz). Ama S-43 ve S-46 b, c ile aynı sınıf ve Bash aracının kabuğu zsh.
- Öneri: `((` için tırnağı yok sayan ikinci bir eşleme hesaplansın. İki eşleme farklı karar verirse `bad` işaretlensin ve düz okuma (flat) yapılsın; düz okumada `<<` heredoc açmaz ve push görünür. Test satırı: yukarıdaki girdi ask döndürsün.

### S-64 [LOW] Script metnindeki `git checkout`/`git switch` geri alınıyor; ardından gelen push sessiz
- Yer: `guard.js:1202` (script sonrasında `st` geri yükleniyor). Uygulama §7.3'ü izliyor; kural metninin kendisi hatalı.
- Kanıt (feat dalı, head ve base ikisi de izin veriyor):
- `bash -ce 'git checkout main' && git push`
- `bash -euo pipefail -c 'git checkout main' && git push`
- `bash <<<'git switch main'; git push`
- `zsh -o pipefail -c 'git checkout -q main'; git push origin HEAD`
- Karşılaştırma: `bash -c 'git checkout main' && git push` düz okuma sayesinde soruyor.
- Etki: `git checkout` kabuk durumunu değil, deponun HEAD'ini değiştirir. Bu yüzden sonraki çıplak push `main`'i iter. REQ-8'in "`bash -c` gibi değerlendir" sözü bu biçimlerde tutmuyor.
- Öneri: foreach dışındaki bir script `st`'yi değiştirdiyse geri yükleme yerine `st = { b: null, touched: true }` (dal bilinmiyor) yapılsın. Böylece çıplak push ve HEAD push'u sorar. AC-7'deki `bash -c 'cd ../o && git checkout dev' && git push` satırı da sormaya devam eder. Bu düzeltme imzalı §7.3'ü değiştirir; delta plan ve yeniden imza gerekir.

### S-65 [LOW] `git submodule foreach` içindeki `gh pr merge` yanlış depoda sorgulanıyor
- Yer: `guard.js:1142`. `ghRules`, `foreign` sayacını okumuyor; REQ-12 yalnız push'u kapsıyor.
- Kanıt (stub `gh`, override yok):
- `git submodule foreach 'gh pr merge 5'`: sorgular süper projede `pr view 5` olarak koşuyor.
- Taban `test` ve yeşil CI: izin.
- Taban `test` ve kırmızı CI: ret.
- Gerçekte merge her alt modülün kendi deposunda yapılır. Base'te bu komut hiç okunmuyordu (izin).
- Öneri: `foreign > 0` iken `gh pr merge` adı verilmiş başka bir depo sayılsın. Mevcut `-R ile adı verilen depoda PR birleştirme.` metniyle sorulsun ve sorgu çalışmasın.

### S-66 [INFO] 3 seviyeden derin script metni sessiz
- Kanıt: `bash <<A⏎bash <<B⏎bash <<C⏎bash <<D⏎git push origin main⏎D⏎C⏎B⏎A` girdisi izin alıyor (3 seviyede ask). Dört kat iç içe `<<<` de sessiz.
- Spec "daha derini yalnız düz okuma" diyor, ama heredoc ve `<<<` için düz okuma yok.
- Aynı kümede (base'te de sessiz): `bash $X -c '…'` (çalışma zamanı seçeneği) ve `fish -c '…'` (kabuk listesinde yok).
- Öneri: G-43 satırına yazılsın. 3. seviyede kalan script metni ya ask'e ya da düz okumaya bağlansın.

### S-67 [INFO] §13.9 `GH_HOST` gevşemesini açıkça saymıyor
- Kanıt (stub, kırmızı CI, override yok): `GH_HOST=ghe.com gh pr merge 5`, `export GH_HOST=ghe.com; gh pr merge 5` ve `GH_REPO=ghe.com/o/r gh pr merge 5` base'te ret, head'de soru.
- §7.2 ve REQ-9 bunu ima ediyor (GH_REPO, `-R` gibi okunuyor), ama §13.9 yalnız `-R`, PR URL'si ve geç sorguyu sayıyor.
- Öneri: folds ve teslim kaydına bu satır eklensin.

## Beyan edilen ve gerçekleşen gevşemeler
- Test setindeki 506 komut (`run $F/$M '…'` satırları ve i4 blokları) feat ve main depolarında, CI override'sız, kırmızı ve yeşil ayarlarda base ve head ile çalıştırıldı (1620 koşu). Tek gevşeme AC-1'deki no-opinion satırı: `((cat) <<'E'⏎plain git push origin main⏎E⏎)` soruydu, izin oldu. Beyan edilmiş.
- `git submodule foreach git checkout main; git push`: soruydu, izin oldu. §7.3'te beyan edilmiş; davranış doğru, çünkü süper projenin dalı değişmiyor.
- Kırmızı CI'da retten soruya geçenler (stub ile doğrulandı): `-R ghe.com/o/r`, `https://ghe.com/o/r/pull/5`, `GH_REPO`/`GH_HOST` başka host, geç kontrol sorgusu. §13.9 bunları kapsıyor; GH_HOST için bkz. S-67.
- Sıkılaşmalar: `gh pr merge 5 -R` kırmızı CI'da artık ret (AC-9). Yeni script biçimleri, `GH_REPO` ve `GH_HOST` ön ekleri (alt segment, `env`, `command`, `nice`, `declare -x`, `typeset -x`, `set -a` dahil) soruyor.

## Kapanış kontrolü (iddia edilen bulgular)
- S-43 ve AC-1 biçimleri soruyor. Bitişik olmayan çift sessiz kalıyor, bash ile uyumlu. Kalan zsh farkı: S-63.
- S-39 kalanı, S-41, S-42 (`gh` seçenekleri, `bash -c` tırnaklı boşluk), O-2 biçimleri (`-euo`, `-ce`, `-`, `/dev/stdin`, `0<<`, `+o`), O-4 (geç `symbolic-ref`), O-5, `GH_REPO`, `GH_HOST` kapatılmış görünüyor.
- `gh` sorgu süresi: 10 sn ortak sınır, sorgu başına en çok 5 sn, SIGKILL. Uyuyan kontrol sorgusu 5 sn'de soruya bağlanıyor.
- CI zaman sınırı: `check.yml` içinde tek satır değişiyor, 10 → 20 dakika. AC-13 ile uyumlu.

## Çökme ve takılma
- 1.500 rastgele simge karışımıyla fuzz yapıldı: istisna 0, 2 sn üstü koşu 0.
- 20.000 `((`: 109 ms. 20.000 `((a) )`: 214 ms. `closers` doğrusal çalışıyor.
- Takılma: yalnız S-62.

## Taranmayanlar ve doğrulanmayanlar
- Claude Code hook zaman aşımının engelleyici mi engellemeyen mi olduğu doğrulanmadı (S-62'nin önemi buna bağlı).
- bash 5 denenmedi; yalnız bash 3.2 ve zsh 5.9.
- Gerçek `gh` ve GitHub denenmedi; yalnız stub.
- `ghLook` içindeki SIGKILL'in, pipe'ı açık tutan bir alt-alt süreç varken yine dönüp dönmediği doğrulanmadı.
- `harness/bin/check` ve CI koşusu bu raporun kapsamında değil (QA).
- Bağımlılık taraması: yeni bağımlılık yok, uygulanmaz.
- Gizli bilgi taraması: farkta anahtar veya token yok (fark okundu).

## Accepted
Yok. Bu turda hiçbir bulgu kalan risk olarak kabul edilmedi.
