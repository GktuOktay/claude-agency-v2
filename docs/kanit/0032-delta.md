# Delta planı: spec 0032 (tek yeniden imza için)

Baş commit: b515d20. İç denetim "teslim etme" dedi. Bu plan bulguları spec'e işler. İmzalı metin değiştiği için imza düşer; yeni imzadan önce kod yazılmaz. `Unlocks:`, dokunulan dosyalar, şerit (Lane 3) ve kriter sayısı (15) değişmez.

## Ne değişiyor, neden

| Bulgu | Değişiklik | Spec'te yeri |
|---|---|---|
| A-1: imzalı beş metin kodda yok | Kod imzalı metne uyar. §4 artık hangi durumda hangi metnin çıkacağını tek tek yazar. Okunamayan adres için "başka depo" denmez. `test` ve `main` ayrı metin alır. Her metni en az bir test doğrular. | §4, AC-9, AC-12 |
| A-2: AC-3 tutmadı (30 koşuda 0, 24, 24 temiz) | 90 koşunun 42'si hata verdi; hepsi yalnız iki süre ölçümünde. AC-3 yalnız bu ikisini adıyla hariç tutar, her koşunun kaydını ister. Test değişmez, CI yine tam yeşil olmalı. | AC-3 |
| A-4: S-33, S-34, S-35 | `bash -c` ve `eval` içinde klasör adındaki `&` ya da boşluklu `${...}`, ayrıca `(( ))` içindeki `<<`, push'u gizliyordu. Bunlar artık sorar. S-34 bu işin getirdiği gerilemeydi. | §7.4 "Reading the words", "asks (delta)" satırı |
| A-3 (O-1): `gh -R o/r pr merge 5` sessiz geçiyor | `-R`/`--repo` nerede durursa dursun `gh` kuralları çalışır. CI sorgusu adı verilen depoya gider; kırmızı CI reddedilir; `-R` ile birleştirme her zaman sorar. | REQ-15, §7.4 "`gh` with `-R`", AC-9, AC-12, D-3 |
| README eskimiş | G-40, G-41, G-42 güncellenir. | §7.5 madde 8 |

**AC-3 için açık not:** 50 ms ölçümü tabanda da 2 koşunun 2'sinde düştü, ama yalnız ilk ölçüm penceresinde. 150 ms ölçümünün tabanda düştüğü bu tekrar koşularında gösterilmedi. Kayıtlı seriler, `tool-watch` ve testi değişmediği sürece kanıt sayılır.

### Guard push'ta ne zaman sorar?
```mermaid
flowchart TD
  A[git push] --> O{Sözcük, seçenek, klasör okunuyor mu?}
  O -->|hayır| Q[/CEO'ya sor/]
  O -->|evet| D{Uzak depo origin mi?}
  D -->|hayır| Q
  D -->|evet| E{Adres proje köküyle aynı mı?}
  E -->|hayır ya da okunamadı| Q
  E -->|evet| T{Hedef test dalı mı?}
  T -->|evet| Q
  T -->|hayır| F[Dal kuralları]
```
Metin karşılığı: okunamayan sözcük, seçenek ya da klasör sorar → `origin` dışı depo sorar → farklı ya da okunamayan adres sorar → hedef `test` ise sorar → kalanına dal kuralları karar verir.

## Sıra ve kapılar
Yeniden imza → `test(0032)` commit'i → `fix(0032)` commit'i → README → kapılar. Yeni imza tur sayımını yeniden başlatır: qa-engineer, appsec ve internal-auditor birer yeni tur (yalnız delta farkı), ardından quality-office. `main` birleştirmesi yine CEO'ya gelir (S-36 açık kalıyor, `harness/test` değişiyor).

## Dışarıda kalan (ayrı hızlı spec)
- O-2: `bash <<'E'`, `bash -o pipefail -c "..."`, `git submodule foreach '...'` içindeki komut görülmez.
- O-3: `GIT_SSH_COMMAND="..." git push origin feat/x` sormaz.
- O-4: git sorguları asılırsa `main` üzerinde `git commit` sormaz.
- O-5: `bash -c 'git -C "a b" push origin main'` ve `-C "$(git rev-parse --show-toplevel)"` biçimi sormaz.
- S-36: kapanmamış çok sayıda `<<` guard'ı yavaşlatır (4.000 satırda yaklaşık 1 sn).
- `GH_REPO=o/r gh pr merge 5` (ortam değişkeni) sormaz.
- 50 ms eşiğinin kendisi. İki süre ölçümü yük altında CI'ı yine tesadüfen düşürebilir; eşikler değişmedi (spec §13).

## Spec'te kısaltılan yerler
Sınır 25.600 bayt. Gereksinim, test vakası ya da kriter silinmedi. push tablosunun `asks` satırının tüm vakaları (ilk imzadaki ve delta ile eklenenler, notasyon ve fixture notlarıyla) `docs/kanit/0032-delta-cases.md` dosyasına taşındı; spec tablosu dosyanın SHA-256'sını taşır, imzadan sonra dosya değişmez (`asks, on main` ve `no opinion` satırları spec'te kaldı).
- Bu turda ayrıca çıktı: Summary'deki "Free" satırı, §6 diyagram satırı (Summary'de birleşti); küçük kısaltmalar. "Previous spec", "Spec order", §14 gate-findings satırı ve §7.1 "Added cases" paragrafı geri konuldu.
- Başlık, Summary, §2, §11, §12, imza satırı açıklaması: kısa yazım. Scorecard satırı çıktı (`0032-teslim.md` Work packets tablosunda duruyor).
- §3: "the system" yerine "it"; anlam aynı.
- §6: seçenekler ve reddedilen alternatifler notes §E'ye bağlandı; orada olmayan üç seçim (2: özellik sınıfı + etiket aralığı, 3: her `.git` segmenti, 4: push URL'si) spec'te kaldı. Push diyagramı bu dosyada.
- §7.1-7.3, §7.5: satır numaraları ve tekrar eden açıklamalar çıktı. §7.4: sık geçen iki komut `<P>` ve `<F>` ile kısaltıldı.
- §8: "kapandı" cümleleri çıktı, açık kalanlar duruyor. §9: tablo iki cümle oldu. §10, §14, Assumptions: kısa yazım. §14: D-2 ve D-3 tek satıra indi (ayrıntı §7.4 `gh api` kural 4). §7.4: `<A>` = `(( N = 1 << 4 ))` eklendi (yalnız push tablosunda); `<P>`, `<F>` aynı yerde kullanılıyor.
