# Spec 0032 teslim kaydı: harness küçük düzeltmeleri

Durum: teslim edildi, 2026-12-15.

## Teslim yolu
- PR #85, `spec/0032-harness-small-fixes` -> `dev`, taban `4e9719d`, baş `6fa0b7c3dee7e59c7e991c3e763440f47bff6d33`.
- İmza `8552d66d99ac` (delta sonrası yeniden imza, `docs/kanit/0032-delta.md`). İlk imza `b2605a87d4a8`.
- PR #85 `dev` birleştirmesi `41eeba8`.
- PR #86, `dev` -> `test`, birleştirme `50dd723`. `pull_request` koşusu 49494412394 iki kez 10 dakikalık süre sınırında iptal oldu, üçüncüde yeşil.
- PR #87, `test` -> `main`, baş `50dd723`, CI yeşil, CEO birleştirdi: `906b8b2`.
- Açık kalan S-36, S-39 kalanı, S-41, S-42 ve S-43 için takip spec'i 0034.

## Doğrulama
- CI: baş `6fa0b7c` üzerinde `check`, tamamlandı, başarılı.
- QA, baş `6fa0b7c`: S-37 ile S-40 kanıtlandı (iki modda, kodu bozarak doğrulandı). 0 LOW ve üstü, 3 INFO. Rapor: `docs/kanit/0032-qa.md`. Temiz worktree'de tam kontrol: guard.sh 3017/0, policy.sh 1533/0, diğer takımlar 0 hata; yalnız süre ölçümleri düştü (AC-3 muafiyeti, aşağıda).
- AppSec, imzadan sonra iki tur, baş `6fa0b7c`: CRITICAL 0, HIGH 0, MEDIUM 0; açık LOW 3 (S-39 kalanı, S-41, S-43), açık INFO 2 (S-36, S-42). Karar: GEÇER. Raporlar: `docs/kanit/0032-appsec-r1.md` (ilk imza turu), `0032-appsec.md`, `0032-appsec-r3.md` (delta turu 1), `0032-appsec-r4.md` (delta turu 2, son).
- Bulgu geçmişi: S-30, S-31 (MEDIUM) 2. turda; S-33 ile S-35 delta ile; S-37 (MEDIUM, `${...}` içinde `{` sayımı gerilemesi) ile S-38 ile S-40 son turda kapandı. Ayrıntı: `docs/kanit/0032-folds.md`.
- Tur sayımı: yeni imza sayımı yeniden başlattı. Delta tur 1 `51baafa` (QA geçti, AppSec 1 MEDIUM: S-37 gerilemesi). Delta tur 2 `6fa0b7c` (ikisi de geçti). Bu spec için başka kod turu yapılamaz; sonrası ayrı hızlı spec.
- AC-14: `harness/test` altında silinen satır yok (`git diff 51baafa..6fa0b7c -- harness/test`, silinen 0). `grep -cE '^t "' harness/test/guard.sh` = 275.

## 1. tur denetim bulguları (A-1..A-9)
İç denetimin 1. turundaki dokuz bulgunun durumu (`docs/kanit/0032-audit.md` bu eşlemeyi okur):
- A-1 kapandı: imzalı §4 metinleri kodda, testli.
- A-2 kapandı: AC-3 yeniden imzalandı (`docs/kanit/0032-delta.md`).
- A-3 kapandı: `gh -R` seçeneği alt komuttan önce de okunuyor; kalanlar S-39 (kalanı) ve S-41, "Açık kalanlar"da.
- A-4 kapandı: S-33, S-34 ve S-35 delta ile düzeltildi.
- A-5 LOW O-2..O-5: bilerek dışarıda bırakıldı; liste `docs/kanit/0032-delta.md` içinde, takip hızlı spec'ine gider.
- A-6 kapandı: README G-40 ve G-41 eskiydi; `51baafa` README commit'iyle güncellendi.
- A-7 kapandı: QA'daki AC-13 sayıları ve "AC-1 gate/guard consistency" vakası `docs/kanit/0032-qa.md` içinde suite toplamlarıyla düzeltildi.
- A-8 kapandı: teslim kaydı quality-office'ten önce yoktu; bu dosya o kayıt.
- A-9 kapandı: kanıt dosyalarındaki oturum yolları ve "diğer projenin işi" ifadesi düzeltildi (`docs/kanit/0032-appsec.md` ve `docs/kanit/0032-appsec-r1.md` "session scratchpad"; QA "other load").

