# Spec 0036 teslim kaydı: süreç standartları (görev kodu, issue şablonu, handback şekilleri, soru paketi)

Durum: kalite ofisi turu 1, 2026-12-20. Spec 0036, Lane 3. Kod head'i `f262d35`, uç `f06beb0`, taban `origin/dev` (`fe02b38`). QA, AppSec ve denetim geçti. Birleştirme (`test` -> `main`) CEO'nun.

## Ne teslim edildi
- Şablonlar: `templates/issue.md` (yeni), `plan.md` ve `spec-tam.md` görev tabloları (Code, Depends on, Blocks), `handoffs.md` (yeni, 2370 bayt; şekil A, B, C, soru paketi, başlangıç/bitiş listesi).
- Kurallar ve playbook'lar: `routing.md` (E-1..E-5), `desk.md` (E-6), `terse-mode.md` (E-7), `qa-verification` (E-8), `delivery-management`. Üç kural dosyası toplamı 18.240 -> 18.147 bayt (-93).
- Kod: `harness/desk-hook.js` soru paketi denetimi (`recommendation_missing`, `question_multiple`, `question_too_long`), yalnız `main()` açar; yeni `question.test.js` (45 kontrol), `desk.sh` +2 satır, `harness/README.md` bilinen boşluklar.

## İzlenebilirlik (REQ -> AC -> kanıt)
Kanıt tabloları QA (`0036-qa.md`) ve denetimdedir; burada çoğaltılmadı. REQ -> AC eşlemesi spec metninden çıkarıldı (spec satır satır eşlemez).
| REQ | AC | Kanıt | Durum |
|---|---|---|---|
| 1, 2 | 2, 3 | QA AC-2, AC-3; lint `spec-template`, `texts-0004` yeşil | MET |
| 3 | 3 | QA AC-3 (bağımlı görev açıkken gönderilmez) | MET |
| 4, 5, 6 | 1, 3 | QA AC-1; denetim AC-1 | MET |
| 7, 8, 9, 10 | 4, 5 | QA AC-4 (2370 bayt, A/B/C), AC-5 (E-1) | MET |
| 11 | 7, 14 | QA AC-7 (E-8), tam check `CHECK GREEN (full)` rc=0 | MET |
| 12, 13 | 3, 5, 7 | QA AC-3, AC-5, AC-7 (E-4; canlı izleme yok) | MET |
| 14, 15 | 5 | QA AC-5 (E-2, E-3), denetim AC-5..7 | MET |
| 16 | 4, 6 | QA AC-4, AC-6 | MET |
| 17 | 9..13 | `question.test.js` 45/0, süreç olarak çalışan hook; tabtab sahte sunucuda 1 istek | MET |
| AC-8, AC-14 | 8, 14 | bayt ölçümü üç kişide aynı (QA, denetim); `site-data --check` rc=0 | MET |
Kırıklar: yetim test yok (`question.test.js` AC-9..13'ün hepsine bağlı); testsiz kriter yok; eski kanıt yok (kod `f262d35`'ten sonra yalnız `docs/kanit/` dosyaları eklendi). Tek kanıt boşluğu: A-2 (aşağıda), kriteri UNPROVEN yapmaz, AC-9..13 testlerinin önceki commit'te 27 FAIL vermesi bağımlılığı gösterir.

## Kontroller
- Tam check, `f262d35`: rc=0, `CHECK GREEN (full)`, 0 FAIL; HARNESS 178/0, HOST GATE 707/0, desk-tabtab 207/0, hook 51/0, settings 27/0, question 45/0 (QA, `scratchpad/check-full.log`).
- `sh harness/test/desk.sh`, `f06beb0`, denetim: rc=0, question 45/0, 0 SKIP (`scratchpad/audit36-desk.log`).
- CI `f262d35`: başarılı (run 50642023314). CI `f06beb0`: denetim anında sürüyordu; bu kayıt sonucunu görmedi, PR başlığında doğrulanmalı.
- `harness/test/` diff: 214 satır eklendi, 0 silindi veya değişti. Test zayıflatma, silme, atlama yok.

