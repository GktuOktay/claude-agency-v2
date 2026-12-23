# Kalite ofisi raporu: spec 0042 (modlar ve tek komutla kurulum)

- Spec: 0042 (Lane 3)
- Kapı: quality-office
- Tur: 1
- Head: 3c06922 (dal `spec/0042-modes-onboarding`, PR 113, hedef `dev`)
- Tarih: 2026-12-23
- Karar: **OPEN ITEMS**. S-18 ve 3c06922 için CEO cevabı bekleniyor. Bu rapor yeni bir LOW (Q-1) ekliyor; açık LOW sayısı 4 oldu, sınır 3. Bu nedenle iki cevap "evet" olsa bile Q-1 için ayrıca CEO cevabı gerekir (§5).
- Uyum kontrol listesi: LAWYER REQUIRED 0, NOT MET 1 (Q-1).

Okunan girdiler: imzalı spec, `0042-audit.md` (tur 1), `0042-folds.md`, `0042-qa.md` (tur 1-3, 5, 6 ve ek), `0042-appsec.md` (tur 7; önceki turların başlıkları). Bu kanıt dosyaları henüz commit edilmedi.

## 1. Bu ofisin yaptığı kontroller (salt okunur)
| Kontrol | Sonuç |
|---|---|
| `git rev-parse HEAD origin/dev origin/spec/0042-modes-onboarding` | Dal ve uzak dal 3c06922; `origin/dev` 43fd998 (merge-base ile aynı) |
| `git -c core.quotePath=true diff --raw --no-renames origin/dev...3c06922` | 18 yol; hepsi A ya da M; yeni dosyalar 100644, 120000/160000 yok; `.github/workflows/` ve `approvals/` yok; bağımlılık manifesti ya da lock dosyası yok |
| Aynı komut, `origin/main...3c06922` | 20 girdi: aynı 18 yol ve 0043 spec'inin `active` -> `done` taşınması (`dev`'den gelir) |
| `grep -n -x -F -f <modes.test.js> <0042-qa.md>` | QA ekindeki altı literal satır (374-379) test dosyasındaki satırlarla birebir aynı |
| Kod okuma: `agency.js`, `install-project.sh` tam; `agency-config.js` `buildInit` | §3 ve Q-1 |
| Klasör listesi: `harness/bin/`, depo kökü | `harness/bin/agency` yok; kökte `bin/` klasörü yok |

Test, guard denemesi ya da bozma testi **koşmadım**. Aşağıdaki test kanıtı QA, AppSec ve CI'a aittir.

## 2. İzlenebilirlik: REQ -> AC -> kanıt
Ortak koşulan kanıt (QA tur 6, 3c06922): `sh harness/test/agency.sh` -> `agency: 561 passed, 0 failed`; `sh harness/bin/check` -> `CHECK GREEN (full)`, içinde GUARD 4536/0. CI `check` 3c06922'de SUCCESS (denetim baktı). Aşağıda "koşuldu" bu koşuları, "okundu" yalnız kod ya da metin okumasını anlatır.

### Gereksinimler
| Gereksinim | AC | Durum |
|---|---|---|
| REQ-1 model önceliği | AC-1, AC-5 | MET |
| REQ-2 profil yokken ve `balanced`'ta bugünkü modeller | AC-1, AC-6 | MET; oturum başı çıktısının merge-base eşitliği yalnız mühendis kaydı (Q-2) |
| REQ-3 kapı birimleri `sonnet` altına inmez | AC-2 | MET |
| REQ-4 mod proje dışında, yalnız CEO terminalinden | AC-4, AC-3 | Kayıt yeri MET; "yalnız terminalinden" kısmı S-18 ile sınırlı |
| REQ-5 guard yazan komutları reddeder | AC-3 | AÇIK: AC-3'ün saydığı komutlar reddedilir, S-18 yazımı geçer |
| REQ-6 modun gösterimi | AC-5, AC-6 | MET |
| REQ-7 tek komut, her yazma bir kez gösterilir, tek onay | AC-7 | AC-7 MET; REQ-7 metni bir durumda karşılanmıyor (Q-1, okundu) |
| REQ-8 terminal yok, geçersiz cevap, ret -> yazma yok | AC-9, AC-4 | MET |
| REQ-9 geçerli yapılandırma korunur | AC-8 | MET |
| REQ-10 güvensiz dizin soru sorulmadan reddedilir | AC-10 | MET |
| REQ-11 `hooks: present` yalnız gerçekten yürürlükteyse | AC-8 | MET |

