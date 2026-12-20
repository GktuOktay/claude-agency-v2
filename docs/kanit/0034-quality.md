# Kalite ve uyum kaydı: spec 0034 (guard takip işleri, 0032'ye), lane 3

Baş: e351e4b430d044b7340ed52b47076068c3f49cf5 (PR #89 -> `dev`). Kod başı: 79912638d27206d33cac5a55adaeef9a757de88b; sonraki commit'ler yalnız `docs/kanit/0034-*` ekler (`git diff --name-only 7991263..e351e4b` çıktısı `docs/kanit/0034-appsec.md`, `-folds.md`, `-qa.md`; başka yol yok).
Taban: 2793c9f. İmza: `approvals/specs__active__0034-guard-followups.md.sig.json` var; `shasum -a 256 specs/active/0034-guard-followups.md` = kayıttaki sha256 = `320ce53c127646dbe58b1f3743c7801fa3876be1fdb20ce897c72674ce5f777f` (eşleşiyor). Kriptografik imza doğrulaması CEO'nun açık anahtarını gerektirir; ajanlar anahtarı aramaz ya da okumaz, bu oturumda hiçbir birim imzayı doğrulamadı, bkz. G-5. (Önceki "no approval record" sonucu `verify <spec> <approvalsDir> <pub>` çağrısında son iki argümanın eksik olmasından geldi, `harness/approval.js` satır 5.)
Tarih: 2026-12-20.

Bu belge QA tablosunu (`docs/kanit/0034-qa.md`, "Kriter kanıt tablosu") kopyalamaz; REQ -> AC -> kanıt zincirinin kopuk halkalarını arar. QA tablosunun AC-9, AC-13 ve AC-14 satırları spec metnindeki kriterleri tarif etmiyor (aşağıda G-3); bu belge o satırları spec metninden yeniden okur. Hukuki görüş içermez. Testleri yeniden koşmadım.

## 1. İzlenebilirlik (REQ -> AC -> test/kanıt -> durum)

Test dosyası: `harness/test/guard.sh` (tablo güdümlü `i4`/`i4g` blokları). Tam koşu: QA tur 2, "GUARD TESTS GREEN: 3521 passed, 0 failed" (head 7991263).

| REQ | AC | Test / kanıt | Durum |
|---|---|---|---|
| REQ-1 | AC-1 | `guard.sh` S-43 `((`/`$((` vakaları, default ve auto; QA tur 2 AC-1; S-63 kapanışı (AppSec r2, üst düzey) | MET (kırma kanıtı yok, G-2; S-68 LOW açık: zsh'e verilen betik metni) |
| REQ-2 | AC-1 | Aritmetik okuma vakaları (`(( N = 1 << 4 ))` ...) AC-1 son cümlesi; QA tur 2 AC-1 | MET (kırma kanıtı yok, G-2) |
| REQ-3 | AC-2 | `-R` değersiz satırları, kırmızı CI'da ret, stub 2 sorgu; iki satır `A@@` -> `D@@` (AC-9 istisnası) | MET |
| REQ-4 | AC-3 | stub: `--repo=` ile 2 sorgu ya da 0 sorgu ve ask vakaları, `github.com` PR URL'si | MET |
| REQ-5 | AC-4 | stub `exec sleep 60` koşuları, tek ortak süre sınırı; QA tur 2 AC-9 satırı (gh süre sınırı); AC-4 spec satırı QA tablosunda "AC-9" etiketiyle | MET (QA tablo etiketi karışık, G-3) |
| REQ-6 | AC-5 | `gh pr -t x merge 5` vb., tür 1 ve tür 2 yeşil koşu | MET |
| REQ-7 | AC-6, AC-7 | betik metni tam okuma; S-62 (`eval` x300, foreach x300, 10 sn altında ask); AppSec r2 ölçümü: 81 ms ve 139 ms | MET (S-69 LOW, S-70 LOW açık) |
| REQ-8 | AC-7 | `bash -o pipefail -c`, `-ce`, `<<`, `<<<`, `git submodule [options] foreach` satırları | MET (S-64 LOW, S-68 LOW açık; S-66 INFO) |
| REQ-9 | AC-8 | `GH_REPO`/`GH_HOST` satırları (yeşil ask, kırmızı ret, stub sorgu sayıları); AppSec r2: kırmızı CI'da `GH_HOST=ghe.com gh pr merge 5` ret -> ask (S-67, kayıt satırı) | MET (S-67 satırı `docs/kanit/0034-teslim.md` satır 19'da, G-6 kapalı) |
| REQ-10 | AC-9 | `git diff 2793c9f..HEAD -- harness/test/guard.sh`: tek dosya, silinen satır 2 (yalnız imzalı istisna satırları); `grep -cE '^t "'` taban 275, baş 275 (ben ve iç denetim); yeni `envelope(`/`refuse(` metni taraması: iç denetim | MET (AC-9 metin taraması benim tarafımdan koşulmadı, iç denetim kaynak) |
| REQ-11 | AC-14 | `git commit -m x` ve `symbolic-ref` takılan stub: ask; çıkış 128 stub: no opinion; tam koşu yeşil | MET |
| REQ-12 | AC-7, AC-8 | `git submodule foreach 'P'` ask; S-65: `foreach 'gh pr merge 5'` yeşil ve kırmızı CI'da ask, stub günlüğünde 0 `gh` çağrısı (AppSec r2) | MET (S-71 INFO: kırmızı CI'da ret -> ask, kayıt satırı `docs/kanit/0034-teslim.md` satır 20'de, G-6 kapalı) |
| REQ-13 | AC-13 | `git diff 2793c9f..7991263 -- .github/workflows/check.yml`: tam bir `-    timeout-minutes: 10` ve bir `+    timeout-minutes: 20` (ben). CI `check` e351e4b: 10 dk 14 sn, sınır 20 dk | MET |
| (REQ'siz) | AC-10 | Test-önce sırası: yedi çift commit sırası `git log` ile (QA tur 2). Kırmızı -> yeşil koşu yalnız son üç çift için: 2f8f33a 48 FAIL -> 4052149 0 FAIL; 5980188 80 FAIL -> 63f8dd8 0 FAIL; 72f9474 24 FAIL -> 971ca57 0 FAIL | MET kısmen: ilk dört çift yalnız commit sırası (G-1) |
| (REQ'siz) | AC-11 | Dosya listesi: `.github/workflows/check.yml`, `harness/README.md`, `harness/guard.js`, `harness/test/guard.sh`, spec, `docs/kanit/0034-*` (ben, `git diff --name-only 2793c9f..HEAD`); silinen test satırı 2 (AC-9 satırları); CI e351e4b `check` SUCCESS; `check --fast` yeşil: QA tur 2 (tam küme koştu, "teslim kanıtı değil") | MET (yerel `check --fast` ana checkout'ta kırmızı, G-4) |
| (REQ'siz) | AC-12 | `grep -c '^| G-43 ' harness/README.md`: taban 0, baş 1 (ben). G-42 satırı S-39, S-41, S-42, S-43, O-2, O-4, O-5, `GH_REPO`, `GH_HOST` adlarını taşıyor (ben, grep). G-43 satırı (1) (2) (5) (7) (8) (9) maddelerini taşıyor (ben) | MET |

AC-13 ve AC-14 bu tabloda REQ-13 ve REQ-11 altında; spec REQ listesinde AC-12 (belge) ve AC-9/10/11 için REQ yok (süreç kriterleri). Bu bir kopukluk değil, spec yapısı.

### Kopukluk kontrolleri
- Yetim test: yok. `guard.sh` içinde `t "` satırı eklenmedi (275 = 275); yeni vakalar `i4`/`i4g` blokları ve S-62/S-63/S-65 ek vakaları, hepsi AC ya da fold etiketli (QA tur 2, AC-10 FAIL satırı adları).
- Testsiz gereksinim: yok. REQ-1..REQ-13'ün hepsi bir AC'ye ve en az bir guard.sh vakasına bağlı. Zayıf kanıt: kırma sınaması yok (G-2).
- Eski commit'e ait kanıt: QA tur 2, AppSec r2 ve iç denetim 7991263'ü adlandırıyor; kod o günden beri değişmedi, kod başı geçerli. QA ve AppSec tur 1 (60ff977) raporları `-r1` dosyalarında, geçersiz kabul edilir. CI e351e4b üzerinde, yani PR başında.
- Fold izleme: her fold gate raporu ve bulgu kimliği taşıyor (S-62, S-63, S-65, Q-1 kapanış; S-64, S-66, S-68, S-69, S-70, Q-3 kalan risk; S-67, S-71, Q-2 kayıt). Kapanış fold'ları kodda ve testte karşılık buluyor (AppSec r2: S-62, S-63 üst düzey, S-65 kapandı; QA tur 2: Q-1 README cümlesi kalktı).
- Fold hatası: Q-3 fold'u imzalı istisnayı AC-8 diye anıyor; imzalı istisna AC-9'dadır (spec metni). Fold yalnız eklemedir, imzalı metin geçer; kayıt hatası (G-7).
- Fold hatası: S-66 fold'u "G-43 satırına eklenecek" der; satırda S-64, S-66, S-68, S-69, S-70 yok. Fold "sonraki README değişikliğinde" diyor, engel değil (G-8).

## 2. Uyum kontrol listesi (hukuki görüş yok)

| Madde | Durum | Kanıt |
|---|---|---|
| Yeni bağımlılık / lisans | NOT APPLICABLE (değişiklik yok) | `git diff --name-only 2793c9f..HEAD` içinde `package.json`, lock, `.csproj`, `requirements`, `go.mod` yok; AppSec r2 "yeni bağımlılık yok" |
| Kişisel veri (spec §11 "None") | NOT APPLICABLE | Spec veri toplamıyor; harness sertleştirmesi |
| Gizli bilgi | MET | AppSec r2: farkta anahtar ya da token yok; fark satırlarında `ghp_`/`token`/e-posta kalıbı taraması (ben) boş |
| AppSec sonucu | MET | r2 (7991263): CRITICAL 0, HIGH 0, MEDIUM 0, LOW 3 (S-68, S-69, S-70), INFO 1 (S-71), karar PASS |
| CI | MET | `gh pr view 89`: `check` COMPLETED SUCCESS, 2026-12-19T18:32:24Z -> 18:42:38Z (10 dk 14 sn, sınır 20 dk), `headRefOid` e351e4b |
| Erişilebilirlik, mağaza kuralları | NOT APPLICABLE | Arayüz ya da mobil iş yok |
| Hukuki inceleme gerektiren madde | Yok | Avukat gerektiren konu bulunmadı |

### Kalan riskler ve CEO'ya yönlendirme
`harness/` altında değişiklik ve `harness/test/guard.sh` ile `.github/workflows/check.yml` içinde değişen satırlar var: `main` birleştirmesi CEO'ya gider (CLAUDE.md kural 4, istisna 1 uygulanmaz; spec §10 aynısını yazıyor). 2026-12-20 tarihli CEO sohbet onayı yalnız kalan riskin kabulüdür; `main` birleştirme onayı değildir.

| Bulgu | Derece | Kayıt yeri | Durum |
|---|---|---|---|
| S-64 (`git checkout` betik metni içinde, sonra çıplak push sessiz) | LOW | folds, appsec r1 | CEO 2026-12-20 sohbette kabul etti; sonraki guard spec'i |
| S-68 (zsh'e verilen betik metninde `((` okuması) | LOW | folds, appsec r2 | aynı kabul |
| S-69 (tekilleştirme anahtarı ikinci dereceden; 170 KB'da 60 sn) | LOW | folds, appsec r2 | aynı kabul |
| S-70 (tırnaklı `eval` sessiz) | LOW | folds, appsec r2 | aynı kabul |
| Q-3 (iki test satırı `A@@` -> `D@@`) | LOW | folds, qa r2 | aynı kabul; satırlar `harness/test/` altında, PR'yi CEO'ya gönderir; imzalı istisna AC-9 |
| S-66, S-71, S-67, Q-2 | INFO | folds | kabul / kayıt satırı |

Açık MEDIUM yok. Açık LOW 5 ("3'ten fazla LOW CEO'ya" kuralı): CEO'ya gitti ve kabul edildi (sohbet kaydı, ana oturumun bildirimi; dosya kaydı yok, G-9). CLAUDE.md "Stop and report" bu kabulle aşılıyor; kural 4 envelope onayı değil.

Uyum sonucu: COMPLIANCE READY (açık NOT MET ya da LAWYER REQUIRED yok). Kalan riskler uyum değil güvenlik riski.

## 3. Boşluklar

| # | Derece | Boşluk | Düzeltme |
|---|---|---|---|
| G-1 | LOW | AC-10: ilk dört test/fix çifti (c9b40cf/16a6ce7, 9efcc1e+f984310/8e940dc, f0dd047/fc82275, 16e93dd/fdc7376) için tek tek kırmızı -> yeşil koşu kanıtı yok, yalnız commit sırası. Spec "worktree'de her yeni vaka başarısız olur" der | Kabul edilen kanıt sınırı; CEO'ya bildirilsin |
| G-2 | LOW | Kırarak sınama kanıtı yok (kapı reddetti): S-43, `-R`, gh süre sınırı, betik metni okuma düzeltmelerinin testinin kırılabilirliği gösterilmedi; yalnız okuma ve yeşil koşu | Sonraki spec'te kontrollü kırma; bu teslimde kanıt boşluğu olarak kalır |
| G-3 | INFO | QA tablosunda AC etiketleri kaymış: "AC-9" satırı AC-4 (gh süre sınırı) ve REQ-10 metnini karıştırıyor; "AC-13" satırı dosya listesi ve Unlocks karşılaştırmasını söylüyor (spec AC-13 workflow limiti, dosya listesi AC-11); "AC-14" satırı fold sahipliğini söylüyor (spec AC-14 `git commit` süre sınırı). Bu belge satırları spec metninden yeniden okudu | QA tabloyu düzeltsin ya da delivery kaydı not düşsün |
| G-4 | INFO | Ana checkout'ta `harness/bin/check --fast` kırmızı (lint, lint rules, desk.sh, tool-watch PB-1). `git status --short harness` boş: `harness/` altında commit edilmemiş değişiklik yok. Commit edilmemiş değişiklikler `.claude/settings.json` ve `docs/architecture/STACK.md`. Aynı örüntü 0032 G-6'da yazılı. Ben desk.sh nedenini izlemedim | QA tur 2 temiz worktree'de `CHECK GREEN` (tam küme) ve CI yeşil; kanıt CI başıdır |
| G-5 | INFO | Onay kaydı var; spec sha256 = kayıttaki hash (`320ce53c...f777f`, kendim karşılaştırdım). İmzanın kendisi doğrulanmadı: CEO'nun açık anahtarı gerekir, ajanlar okumaz. Önceki "no approval record" çıktısı `verify` çağrısında `<approvalsDir> <pub>` argümanlarının eksikliğindendi | Birleştirmeden önce CEO ya da izinli bir araç tam `approval.js verify <spec> <approvalsDir> <pub>` çalıştırsın. Hash uyuşmazlığı olsaydı CRITICAL olurdu; uyuşuyor |
| G-6 | INFO (KAPALI) | S-67 ve S-71 fold'ları teslim kaydı istiyordu. `docs/kanit/0034-teslim.md` artık var (git'te henüz izlenmiyor) ve satır 19 (S-67) ile 20 (S-71) fold metniyle uyumlu iki davranış değişikliğini yazıyor | Yok; dosya commit edilince kalıcı olur |
| G-7 | INFO | Fold Q-3 imzalı istisnayı "AC-8" diye anıyor; doğrusu AC-9 | Teslim kaydında doğru AC'yi yaz |
| G-8 | INFO | README G-43 satırında S-64, S-66, S-68, S-69, S-70 yok (S-66 fold'u eklenmesini istiyor) | Sonraki `harness/README.md` değişikliği; bu turdan sonra kod kaydı yapılamaz |
| G-9 | LOW | CEO'nun 2026-12-20 sohbet kabulü (5 LOW) dosyada kayıtlı değil, ben yalnız ana oturumun bildirimini okudum | Teslim kaydına tarih ve kapsamla yaz; bu kabul `main` birleştirme onayı değil |
| G-10 | INFO | AC-9 yeni `envelope(`/`refuse(` metni taraması, yeni `>20` dk CI için bir sınır ve diğer iç denetim doğrulamaları iç denetim yanıtından alındı; ben yalnız `t "` sayısı, silinen satır sayısı, workflow farkı, README sayıları ve dosya listesini yeniden saydım | - |

Engelleyen boşluk yok. HIGH ya da MEDIUM boşluk yok.

## 4. Karar

**READY FOR DELIVERY** (`dev` için, PR #89). `main` birleştirmesi CEO'ya gider: `harness/` ve `harness/test/guard.sh` ile `.github/workflows/check.yml` değişiyor (istisna 1 uygulanmaz), 5 kabul edilmiş LOW açık sayılır (S-64, S-68, S-69, S-70, Q-3). CEO'nun 2026-12-20 sohbet kabulü yalnız kalan riski kapsar. G-5 (imzanın kriptografik doğrulaması, CEO anahtarıyla) birleştirmeden önce çalıştırılsın; hash eşleşmesi kontrol edildi.

## Doğrulanmadı
- Test paketleri yeniden koşulmadı; QA tur 2 ve AppSec r2 çıktıları kaynak alındı.
- `npm ls` / lisans listesi alınmadı: bağımlılık dosyası değişmedi.
- İmzanın kriptografik doğrulaması (açık anahtar gerekir; hash eşleşmesi doğrulandı) ve AC-9 metin taraması bu oturumda doğrulanmadı (G-5, G-10).
- Yerel `check --fast` kırmızılığının nedeni (desk.sh) izlenmedi (G-4).