## Uyum kontrol listesi (hukuki görüş değildir)
- Kişisel veri: NOT APPLICABLE (spec bölüm 11: kişisel veri yok). Not: hook'un yerel `rejected` kaydı (0600) reddedilen satırı saklar; dosya içeriği hiç saklanmaz; ad kuyruğu için S-01. Hukuki değerlendirme avukata.
- Bağımlılık lisansları: NOT APPLICABLE (denetim: bağımlılık değişikliği yok; `package` diff'i yok).
- Mağaza kuralları: NOT APPLICABLE (mobil iş yok).
- Güvenlik: AppSec pass, `f262d35`, açık bulgu 2 (INFO).
- Sonuç: COMPLIANCE READY (0 açık NOT MET, 0 LAWYER REQUIRED).

## Rulings (spec, Type 2)
- R-1: handback sınırı 10 satır; önceki 25 satır kararını değiştirir. Bu kayıt kararı taşır; denetim `docs/KARARLAR.md` içinde girdi bulamadı (A-5). Desk kaydı sorgulanmadı. Bu kayıt A-5'i kapatır.
- R-2 gate raporları tam; R-3 tek şablon; R-4 denetim `main()`'de açılır, `handle()` varsayılanında kapalı (README yazar); R-5 "çok soru" = başlıkta iki `?`; R-6 gövde 5 satır ve 1.500 karakter; R-7 yeni test dosyası; R-8 tam test çıktısı scratchpad'e; R-9 `software-architect` geçişi yok (board bölüm 6'yı onayladı).
## Assumptions (spec)
- A-1 lane 1 işler tek faz F1, issue gerekmez. A-2 denetim, hook ve geçerli desk yapılandırması olan her projede, iki backend'de geçerli. A-3 `templates/` diğer projelere kurulmaz, E-1 şekil B alanlarını adıyla sayar. A-4 diğer taslaklar bu dosyalara dokunuyor; sonraki teslim güncel metni okur.

## Folds (bağlayıcı, çelişkisiz)
`0036-folds.md`: QA F-1 (A-1 düzeltmesiyle "tırnaklı ad kuyruğu hariç, bkz. S-01"), F-2, A-2 (kimlik verildi), S-01, S-02 (ertelendi), A-3, A-5. F-1 ve S-01 artık çelişmiyor; hiçbiri `Unlocks:`, lane veya kriteri değiştirmiyor. Not: dosyayı hangi birimin yazdığı git'te görünmez (denetim).

## Açık kalan artıklar
- A-2 (LOW): hook testlerinin mutasyon sondası koşulmadı (gate reddetti); sonraki hook spec'inde koşulur.
- S-01 (INFO): tırnaklı `@"ad boşluklu"` dosya adının kuyruğu yerel kayıtta kalır; içerik asla. Düzeltme: sonraki hook spec'i.
- S-02 (INFO): issue "secret scan" maddesi yalnız Anthropic anahtarı ve özel anahtar başlığını yakalar; ayrı spec.

## Birleştirme CEO'nun
`test` -> `main` PR'ı CEO'ya gider, nedenleri: (1) `0036-gates-r1.md` ve `0036-notes.md` `Unlocks:` ve iş paketi dışında (CLAUDE.md kural 4, istisna 1); (2) `harness/` dosyaları değişti, kural 4 AppSec raporunda "açık bulgu yok" ister, S-01 ve S-02 açık; (3) zincir raporları `f262d35` adını taşıyor, `main` PR head'ini adlandırmalı; (4) `f06beb0` CI sonucu bu kayıtta doğrulanmadı. Bu teslim kaydı ve folds dosyası commit edilmedi.

## Çalıştırılmadı
Kalite ofisi bu turda test koşmadı, tam check çalıştırılmadı; kanıt QA ve denetimden alındı. Desk (TabTab) kayıtları sorgulanmadı.