### Kabul kriterleri
| AC | Test / dosya | Koşulan kanıt | Yalnız okunan | Durum |
|---|---|---|---|---|
| AC-1 | `modes.test.js` | QA tur 1 tablo, tur 6 suite | `modes.yml` ile §7.1 karşılaştırması (denetim; test değerleri dosyadan alır, A-04) | MET |
| AC-2 | `modes.test.js` | QA tur 1, tur 6 | `floorModels` (denetim) | MET |
| AC-3 | `guard.sh`; `modes.test.js` `pins()` | GUARD 4536/0 (tur 6); üç `allow` cevabı QA tur 1-3 denemelerinde | Komut listesinin spec'le eşleşmesi (denetim) | Sayılan komutlar için MET; kayıt QA ekinde |
| AC-4 | `modes.test.js`, `pty-seq.py` | Tur 6; tur 2'de geçici dosya bozulunca test düştü | - | MET |
| AC-5 | `modes.test.js` | Tur 6 | `cmdModels` (denetim) | MET |
| AC-6 | `modes.test.js` | Tur 6; tur 2'de S-02 bozulunca iki test düştü | Pinlerin 43fd998 çıktısına eşitliği hiçbir kapıda koşulmadı; `local` dalı QA'nın makinesinde koşulmadı | MET, kaynak sınırıyla (Q-2) |
| AC-7 | `onboard.test.js` | Tur 6; tur 2'de exclude yolu bozulunca iki test düştü | - | MET (boş projede ilk kurulum) |
| AC-8 | `onboard.test.js` | Tur 1, tur 6 | `hooksState` (denetim, bu rapor) | MET |
| AC-9 | `onboard.test.js` | Tur 1, tur 6 | - | MET |
| AC-10 | `onboard.test.js` | Tur 1, tur 6 | Yazma öncesi yeniden kontrol (denetim, bu rapor) | MET |
| AC-11 | `routing.md`, README, ADR 0010 | QA tur 2: +409 bayt (sınır 500); lint yeşil, `index-budget` uyarısı yok | README ve ADR içeriği (denetim, QA) | MET; README ifadesi A-03 |
| AC-12 | `git diff`, `site-data.js`, `site/index.html`, tam check | Yol listesi (§1); `CHECK GREEN (full)`; `harness/test/` altında silinen satır 0 (denetim, `origin/dev`'e karşı) | `site` metinleri (QA tur 2, denetim) | Yol cümlesi harfiyen karşılanmıyor (A-02); kalanı MET |

### Kırık halka kontrolü
- **Kanıtsız gereksinim:** yok. Gereksinimsiz test bulmadım; turlarda eklenen testler folds dosyasında bir AC'ye bağlı. Her test satırını tek tek eşlemedim.
- **Eski kanıt:** QA'nın AC tablosu e7c2e24'te yapıldı ve yenilenmedi. Bozma testlerinin çoğu def615a'dadır. Suite'ler 3c06922'de yeniden koşuldu; bozma testleri koşulmadı.
- **AC-12 yolu:** `docs/kanit/0042-gates-r1.md` ne `Unlocks:`'ta ne iş paketlerinde (A-02). `0042-audit.md` ve bu dosya da F2-T2 dosya listesinde yok; PR 113'e commit edilirlerse aynı sapma üç dosyaya çıkar (§5, koşul 4).
- **Folds:** her satır bir kapı raporuna, bulguya ve AC'ye bağlı. S-21'in istediği metin dosyada var. AppSec bu kapanışı ayrıca onaylamadı; düzeltmeyi ben okudum.

### A-01 kontrolü
QA eki yerinde ve AC-3 ile AC-6'nın istediği kayıtları içeriyor:
- **AC-3:** üç komutun guard cevabı (`allow`), iki dosyanın içeriği, `site-data.js` çıktısı ve çıkış kodu 2.
- **AC-6:** profilsiz üç oturum başı çıktısı: yapılandırmasız, yapılandırmalı, projede `models:` olan.

A-01 kapalı. Dosya commit edilene kadar kayıt yalnız çalışma ağacındadır. Kaynak sınırı ekte açıkça yazılı (Q-2).

## 3. Kurulum hedef klasöre ne yazar, kullanıcı önce görür mü?
Kaynak: `agency.js` ve `install-project.sh` okuması. AC-7 testi ilk kurulumda gösterilen liste ile gerçek yazmaların eşit olduğunu kanıtlar.

| Yazılan | Ne zaman | `y` öncesi gösterilir mi |
|---|---|---|
| `.agency/project.yml` | Yapılandırma yoksa ya da değişiyorsa | Evet, satır satır fark |
| Kullanıcı profili (ev dizininde, proje dışında) | Geçerli profil yoksa | Evet: yol, mod ve plan |
| `.claude/settings.json` (hook ve deny girdileri) | Ayar dosyası yoksa | Yalnız yol; içindeki girdiler gösterilmez |
| `.claude/`, `specs/active/`, `approvals/`, `docs/` | Ayar dosyası yoksa | Evet, yol olarak |
| `.claude/agents/`, `.claude/skills/` bağları | Eksik ya da farklıysa | Evet, yol olarak |
| Git exclude dosyasına satır | Eksik satır varsa | Evet, yol olarak |
| **Var olan `.claude/settings.json`'dan eski SessionStart girdisinin silinmesi ve `settings.json.agency-bak-<zaman>` yedeği** | Projede spec 0017 öncesi girdi varsa | **Hayır (Q-1)** |
| **Artık istenmeyen eski ajan ve skill bağlarının silinmesi** | Birim listesi daraldıysa | **Hayır (Q-1)** |

Onay sorulmadan önce sistemin geçici klasörüne bir taslak yazılır ve iş bitince silinir; hedef klasöre dokunmaz.

## 4. Uyum kontrol listesi
| Kalem | Durum | Kanıt / kaynak |
|---|---|---|
| Kişisel veri: kullanıcı profili | NOT APPLICABLE (spec §11: kişisel veri yok) | Alanlar yalnız `schema`, `mode`, `plan`, `models`. Ad, e-posta, hesap ya da ödeme bilgisi yok. `plan` bir abonelik türü seçimidir; yerelde, 600 izinli dosyada durur |
| Kişisel veri: `.agency/project.yml` | NOT APPLICABLE (aynı kaynak) | Kapalı seçenekler, dil ve klasör adından türetilen 2-6 harflik kod. Var olan `title` korunur; `onboard` yeni başlık sormaz |
| Üçüncü tarafa aktarım | NOT APPLICABLE (aktarım yok) | `onboard` akışında ağ çağrısı görmedim (okundu). Oturum başındaki masa yoklaması yerel makineyedir ve 0042'den önce de vardı |
| Saklama ve silme | MET, belge eksiğiyle | Profil CEO silene kadar kalır. README yalnız `balanced`'a dönüşü yazar, profil dosyasının silinmesini yazmaz (Q-3) |
| Lisanslar ve yeni bağımlılık | NOT APPLICABLE (bağımlılık eklenmedi) | Spec §6; farkta manifest ya da lock dosyası yok; `agency.js` yalnız Node yerleşik modüllerini ve depo dosyalarını yükler. Değişen paket olmadığı için `npm ls` ve `dotnet list package` koşulmadı |
| Yazmalardan önce bilgilendirme ve onay | **NOT MET** (tek durum) | §3 ve Q-1. İlk kurulumda karşılanır (AC-7) |
| Mağaza kuralları | NOT APPLICABLE | Mobil uygulama ya da mağaza teslimi yok |
| Erişilebilirlik | NOT APPLICABLE | Yeni ekran yok, yalnız terminal; `site/index.html`'de üretilen metin değişti |
| Güvenlik referansı | AÇIK | AppSec tur 7: delta PASS, "not a clean gate"; S-18 MEDIUM CEO cevabı bekliyor |
| Avukat gerektiren kalem | Yok | Kimlik, sağlık, ödeme, konum ya da çocuk verisi görülmedi |

## 5. Açık bulgular ve birleştirme koşulları
### Açık bulgular
| # | Önem | Bulgu | Durum |
|---|---|---|---|
| S-18 | MEDIUM (güvenlik) | Aracı glob ile adlandırıp `xargs node` ya da `find -exec node` ile çalıştıran komut guard'dan geçer; `mode`, `plan` ve `onboard`'a ulaşır. Testi yok. Sahte terminal yardımcısıyla birleşimi denenmedi | CEO cevabı bekliyor. 0045 deltası (R-6) taşır; delta imzalı değil |
| QA-R5-01 | LOW | Tırnaklı metin komut sözcüğü kontrollerine girer; zararsız komutlar reddedilir | Kabul edilmiş kalıntı (folds) |
| QA-R5-02 | LOW | `agency` sözcüğü metnin herhangi bir yerinde reddedilir; imzalı §7.3'ten daha katı | Kabul edilmiş kalıntı (folds) |
| QA-R6-01 (= S-20) | LOW | Masa sözcüğünü yoklama sonucuna bağlayan test yok | Ertelendi (folds) |
| **Q-1** | **LOW (yeni)** | `onboard`, 0017 öncesi SessionStart girdisi olan bir projede `.claude/settings.json`'ı değiştirir ve yedek dosya bırakır; hedef listesi bunu göstermez (`agency.js:274-277`, `install-project.sh:109-133`). Hook durumu `present` ise kurulum çıktısı da gizlendiği için kullanıcı sonradan da öğrenmez (`agency.js:457-458`). Silinen eski bağlar da listede yok (`install-project.sh:71`). REQ-7 "show every write once" der | Kod okumasıyla bulundu, **koşulmadı**. Önem, aynı sınıftaki S-03'e göre verildi; AppSec doğrulamalı. Etki sınırlı: yalnız bu harness'ın kendi eski girdisi ve bağları silinir, ayar dosyasının yedeği alınır |

**Açık LOW: 4 (sınır 3).** Verilen sayım 3'tü; Q-1 bunu aşırır ve `routing.md` gereği konu CEO'ya gider.

INFO:
- Taşınanlar: S-05, S-11, S-12, S-14, S-17, S-19, QA-R3-02 (folds dosyasındaki halleriyle).
- Denetimden: A-02, A-03, A-04, A-05, A-06.
- **Q-2 (yeni):** AC-6'nın üç oturum başı literali yalnız mühendisin kaydına dayanır; hiçbir kapı 43fd998'i koşmadı.
- **Q-3 (yeni):** Onay ekranı `.claude/settings.json` için yalnız yol gösterir. README geri alma satırı profil dosyasını ve oluşturulan `specs/`, `approvals/`, `docs/` klasörlerini saymaz.
- QA-R6-02 folds düzeltmesiyle ele alındı; QA ayrıca kapatmadı.

A-02 hakkında not: denetim bunu INFO saydı. 0043 kalite raporu aynı sınıftaki bir yol sapmasına LOW vermişti. Önem denetimin verdiği gibi bırakıldı; fark CEO'nun bilgisine.

### Bekleyen CEO cevapları
| Soru | Cevap |
|---|---|
| 3c06922 kalsın mı? | BEKLİYOR |
| S-18, 0045 deltası teslim edilene kadar açık MEDIUM olarak kabul mü? | BEKLİYOR |
| Q-1 dördüncü açık LOW olarak kabul mü? (bu raporla doğdu) | BEKLİYOR. Öneri: kabul edilsin, folds dosyasına yazılsın ve ayrı bir hızlı spec'le düzeltilsin; `agency.js` 0045'in `Unlocks:` listesinde yok |

### Sonuca göre karar
| Durum | Karar |
|---|---|
| İlk ikisi evet, Q-1 de kabul | `dev`'e birleştirme için **READY**, aşağıdaki koşullarla |
| İlk ikisi evet, Q-1 cevapsız | **OPEN ITEMS**: LOW sınırı aşılmış durumda |
| 3c06922 kalmasın | **NOT READY**. Commit mesajına ve folds dosyasına göre AC-6 pini onsuz CI'da düşer. Yeni head gerekir; QA, AppSec, denetim ve bu rapor o head için yenilenir |
| S-18 kabul edilmesin | **NOT READY**. Ya CEO onaylı bir düzeltme turu ve yeni head, ya da 0045 deltası teslim edilene kadar 0042 bekler |
| Q-1 kabul edilmesin | **NOT READY**. `agency.js` düzeltmesi ve testi, yeni head, etkilenen kapılar yeniden |

### `dev` öncesi koşullar
1. CEO cevapları karar kaydına yazılır.
2. Q-1 `docs/kanit/0042-folds.md`'ye eklenir ve açık LOW sayısı 4 olarak düzeltilir.
3. Kanıt commit'i yalnız `docs/kanit/0042-*.md` dosyalarına dokunur (`git diff --name-only 3c06922 <yeni head>`) ve yeni head'de CI yeşildir.
4. `0042-audit.md` ve `0042-quality.md` F2-T2 listesinde yok. Öneri: PR 113'e değil, `CLAUDE.md` kural 4 istisna 2'ye uygun ayrı bir `docs/<ad>` dalına konsunlar. PR 113'e girerlerse AC-12 sapması büyür ve kayda geçirilir.
5. `main`'e birleştirme bu raporun kapsamında değil: açık bulgular nedeniyle istisna 1 uygulanmaz, PR CEO'ya gider.

Denetimin süreç maddeleri (reddedilen komutların başka yolla yapılması: not 2 ve 6) da CEO kararı bekler; bu rapor onları kapatmaz.

## 6. README kontrolü (A-03)
**Doğrulandı.** `harness/README.md:329` "İsteğe bağlı çalıştırılabilir sarmalayıcı `agency` (`bin/agency`) vardır" der. `harness/bin/agency` yok, depo kökünde `bin/` klasörü de yok.

**Bekleyebilir.** Komutların asıl biçimi (`node harness/bin/agency.js ...`) aynı satırda doğru yazılı ve AC-11 yalnız sarmalayıcının adlandırılmasını ister. Şimdi düzeltmek yeni bir head doğurur.

**Ama 0045 bunu kendiliğinden düzeltmez.** `harness/README.md` 0045'in `Unlocks:` listesinde, fakat okuduğum 0045 metninin README kriteri (AC-9) yalnız G-44 satırını ve G-43 değişikliğini ister. Düzeltme 0045 mühendisinin brief'ine açıkça yazılmalı. Önerilen metin: "İsteğe bağlı `agency` sarmalayıcısını kullanıcı kendisi oluşturabilir; depoda hazır gelmez."

## 7. Reddedilen ve yapılmayanlar
1. `git ls-tree -r --name-only 3c06922 harness/bin harness/agency` guard tarafından reddedildi, yeniden denenmedi: "BLOCKED by company guard: agency adının geçtiği komutta NODE_OPTIONS, NODE_PATH, --env-file veya ön yükleme bayrağı (-r, --require, --import, --loader) reddedildi. · agency adının geçtiği komut izin listesinde değil: yalnız tek başına `[node] <yol>/agency.js models [--lane 1-3] [--all]`, salt okuyucu veya yalnız ekrana yazan komut geçer (fail closed)." §6'daki sonuç iki `ls` çıktısına dayanır: `harness/bin` (redden önce) ve depo kökü (redden sonra, reddedilen komutun kapsamadığı ayrı bir klasör). İkisi de çalışma ağacını gösterir, commit'i değil.
2. Döngü hook'u 28/35'te bütçe uyarısı verdi ve `templates/handoffs.md` üzerindeki bir `grep`'i çalıştırmadı; yinelenmedi.
3. Q-1 koşularak doğrulanmadı. 0045 deltasının metnini ve kapı raporlarını okumadım; onlar için denetim ve folds dosyasına dayandım.

Hukuki görüş verilmemiştir.