## Açık kalanlar / CEO'ya
Kalan risk olarak kabul edildi; `harness/` teslimi olduğu için açık sayılır (`docs/kanit/0032-appsec-r4.md`, `docs/kanit/0032-folds.md` "Son tur"):
- S-36 INFO: kapanmamış `<<` sayısıyla süre karesel artar; 3.000 satır `(( x << 4 ))` yaklaşık 0,6 sn. Değişiklik planlanmadı.
- S-39 LOW (kalanı): eksik ya da çalışma anında oluşan `-R` değeri (`-R "$X"`, `-t -R`, `--subject -R`, `-sR`) kırmızı CI'da ret yerine sorar. İmzalı metin gereği.
- S-41 LOW: `-R` değeri, CEO cevap vermeden yapılan `gh pr view` sorgusunun sunucusunu seçer (`-R evil.example/o/r`). Önerilen düzeltme: yalnız `OWNER/REPO` ya da `github.com/OWNER/REPO` biçiminde sorgu; sorgulara toplam süre sınırı.
- S-42 INFO: `bash -c` içinde klasör adında ayırıcılar, alt komuttan önce `-R` dışı seçenek, `(( ))` dışındaki kaydırma (`let`). README G-42.
- S-43 LOW: `((cat) <<\E⏎it's⏎E⏎)⏎git push origin main # don't` sessiz (b515d20 tabanında sorardı). Önerilen düzeltme: `((` yalnız bitişik `))` ile kapanırsa aritmetik sayılsın, kapanmazsa heredoc'lar açık olarak bir okuma daha yapılsın.
- Delta'da "dışarıda kalan" olarak yazılanlar (`docs/kanit/0032-delta.md`): O-2 (`bash <<'E'`, `bash -o pipefail -c "..."`, `git submodule foreach '...'` içi görülmez), O-3 (`GIT_SSH_COMMAND="..." git push origin feat/x` sormaz), O-4 (git sorguları asılırsa `main` üzerinde `git commit` sormaz), O-5 (`bash -c 'git -C "a b" push origin main'` ve `-C "$(git rev-parse --show-toplevel)"` biçimi sormaz), `GH_REPO=o/r gh pr merge 5` sormaz, 50 ms eşiği (`tool-watch.sh` `silent-path overhead`).

S-43 bilinen gerilemedir: `b515d20` tabanına göre `51baafa`'dan beri var. CEO'ya `main` birleştirmesinde söylenir; takip hızlı spec'inde ilk iş S-43.

Öneri: hepsi için tek bir takip hızlı spec'i (Lane 3, çünkü `harness/guard.js` ve `harness/test` değişir). Bu teslim onlara dokunmaz.

`main` birleştirmesi CEO'ya gider: `harness/` değişiyor (CLAUDE.md kural 4, istisna 1 dışında kalır), açık kalan LOW ve INFO bulgular var, S-36 açık. Ana oturum kendisi birleştirmez.

## Kararlar (Ruling)
Format: `Ruling: <karar> — <neden> — <yanlışsa maliyet>`.

