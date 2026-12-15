# Kalite ve uyum kaydı: spec 0032 (harness küçük düzeltmeleri), lane 3

Baş: 2b6a8919fbd72cec56628eaa1f919881fdee7219 (PR #85 -> `dev`). Kod başı: 6fa0b7c3dee7e59c7e991c3e763440f47bff6d33; sonraki commit'ler yalnız `docs/kanit/` ekler (`git diff --name-only 6fa0b7c..HEAD` yalnız `docs/kanit/0032-*`).
Taban: 4e9719d. İmza: `node harness/approval.js verify ...` çıktısı `APPROVED` (sha12 8552d66d99ac, yeniden imza; ilk imza b2605a87d4a8).
Tarih: 2026-12-15.

Bu belge QA tablosunu (`docs/kanit/0032-qa.md`, "AC table" ve Tur 2/Tur 3 bölümleri) kopyalamaz; zincirin kopuk halkalarını arar. Hukuki görüş içermez.

## 1. İzlenebilirlik (REQ -> AC -> test/kanıt -> durum)

| REQ | AC | Test / kanıt | Durum |
|---|---|---|---|
| REQ-1 | AC-1, AC-3 | `harness/test/tool-watch.sh` `CB-5 raced mkdir, folder appears` ve `... folder with fresh lock`; QA AC table AC-1 (test commit'inde FAIL, fix'te ok; kırma sınaması a: 3 FAIL). AC-3: yeniden imzalı metne göre 90 koşuluk seri, `git diff --quiet b515d20 HEAD -- harness/bin/tool-watch harness/test/tool-watch.sh` çıkış 0 (QA Tur 2) | MET |
| REQ-2 | AC-2 | `tool-watch.sh` `CB-5 raced mkdir, symlink to another folder` ve `... regular file`; eski davranışta da geçer (QA not düşüyor), kırma yalnız dolaylı | MET (zayıf kırma kanıtı, INFO) |
| REQ-3 | AC-4, AC-5 | `harness/test/fixtures/desk/tt-read.test.js` `AC-4 0032`, `AC-5 0032` (test commit 037961e FAIL, fix 61efe21 ok; kırma b: 4 FAIL) | MET |
| REQ-4 | AC-5, AC-6 | `tt-read.test.js` iki `AC-6 0032` vakası (geçerli davranış değişmez, test commit'inde zaten geçer) + AC-5 küme eşitliği | MET |
| REQ-5 | AC-7, AC-8 | `harness/test/policy-driver.js` yedi hard-deny ve yedi unchanged satır x darwin/linux; `guard.sh` `0032 item 3`; kırma c: 41 FAIL | MET |
| REQ-6 | AC-7 | `policy-driver.js` imzalı Bash yazıcı vakaları, `guard.sh` `0032 item 3` ask/deny, iki mod | MET |
| REQ-7 | AC-9 | `guard.sh` `0032 item 4` ask vakaları, `default` ve `auto` | MET |
| REQ-8 | AC-10 | `guard.sh` `0032 item 4` no-opinion vakaları, iki mod; `delta no opinion` | MET |
| REQ-9 | AC-9 | `guard.sh` `gh api` vakaları, ipuçlu ve ipuçsuz metin; folds S-18 vakası | MET |
| REQ-10 | AC-10 | `guard.sh` no-opinion satırları (`gh -R o/r pr view 5`, `gh pr -R o/r checks 5`) | MET |
| REQ-11 | AC-11 | `guard.sh` `0032 AC-11 (default|auto, R0|CN)`: stdout ve stderr'de `CANARY` yok | MET |
| REQ-12 | AC-9 | `guard.sh` X_TEST metni: `git push origin test` ve çıplak push `test` metnini alır, `main` metni anmaz; tersi `main` için (QA Tur 2 AC-9) | MET |
| REQ-13 | AC-9, AC-10 | `guard.sh` `git config` ve `git remote` vakaları; folds S-21 | MET |
| REQ-14 | AC-9, AC-12 | `guard.sh` `origin missing ...` (üç taraf), stub exit 128, asılan stub, 3 sn gecikmeli stub | MET |
| REQ-15 | AC-9, AC-12 | `guard.sh` `0032 AC-12 gh stub, -R` (4 sorgu, 2'si `--repo=o/r`); S-40 küme vakaları (QA Tur 3, kırma ile) | MET (kalan: S-39 LOW, S-41 LOW, aşağıda) |
| (kapsam dışı REQ yok) | AC-13 | QA bölüm 4: item başına test commit'i fix'ten önce; 27f22af'de 132 FAIL hepsi `0032` adlı, 51baafa'da 0 FAIL; ortak vaka sayıları QA'da düzeltildi (A-7) | MET |
| (tüm REQ) | AC-14 | Silinen test satırı 0 (`git diff --numstat 4e9719d..HEAD -- harness/test`: 28/0, 544/0, 40/0, 24/0); değişen dosyalar Unlocks, spec ve `docs/kanit/0032-*` içinde (benim sınamam: yalnız bunlar); `grep -cE '^t "' harness/test/guard.sh` = 275; CI `check` 6fa0b7c success | MET (CI ile; yerel tam kontrol için aşağıda G-2) |
| REQ-5..15 (belge) | AC-15 | `grep -c 'Bilinen boşluk (spec 0031)'` taban 1, baş 0; G-40, G-41, G-42 satır satır §7.5 ile okundu (QA Tur 3 satır 21) | MET |

REQ'lerin hepsi bir AC'ye bağlı. UNPROVEN satır yok.

### Kopukluk kontrolleri
- Yetim test: yok. `guard.sh` tablo güdümlü yeni vakaları, `policy-driver.js` yeni satırları ve `tt-read.test.js` yeni vakaları REQ/AC adı taşıyor. `site-data.js` yalnız sütun 0 `t "` satırlarını sayar (275, değişmedi); yeni vakalar sayfadaki sayıya girmez, teslim kaydında Ruling olarak yazılı.
- Testsiz gereksinim: yok. Zayıf kanıtlar: REQ-2 (AC-2 vakaları eski davranışta da geçer, kırma dolaylı), `${...}` iç içe `{` sayacı (QA INFO-1: mutant hayatta, teslim Ruling'inde yazılı), S-38 kırma notu (QA INFO). Üçü de INFO.
- Eski commit'e ait kanıt: kod bu baştan sonra değişmedi. QA Tur 3, AppSec r4 ve denetim 6fa0b7c'yi adlandırıyor: kod için geçerli. QA Tur 1 (b515d20) ve AppSec ilk turları (r1, ilk `0032-appsec.md`) eski baş adlandırıyor; bunlar yalnız tarihçe ve AC-1..AC-8, AC-13 gibi sonradan değişmeyen kapsamlar için sayıldı. Son durum kararları S-30..S-43 için r4'tedir. Denetim raporu dd0c656'yı adlandırıyor (kod aynı).
- Zincir uyarısı: `docs/kanit/0032-folds.md` başlığı eski imzayı (b2605a87d4a8) anıyor; son satır 8552d66d99ac için de geçerli diyor. Davranışa etkisi yok (denetim D-4).
- Belge sürümü: CI koşusu baş 2b6a891 üzerinde bu yazım sırasında `in_progress` (okundu, tamamlanmadı). 6fa0b7c ve dd0c656 üzerinde `check` success.

## 2. Uyum kontrol listesi (hukuki görüş yok)

| Madde | Durum | Kanıt |
|---|---|---|
| Yeni bağımlılık / lisans | NOT APPLICABLE (değişiklik yok) | `git diff --name-only 4e9719d..HEAD` içinde `package.json`, lock dosyası, `.csproj`, `requirements`, `go.mod` yok. Değişen kod dosyaları: `harness/bin/tool-watch`, `harness/bin/desk/tabtab.js`, `harness/guard.js`, `harness/policy.js`, testler, `harness/README.md`. Denetim de "yeni bağımlılık yok" diyor. `npm ls` çalıştırmadım; gerek yok |
| Kişisel veri (spec §11 "None") | NOT APPLICABLE | Spec veri toplamıyor. Değişiklik harness sertleştirmesi |
| Public repoda kişisel veri taraması | MET | Değişen dosyalarda (grep: ev dizini, kullanıcı adı, e-posta, token kalıpları, özel anahtar) bulunanlar: `/Users/x/...` yer tutucu yolları ve `/private/tmp` (test girdileri, sahte), `tt-read.test.js` içinde parçalanmış sahte `ghp_` token'ı (test verisi; bu spec'te mi eklendi, bilinen bir önceki test mi, ayrıştırmadım), "scratchpad" sözcüğü (genel ifade, yol yok). Gerçek ev dizini, kullanıcı adı, oturum yolu, e-posta, anahtar yok. Commit yazarı genel `q <q@q>` |
| Gizli bilgi | MET | Yukarıdaki tarama; AC-11 `CANARY` testi URL kimlik bilgisinin çıktıya sızmadığını gösteriyor. Spec sır eklemiyor |
| AppSec sonucu | MET | r4 (6fa0b7c): CRITICAL 0, HIGH 0, MEDIUM 0, karar GEÇER. S-30, S-31, S-37 (MEDIUM) kapandı |
| Erişilebilirlik, mağaza kuralları | NOT APPLICABLE | Arayüz ya da mobil iş yok |
| Hukuki inceleme gerektiren madde | Yok | Avukat gerektiren konu bulunmadı |

### Kalan riskler ve CEO'ya yönlendirme
Teslim kaydı (`docs/kanit/0032-teslim.md` "Açık kalanlar"), folds "Son tur" ve denetim üçü de aynı listeyi taşıyor ve `main` birleştirmesini CEO'ya bırakıyor (harness değişiyor, kural 4 istisna 1 dışı). Eşleme tutarlı:

| Bulgu | Derece | Kayıt yeri | Durum |
|---|---|---|---|
| S-39 kalanı | LOW | folds, teslim, appsec-r4 | kabul edilen kalan risk, CEO'ya |
| S-41 (`-R` değeri sorgu sunucusunu seçer) | LOW | folds, teslim, appsec-r4 | kabul edilen kalan risk, CEO'ya |
| S-43 (b515d20'ye göre gerileme) | LOW | folds, teslim, denetim | kalan risk; `main` birleştirmesinde "bilinen gerileme" diye söylenecek; takip spec'inin ilk işi |
| S-36, S-42 | INFO | folds, teslim, README G-42 | kabul |
| O-2..O-5, `GH_REPO`, 50 ms eşiği | LOW/INFO | `0032-delta.md`, teslim | kabul, takip spec'i |

Açık MEDIUM yok. Açık LOW 3, "birden fazla 3 LOW" sınırını aşmıyor (3 kayıt, sınır "3'ten fazla"). Önerilen takip: tek hızlı spec, lane 3 (`harness/guard.js` ve `harness/test` değişir).

Uyum sonucu: COMPLIANCE READY (açık NOT MET ya da LAWYER REQUIRED yok). Kalan riskler uyum değil güvenlik riski; CEO kararı.

## 3. Boşluklar

| # | Derece | Boşluk | Düzeltme |
|---|---|---|---|
| G-1 | INFO | CI koşusu baş 2b6a891 için henüz bitmemiş (`in_progress`) | Bitmesini bekle; yalnız belge değişti, kod başı yeşil |
| G-2 | LOW | AC-14 "`harness/bin/check` (full) `CHECK GREEN (full)` on the head" harfiyen yerelde 6fa0b7c için sağlanmadı: temiz worktree'de yalnız iki süre vakası düştü (tool-watch 50 ms ve desk AC-40 p95). AC-3 yalnız tool-watch'taki iki vakayı muaf tutuyor; desk AC-40 muaf değil, gerekçesi teslim Ruling'inde "CI yeşil". Kanıt: CI koşusu yeşil | Teslim kaydında yazılı; CEO'ya "AC-14 CI ile karşılandı, yerelde süre vakası düşüyor" diye tek satır. Eşik değiştirilmedi (doğru) |
| G-3 | LOW | İmzalı §9 "her kapı bir tur" der; QA ve AppSec iki tur koştu (S-37 MEDIUM'u yüzünden). Teslim "Sapmalar"da yazılı, CEO'ya bildirildi. Daha sıkı yönde sapma | Kayıt yeterli; yeniden imza gerekmez |
| G-4 | LOW | 6fa0b7c'yi yazan mühendis ajanı rapor vermeden düştü; mühendis kontrol çıktısı yok. Kanıt QA Tur 3, AppSec r4 ve CI'dan | "Sapmalar"da yazılı; ek işlem yok |
| G-5 | INFO | Denetim D-6: raporlar 6fa0b7c'yi, PR başı 2b6a891'i adlandırıyor | CEO'ya "kod başı 6fa0b7c, belge başı 2b6a891" diye bildirilsin |
| G-6 | INFO | `.claude/settings.json` ana checkout'ta CEO'nun commit edilmemiş değişikliğini taşıyor: ana checkout'ta tam kontrol 201 lint, 3 desk AC-31 ve 2 tool-watch PB-1 hatası veriyor (temiz worktree'de yok). Desk AC-31 yalnız dosya farkı ve temiz koşuyla gösterildi, "temiz kopya + o dosya" koşusu yapılamadı | PR ile ilgisi yok; CEO bilsin. Teslimde yazılı |
| G-7 | INFO | Bu belge yeniden koşuları doğrulamadı: test paketlerini çalıştırmadım | Aşağıda |

Engelleyen boşluk yok. HIGH ya da MEDIUM boşluk yok.

## 4. Karar

**READY FOR DELIVERY** (`dev` için; PR #85). Koşul: CI baş 2b6a891 üzerinde tamamlanıp başarılı olmalı (G-1). `main` birleştirmesi CEO'ya gider: harness değişikliği, 3 açık LOW (S-39 kalanı, S-41, S-43), 2 açık INFO (S-36, S-42), S-43 bilinen gerileme.

## Doğrulanmadı
- Test paketleri yeniden koşulmadı (izin dışı); QA ve denetim çıktıları kaynak alındı.
- `npm ls` / lisans listesi alınmadı: bağımlılık dosyası değişmedi.
- Test dosyalarındaki sahte `ghp_` sabitinin hangi commit'te eklendiği ayrıştırılmadı.
- CI 2b6a891 sonucu okunduğunda tamamlanmamıştı.
