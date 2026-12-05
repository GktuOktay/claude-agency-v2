# 0024 onay azaltma: notlar ve kapı katlama tablosu (bağlayıcı değil)

Bağlayıcı metin `specs/draft/0024-approval-reduction.md` içindedir; bu sayfa yalnız spec dışına taşınan soruları ve 1. tur kapı bulgularının nereye katlandığını taşır.

## 0017 için açık sorular (bu spec'in metnini değiştirmez)

- **Q-1 (Type 1, anayasa) — 0017 b4: 0016 AC-29'un yalnız-oluşturma önyükleme istisnası kural 1'e yazılsın mı?** Bugün ilk `.agency/project.yml` yazımı imzalı spec olmadan geçer (0016, uygulandı) ama kural 1 bunu söylemez. Öneri: evet, ama `1. ` satırının içine değil, kural 1'in altına ayrı girintili bir satır olarak; çünkü lint o satırı sabitler (`harness/bin/lint.js:394`, `:449`) ve satırı değiştirmek `lint.js` ile `harness/test/lint-rules.sh`'ı (korunan küme; değişen test satırı PR'ı CEO'ya gönderir) değiştirmeyi gerektirir. 0017 içinde, Lane 3.
- **Q-2 (Type 1, anayasa) — 0017 b5: `.claude/rules/questions-bookstack.md` silinsin mi?** `desk.md`, geçerli `.agency/project.yml` olmayan her yerde onu yürürlükte tutar; bu repoda yok. Öneri: şimdilik silme; "masa yapılandırması olan yerde yerini desk.md alır" diye işaretle, her etkin projede masa yapılandırması olunca sil.

## Mimari notlar (spec §6'dan taşındı, bağlayıcı değil)

- **A. Kural 1'in son cümlesini düzenle** (reddedildi): sabitlenmiş `RULE1` (`harness/bin/lint.js:394`) ve `harness/test/lint-rules.sh:341-349` değişir: korunan küme, silinen test satırları (kural 4: CEO), daha büyük appsec yüzeyi.
- **B. Kural 1 aynen kalır, katlama kuralı `## Uncertainty` altına** (seçildi): aynı davranış, zorlama kodunda sıfır değişiklik; katlamalar imzalı dosyayı düzenlemediği için kural 1 doğru kalır. Maliyet: kural 1 tek başına uygulamadan sıkı okunur.
- Toplu hızlı spec tek `Unlocks:` satırı tutar (`lint.js:442` tek satır okur).
- Ayar yaması birleştirmeden sonra çalışır (rapor A-7 onu birleştirme onayıyla eşlemişti; temiz bir istisna-1 birleştirmesinde CEO adımı yoktur).

## Yorum (spec §1'den taşındı, bağlayıcı değil)

BA yorumu: CEO risk ya da para taşıyan kararları tutar (kapsam imzası, zarf eylemleri, HIGH+ güvenlik, sır sızıntısı, veri kaybı, anayasa kapsamı); muhasebe işleri için (sıkılaştırma yeniden imzası, boyut, bölme maliyeti, yalnız onun çalıştırabildiği kanıtlar) artık sorulmaz. Başarı: sonraki lane 3 işinde CEO boru hattına imzada, varsa kapsam yeniden imzasında ve zarf eylemlerinde dokunur.

## 2. tur katlama tablosu (appsec, `finding id -> section/AC`)

| Finding | Section / AC |
|---|---|
| Round-2 ayar yaması (S-01 devamı) | T-4b yeni gövde (sabit uygulayıcı `harness/bin/settings-patch.js`, yalnız izin verisi, CEO `y`, `main`'deki appsec-adlı commit'ten çalıştırma); REQ-11; §8 ayar satırı |
| Round-2 korunan küme LOW/INFO | T-13d son cümle (`harness/` veya korunan kümedeki teslimde kabul edilen LOW/INFO açık sayılır) |
| Summary uyumu | Summary: CEO-run hash kanıtının kaldırıldığı iddiası yok (satır 13 yalnız 0019 maliyetini sayar); değişiklik gerekmedi |

