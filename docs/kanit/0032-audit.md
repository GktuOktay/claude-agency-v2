# İç denetim raporu: spec 0032, 2. tur (yeniden imzadan sonra)

Baş: dd0c656d8573d8162379e70e1400c62e86cc4372 (kod başı 6fa0b7c3dee7e59c7e991c3e763440f47bff6d33; dd0c656 yalnız `docs/kanit/` ekler)
Karar: **DELIVER** (`dev`e teslim edilebilir). `main` birleştirmesi CEO'ya gider: `harness/` ve `harness/test` değişiyor, 3 LOW ve 2 INFO kalan risk açık, S-43 tabana göre bir gerileme.

Bu dosya, internal-auditor biriminin ana oturuma verdiği raporun kaydıdır; birim yazma aracı olmadığı için metni ana oturum commit eder.

## Kanıt (denetçinin kendi aldığı)
- İmza: `node harness/approval.js verify ...` → `APPROVED` (sha12 8552d66d99ac).
- `docs/kanit/0032-delta-cases.md` SHA-256 `b1dc6904a9eb382ed9077a967ddbab9a7a08ba4efc49e4527e64475a9981d742`, spec ile eşleşiyor.
- `bash harness/test/guard.sh` bu başta: `GUARD TESTS GREEN: 3017 passed, 0 failed`.
- CI `check`: 6fa0b7c koşu 49324939817 success (`CHECK GREEN (full)`); dd0c656 koşu 49487653487 success.
- AC-14: `4e9719d..dd0c656` aralığında `harness/test` altında silinen satır yok; `b515d20..dd0c656` aralığında değişen ya da silinen test satırı yok; `grep -cE '^t "' harness/test/guard.sh` = 275; değişen dosyaların hepsi `Unlocks:` içinde, spec ya da `docs/kanit/0032-*`.
- AC-3: `git diff --quiet b515d20 dd0c656 -- harness/bin/tool-watch harness/test/tool-watch.sh` çıkış 0; 90 koşuluk seriler geçerli.
- §4 metinleri: 11 metnin her biri `harness/guard.js` içinde tam bir kez; `guard.sh` `x4` bloğu her birini iki modda tam eşitlikle doğruluyor; `test` ve `main` ayrı metin alıyor.
- AC-12 sahte `gh`: 4 sorgu, 2'si `--repo=o/r`; küme ve boş değerde 10 sorgu, `--repo==` yok.
- Public repo taraması: ev dizini, kullanıcı adı, oturum yolu, token ya da anahtar yok.

## 1. turun bulguları
- A-1 (imzalı metinler kodda yok): kapandı.
- A-2 (AC-3): kapandı (yeniden imza, 90 koşu kaydı).
- A-3 (`gh -R`): kapandı; kalanlar S-39 kalanı ve S-41.
- A-4 (S-33..S-35): kapandı.
- README G-40, G-41, G-42: güncellendi.
- A-5..A-9: bu turda dosyalardan izlenemedi (D-1); eşleme `docs/kanit/0032-teslim.md` içinde.

## Bulgular
| # | Derece | Yer | Bulgu | Öneri |
|---|---|---|---|---|
| D-1 | LOW | `docs/kanit/0032-delta.md`; 1. tur denetim metni repoda yok | A-5..A-9'un kapandığı ya da bırakıldığı dosyalardan izlenemiyor. | Teslim kaydına A-5..A-9 eşlemesi yazılsın. |
| D-2 | LOW | spec §9; teslim kaydı "Ruling (tur sayımı)" | İmzalı cümle her kapıya bir tur diyor; QA ve AppSec iki tur koştu, arada bir düzeltme commit'i var. `routing.md` kuralına (ilk geçiş + yeniden kontrol, en çok 2) uyuyor, imzalı cümlenin harfine uymuyor. Sonuç daha sıkı: MEDIUM S-37 sevk edilmek yerine düzeltildi. Kaynak yanlış verilmiş (CLAUDE.md değil, `.claude/rules/routing.md`). | "Sapmalar"a eklensin, kaynak düzeltilsin, CEO'ya bir satırla söylensin. |
| D-3 | LOW | b9e2a34, 6fa0b7c | 6fa0b7c'yi yazan mühendis ajanı rapor vermeden düştü. Kural 3 bozulmuyor; kanıt QA, AppSec ve CI'dan. | "Sapmalar"a bir satır. |
| D-4 | INFO | `docs/kanit/0032-folds.md` başlığı | Başlık eski imzayı (b2605a87d4a8) anıyor; S-33..S-35 "Residual" satırları "accepted" diyor, dosya sonu "kapandı" diyor. Davranışa etkisi yok. | Bir satır eklensin: katlamalar 8552d66d99ac imzalı metne de eklenir. Başlık değiştirilmesin. |
| D-5 | LOW | teslim kaydı "Ruling (süre hataları)" | AC-3 yalnız iki tool-watch vakasını muaf tutuyor; desk.sh AC-40 için gerekçe yanlış. Diğer Ruling gerekçeleri doğrulandı. | desk.sh AC-40 için gerekçe "AC-14: CI'da tam yeşil" olsun. |
| D-6 | INFO | `0032-qa.md`, `0032-appsec-r4.md` | Raporlar 6fa0b7c'yi adlandırıyor, PR başı belge commit'leriyle ilerliyor; kod aynı. | CEO'ya "kod başı 6fa0b7c, belge başı dd0c656 ve sonrası" diye iletilsin. |

## Açık kalan riskler
- Açık MEDIUM yok. Açık LOW 3 (S-39 kalanı, S-41, S-43): sınır aşılmıyor. Açık INFO 2 (S-36, S-42).
- S-39 kalanı: eksik ya da çalışma anında oluşan `-R` değeri kırmızı CI'da ret yerine sorar; imzalı §7.4 metni böyle.
- S-41: `-R` değeri, CEO cevap vermeden yapılan `gh pr view` sorgusunun sunucusunu seçer; enjeksiyon yok. Takip spec'inde biçim kısıtı şart.
- S-43: b515d20'ye göre gerileme, 51baafa'dan beri var. `((cat) <<\E⏎it's⏎E⏎)⏎git push origin main # don't` tabanda sorar, başta sessiz. Kaynağı imzalı §7.4 cümlesi ("without a closing `))` the rest of the text counts as inside"); yeniden imza olmadan düzeltilemez. Olasılık çok düşük. Görüş: LOW kalan risk olarak `dev`e sevk edilebilir; `main` birleştirmesinde CEO'ya "bilinen gerileme" diye söylenmeli ve takip hızlı spec'i ilk iş olarak açılmalı.

## Kurallar ve güvenlik
Test zayıflatma, silme ya da atlama yok. Sır yok. Yeni bağımlılık yok. Delta commit'leri yeni imzadan sonra.

## Skor kartı
Spec revizyonu: 1 yeniden imza. İmzadan sonra AppSec 4 tur, QA 3 tur. Bu turun bulguları: gerçek 5, ertelenen 1, noise 0. Gerileme: S-34, S-37, S-38, S-39 düzeltildi; S-43 açık.