- Ruling: dal, 0030 kapanış PR'ı (#84) `dev`e birleştikten sonra `dev`den açıldı; `<base>` = `4e9719d` — AC-14 bu sha ile ölçülür — maliyet yok. (`docs/kanit/0032-plan.md`)
- Ruling: paketler tek tek ana checkout'ta, commit sırası öğe başına `test(0032)` sonra `fix(0032)`, README metinleri son commit'te — G-14 (imza yalnız ana checkout'ta) — zaman kazancı yok. (`docs/kanit/0032-plan.md`)
- Ruling: `site-data.js:180` yalnız `guard.sh` içinde sütun 0'daki `t "` satırlarını sayar; yeni `guard.sh` vakaları tablo güdümlü, döngü içinde girintili `t` ile yazıldı, sütun 0'a yeni `t "` eklenmedi; sayı 275 kalır (doğrulandı) — `site/index.html` `Unlocks:` dışı — sayfadaki test sayısı yeni vakaları içermez. (`docs/kanit/0032-plan.md`, QA AC-14)
- Ruling: `check`, AC-3 ve AC-13 temiz detached worktree'de ölçüldü; CEO'nun commit edilmemiş `.claude/settings.json` değişikliğine dokunulmadı — ana checkout'ta bu dosya `lint` site-harita denetimini ve `tool-watch.sh` PB-1 vakalarını kırmızı yapıyor — ana checkout çıktısı kırmızı görünür. Kanıt: lint 201 hata ve tool-watch 2 PB-1 hatası, temiz kopyaya yalnız bu dosya konunca birebir yeniden üretildi; desk AC-31 3 hatası ise yalnız dosya farkı ve temiz kopyadaki 0 hata ile gösterildi, ayrıca yeniden üretilmedi (`docs/kanit/0032-qa.md`).
- Ruling (delta, Push 3): adres okuma ya geç kalırsa, hata verirse, 0 ya da 2 dışında bir kodla çıkarsa ya da çıktı boşsa her iki tarafta da "yapılandırmadan okunamadı" metni verilir, adres metni verilmez — okunamayan adres sessiz geçmemeli ve yanlış adres göstermemeli — fazladan bir soru ya da farklı metin; gevşeme yok. (M8 kırma sınaması QA'da)
- Ruling (delta, S-33/S-34): ek okuma `&` işaretini sözcüğün içinde bırakır, yerine başka karakter koymaz — `-C "/x/R&D/app"` gibi klasör adları tek sözcük kalmalı — yanlış ise bu tür adlarda yanlış soru çıkar, gevşeme olmaz.
- Ruling (delta): `test` dalına refspec ile ya da yapılandırılmış push `test` metnini alır; `test` `COMPANY_PROTECTED_BRANCHES` içindeyse alınmaz — `main` metni `test`i anmamalı — yanlış ise `test` push'u yanlış metinle sorar; soru yine çıkar.
- Ruling (tur sayımı): yeni imza sayımı yeniden başlattı; delta tur 1 `51baafa` (QA geçti, AppSec 1 MEDIUM S-37), tur 2 `6fa0b7c` (ikisi de geçti); başka kod turu yok — `.claude/rules/routing.md` "her kapı en çok iki tur" kuralı — kalan LOW ve INFO bulgular ayrı spec'e gider.
- Ruling (S-40): birleşik `-R` kümelerinde `t`, `b`, `F`, `A` harfleri değer alır ve kümeyi bitirir (`-tR`, `-bxR y`, `-FR x` değer sayılır) — `gh pr merge` seçeneklerinin bu harfleri değer istiyor — yanlış ise bu kümelerde yanlış `-R` okunur; sonuç b515d20 ile aynıdır (yeşilde sessiz, kırmızıda ret).
- Ruling (S-39 folds): boş `-R` değeri ("-R ''", `--repo=`, `-sR ""`) için sorgu seçeneksiz yapılır ve kırmızı CI'da ret verilir — boş değer "eksik" sayılırsa ret yerine soru çıkıyordu — yanlış ise eski davranış (soru) döner.
- Ruling (INFO-1): `${...}` içinde iç içe `{` sayacı (`bd++`) yalnız eklenen okumada duruyor; hiçbir vaka bunu kanıtlamıyor (mutant hayatta, QA INFO-1) — imzalı metin "braces nest" diyor — yanlışsa ölü kod kalır, davranış değişmez.
- Ruling (yerel kırmızılar): ana checkout'ta tam kontrolün 201 lint-rule, 3 desk AC-31 ve 2 tool-watch PB-1 hatası CEO'nun commit edilmemiş `.claude/settings.json` değişikliğinden gelir — lint ve tool-watch kanıtlı (temiz kopya + o dosya, birebir 201 ve 2), desk yalnız dosya farkı ve temiz koşuyla gösterildi — yanlışsa desk hatası başka bir nedenden olur; CI bu baş için yeşil.
- Ruling (süre hataları): yük altındaki süre vakalarına (`tool-watch.sh` 50 ms `silent-path overhead` ve `silent --session p95`; `desk.sh` AC-40 p95) dokunulmadı, eşikler değişmedi — imzalı AC-3 yalnız iki `tool-watch.sh` vakasını (`silent-path overhead` ve `silent --session p95`) muaf tutar (13. bölüm: eşikler burada değişmez); `desk.sh` AC-40 p95 için gerekçe AC-14'tür: tam kontrol CI'da başta yeşil — yük altında yerel tam kontrol kırmızı çıkabilir; CI yeşil.

## Varsayımlar
Spec sonundaki "Assumptions" bölümü (`specs/done/0032-harness-small-fixes.md`) ve imza turunun Type 1 kararları (D-1..D-3, §14):
- `https` ve `ssh` biçimleri aynı depo için farklı sayılır ve sorar.
- `bash -c` ya da tırnaksız `$(...)` içindeki commit metninde `git push <sözcük>` sorabilir, `git rebase` metni gibi.
- Yeni sorular guard'ı kuran her projede geçerlidir.
- Type 1 D-1: başka deponun `origin`ine push (`git -C showcase/agency-tower push origin ...`) sorar; kural 4 yalnız bu projenin `origin`ini serbest bırakır.
- Type 1 D-2: `gh api` kural 4 (§7.4).
- Type 1 D-3: `gh pr merge` `-R` ile her zaman sorar.

## Sapmalar
- Spec uygulama sırasında bir kez yeniden imzalandı (delta, `docs/kanit/0032-delta.md`, `docs/kanit/0032-delta-cases.md`); imza `8552d66d99ac`.
- AC-3 (30 ardışık temiz `tool-watch.sh` koşusu) ilk yazımıyla karşılanamadı (seri a 0/30, b 24/30, c 24/30; düşen tek şey duvar saati vakaları, tabanda da düşüyor); yeniden imzalı AC-3 ile geçti (`docs/kanit/0032-qa.md` Tur 2).
- Tam kontrol yerelde yük altında bazen kırmızı; temiz worktree'de `51baafa` üzerinde `CHECK GREEN (full)`, `6fa0b7c` üzerinde yalnız iki süre vakası düştü, CI yeşil.
- İmzalı §9 her kapı için bir tur der. QA ve AppSec, routing kuralına göre iki tur koştu (`51baafa` ilk geçiş, `6fa0b7c` yeniden kontrol) ve arada düzeltme commit'i girdi. Neden: ilk geçiş MEDIUM bir gerileme (S-37) buldu. Sonuç imzalı harften daha sıkı: S-37 sevk edilmek yerine düzeltildi. CEO'ya bildirildi.
- `6fa0b7c`'yi yazan mühendis ajanı ağ hatasıyla rapor vermeden düştü; mühendis kontrol çıktısı yok. Kanıt QA tur 3, AppSec r4 ve CI'dan (koşu 49324939817, başarılı).
- QA'nın yapamadıkları: guard.sh'ın her mutant altında tam koşusu, kırmızı koşunun worktree'de yapılması, yük altında 50 ms ve AC-40 eşikleri.