## 1. tur katlama tablosu (`finding id -> section/AC`)

Kaynak: ana oturumun aktardığı spec-critic, architecture-board ve appsec 1. tur bulguları ile ana oturum Type 1 kararları (2026-12-04).

| Finding | Section / AC |
|---|---|
| H-1 boyut | Summary "Change" -> §3/§7 işaretçisi; §14 Q-1/Q-2 bu dosyaya; §12 tablosu Work packets'e işaretçi; §13 ve Assumptions tekrarları silindi; dosya 25,600 bayt altında |
| H-2 tur tanımı, yalnız imza sonrası, "security hole", routing.md:58 | T-5 (round 1 = ilk geçiş, round 2 = ilk yeniden kontrol; toplu düzeltme turu = kapı başına bir tur); T-2 ve T-14 "after signature"; T-6 başlığı + AC-4 (`a security hole` -> `HIGH+`); REQ-4, REQ-5 |
| H-3 / F5 katlamayı yazan | T-1 (`business-analyst` ya da bulguyu açan kapı, mühendis asla; `Fold:` satırı rapor yolu + bulgu id taşır); T-13b; T-13e; REQ-1, REQ-3; §8 satır 1 |
| H-4 / F4 / S-02 yoklama izin listesi (Type 1) | T-4; T-13a satır 2; REQ-8; §8 yoklama satırı; Assumptions Type 1 |
| M-1 ayar AC'leri | T-4b son cümle (AC yalnız yama içeriğini kanıtlar, ara durum yazılır, geri alma = ters yama) |
| M-2 / F7 / S-05 toplu hızlı spec | T-3; T-12a (ayrık dosyalar, iş ekleme = yeniden imza, satır dosyaları `git log` ile, toplu tek QA, lane 1 dışına çıkan iş yeniden imzayla ayrılır); REQ-7; §8 toplu satırı |
| M-3 / F1 AC-12 izinli liste | AC-12; Work packets P-3 dosyaları |
| M-4 AC-14 grep çapaları | AC-14 |
| M-5 bölme tahmini | T-8 (`delivery-manager` planı, 1.5 x eşiği); REQ-9 |
| M-6 Size exception gerekçesi | T-13a satır 3 |
| M-7 önem ölçeği | T-1 (beş düzey, yüksek olan kazanır); T-13d; §8 satır 2 |
| M-8 paket adları | §12, Work packets (P-1..P-4) |
| L-1 3'ten fazla açık LOW | T-5; REQ-6; §8 satır 2 |
| L-2 / F6 diğer durma satırları, quality-office | Unlocks (+5 SKILL.md); T-14b; AC-10; T-13e + AC-9; T-1 okur listesi; Work packets P-2 |
| F2 AC-1 numstat | AC-1 (`git diff --numstat`, 2 eklenen 1 silinen) |
| F7 (architecture-board) eski kurallar | §10; Summary Delivery |
| F3 / S-03 kural 4 harfi harfine okuma (Type 1) | T-13d (`Accepted: <id>`); Summary Effect; Assumptions Type 1 |
| S-01 HIGH ayar yaması | T-4b (verilen metin aynen); T-9 işaretçi; T-13d; REQ-11; §8 ayar satırı |
| S-03 katlama kuralları | T-1 (yalnız ekler; çatışmada imzalı spec kazanır; teslimden önce `main`'deki folds dosyası geçersiz ve denetim bulgusu); §8 satır 1 |
| S-04 son turdan sonra commit yok | T-5; REQ-5; §8 "Endless fix loop" satırı |
| S-05 (appsec) T-14 metni | T-14 |
| S-06 kabul edilen ödünleşim | §8 "Enforcement diff" satırı Residual: `accepted trade-off (S-06)` |

Not: S-06'nın tam metni BA'ya aktarılmadı; G-1 satırına (zorlama farkı commit öncesi gösterilmez) bağlandı. Ana oturum doğrulamalı.
