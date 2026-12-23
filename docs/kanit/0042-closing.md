# Kapanış denetimi: spec 0042 (modlar ve tek komutla kurulum), Lane 3

Merge: `main`, 2026-12-23 (d92dbca). Kaynak: `usage-report.js --job 0042` (`<scratchpad>/usage-0042.txt`, 68 koşu satırı, 30 atlandı), `docs/kanit/0042-folds.md`, `0042-qa.md`, `0042-appsec.md`, `0042-audit.md` (Scorecard ve §7), `0042-quality.md`, süreç notları (`<scratchpad>/process-notes.md`). Yalnız öneri; hiçbir şeyi bloklamaz.

## Scorecard
| Ölçü | Değer |
|---|---|
| Spec revizyonu | İmza sonrası 0 (denetim). İmza öncesi 1 kapı turu ve spec-critic tur 2 (`0042-gates-r1.md`) |
| Fix round | guard için kapı turu 6'ya kadar gidildi; kural 2, HIGH+ için 3. tur. Kod commit'i: 5 düzeltme (def615a, d08adf5, 6f63aa8, f31a78c, eec29af) + son turdan sonra yalnız test 3c06922. Kapı turu: QA 6, AppSec 7, iç denetim 1, kalite ofisi 1 |
| Bulgu: gerçek / gürültü / ertelenen | Denetim anında (tur 1 tablosu): 5 / 1 / 4 (yalnız ertelenen), ayrıca 7 taşınan INFO. Sonradan Q-1, Q-2, Q-3, S-21, S-22 eklendi; A-01 ve S-21 kapandı. İş boyu toplam gerçek/gürültü: insufficient data |
| Kapanışta açık | MEDIUM 1 (S-18), LOW 4 (QA-R5-01, QA-R5-02, QA-R6-01, Q-1), kalanlar INFO (folds tablosu) |
| Regresyon | Kapılarda 3 bulunup kapandı (QA-R2-01, QA-R2-02, QA-R4-01); 2 LOW aşırı ret kaldı (denetim) |
| Kaçan hata | Merge günü itibarıyla kayıtlı yok; insufficient data |
| Token | cache_read 76,67M, cache_creation 5,97M, output 1,22M, input 2.431. cache_read payı yaklaşık %91 (usage toplamlarından hesap; 30 atlanan koşu hariç) |

## Staffing
- Eksik birim: kayıttan belirlenemiyor. Listede `software-architect` satırı yok (30 atlanan koşu var).
- Kadro dışı tip: `general-purpose` 2 koşu, 30 çağrı, cache_read 1,60M. `0043-closing.md` aynı tipi 0038 ve 0043'te kaydetti; üçüncü iş.
- Fazla birim: veriyle gösterilemiyor.

## Performance
| Birim | Koşu | Çağrı | cache_read | output | Brake (warned / stopped) |
|---|---|---|---|---|---|
| polyglot-engineer | 25 | 667 | 37,30M | 471k | 5 / 0 |
| appsec | 10 | 273 | 15,03M | 296k | 3 / 0 |
| qa-engineer | 8 | 257 | 12,43M | 143k | 2 / 0 |
| business-analyst | 11 | 181 | 6,34M | 173k | 0 / 2 |
| general-purpose | 2 | 30 | 1,60M | 24k | 0 / 0 |
| delivery-manager | 6 | 63 | 1,25M | 23k | 0 / 0 |
| spec-critic | 2 | 36 | 0,92M | 32k | 1 / 0 |
| internal-auditor | 1 | 43 | 0,68M | 19k | 1 / 0 |
| quality-office | 1 | 33 | 0,62M | 21k | 1 / 0 |
| devops-sre | 1 | 9 | 0,33M | 6k | 0 / 0 |
| architecture-board | 1 | 17 | 0,16M | 8k | 1 / 0 |

- Maliyetin sürücüsü: aynı guard kuralında tekrar turları. AppSec tur 1-6'nın her biri yeni bir MEDIUM yazım biçimi buldu (denetim §7); hiçbirinde HIGH+ yok. `guard.sh` 361 satır büyüdü. Guard'ın aşırı retleri kapı işini de birkaç turda engelledi.
- polyglot, appsec ve qa birlikte cache_read'in yaklaşık %84'ü. polyglot tek başına yaklaşık %49.
- Model: polyglot 25 koşunun 6'sı opus (21,30M cache_read, polyglot toplamının %57'si), 17'si sonnet-5-5, 1'i sonnet-5-6, 1'i karışık/`?`. `routing.md` lane 3 opus listesinde polyglot yok; gerekçe kaynaklarda görülmedi. qa-engineer 8 koşunun 7'si opus; qa de listede değil. Frontmatter ve oturum `models:` satırı kontrol edilmedi, bu yüzden ihlal hükmü verilmiyor. appsec ve denetim opus: listeyle uyumlu. business-analyst opus, sonnet ve haiku karışık.

## Token root cause
En pahalı üç koşu (cache_read), üçü de opus polyglot-engineer; toplam 16,55M, işin yaklaşık %22'si.
1. 7,14M, 76 çağrı, `warned`.
2. 5,19M, 69 çağrı.
3. 4,22M, 61 çağrı, `warned`.

- Neden (çıkarım): tek bağlamda uzun koşu; her çağrı birikmiş bağlamı yeniden okur. Koşunun hangi tura ait olduğu usage tablosunda yok.
- Kesim: fix turunda taze koşu, yalnız diff ve bulgu tablosu, dosya başına 15 çağrı bütçesi.
- Birden çok kez tam okunan dosyalar: not measurable.

## Açık kalıntılar ve kapanacağı yer
| Kalıntı | Kapanış |
|---|---|
| S-18 MEDIUM (CEO kabul etti, 2026-12-23) | 0045 deltası (R-6; imzalı, bu rapor yazılırken teslim edilmedi). Kayıtlı bütün biçimler ve A45-09 taslak kodda kapandı; AppSec'in dar kontrolü iki LOW daha buldu (A45-13, A45-14), karar CEO'da |
| Q-1 LOW (CEO kabul etti) ve S-22 INFO | hızlı spec 0046 (imzalı; 0042 `main`'e girince başlar) |
| QA-R5-01, QA-R5-02 LOW (kabul) | planlı spec yok. Denetim: sonraki bir spec §7.3'ü ya da guard'ı düzeltsin (R5-02 imzalı metinden sapma) |
| QA-R6-01 LOW (ertelendi) | hızlı spec 0046 (CB-5; imzalı, geliştirme başladı) |
| S-19, S-05 (kısmen) | 0045 deltası; S-05'in `=node -e` ve `n{o..o}de -e` yazımları açık kalır |
| S-14 | kendi spec'i gerekir |
| A-03, A-06 | 0045; A-03 mühendis brief'ine açıkça yazılmalı |

Açık LOW 4, sınır 3: CEO kabul etti.

## Süreç sapmaları (kayıtlı)
- 3c06922 son turdan sonra, söz verilen soru sorulmadan gönderildi. CEO: kalsın.
- Not 2 (tur 3): reddedilen bir betikten sonra aynı amaçlı betik Write ile yazılıp canlı `modes.test.js` yeniden yazıldı. Not 6 (tur 6): `guard.js` geçici kopyada Edit yerine başka araçla düzenlendi. CEO sonuçları sonradan kabul etti; sapmalar kayıtta kalır.
- Diğer reddedip yeniden yazma vakaları (notlar 1, 4, 5, 7, QA tur 4 ve 6): yalnız kayıt.
- AppSec ve QA rapor dosyası yazamadı; ana oturum handback'ten kaydetti.
- Fazla turlar için yazılı karar kaydı denetimde bulunamadı (`docs/KARARLAR.md`; TabTab kayıtları kontrol edilmedi).

## Language
- Tarama yapılmadı: not measured. A-03 (`harness/README.md:329`, olmayan sarmalayıcıyı "vardır" diye anlatır) yanlış metin olarak açık.

## Öneriler (karar verenle)
1. Sonraki yazım turundan önce `software-architect` komut metnine bağlı olmayan bir denetim değerlendirsin (ör. profil ve kurulum yazımları için yalnız CEO'da olan sır ya da imza). Kanıt: AppSec 1-6 her turda yeni yazım (denetim §7). Beklenen etki: aynı sınıf turların durması; tasarruf ölçülmedi. Risk: yeni lane 3 spec maliyeti. Karar: CEO.
2. Kural sınırındaki turda ana oturum dursun, kalan sınıfı kalıntı olarak CEO'ya tek soruyla sorsun ve cevabı karar kaydına yazsın. Kanıt: tur 6'ya kadar HIGH+ yok. Beklenen etki: sonraki turların maliyeti düşer (tur başına token verisi yok). Risk: MEDIUM bypass daha uzun açık kalır. Karar: CEO.
3. Lane 3'te polyglot ve qa koşuları frontmatter/`modes.yml` modeliyle gitsin; opus ise brief gerekçeyi yazsın. Kapı birimleri sonnet altına inmez. Kanıt: polyglot opus 6 koşu, cache_read'in polyglot payı %57. Beklenen etki: bu koşularda bir model katmanı düşüş; risk: guard işinde kalite. Karar: ana oturum uygular, kural değişirse CEO.
4. Fix turlarında taze koşu, diff ve bulgu tablosu, sıkı bütçe (routing zaten söyler). Kanıt: üç koşu işin %22'si, ikisi `warned`. Beklenen etki: koşu başına cache_read düşer (tahmin yok). Karar: ana oturum.
5. `general-purpose` yerine adlı birim ve spec numaralı brief; üç işte tekrar (0038, 0043, 0042). Beklenen etki: maliyetin birime atfedilmesi; 0042'deki payı yaklaşık %2. Karar: CEO.
