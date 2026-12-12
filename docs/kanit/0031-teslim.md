# Spec 0031 teslim kaydı: agency-tower ayrımı

Denetlenen head: `e15eb40ab8199dd681a81ae2cbaff7457b669e6f` (PR #76, spec/0031-docs -> dev). Kaynaklar: `specs/active/0031-agency-tower-split.md` (§3, §5, §11), `docs/kanit/0031-qa.md`, `0031-appsec.md`, `0031-split.md`, `0031-remote.md`. QA tablosu kopyalanmadı; aşağıda yalnız zincir ve durum var.

## 1. İzlenebilirlik: gereksinim -> kriter -> kanıt

| REQ | AC | Kanıt | Durum |
|---|---|---|---|
| REQ-1 yeni repo | AC-5 | QA: `ls-remote` yalnız `HEAD` ve `refs/heads/main`; `0031-remote.md` | PASSED at F; `<T>` tekrarı BEKLİYOR |
| REQ-2 ağaç özdeş | AC-1, AC-3, AC-15 | QA: split `147521b3…` = `<split>`, ağaç `93ed30f9…`; 133 = 133 satır, sha256 eşit; AC-15 250 D + 8 M | PASSED |
| REQ-3 geçmiş yeniden yazılmaz | AC-4 | AppSec: ref özeti kendi koşumunda öncesi = sonrası; P2 ölçümü `0031-split.md` beyanı | UNPROVEN (QA tarafından; P2 kaydına bağlı, geriye dönük ölçülemez) |
| REQ-4 yazma yalnız CEO | AC-5 (talimat) | Yalnız talimat (§8); QA ve AppSec yalnız okudu | PASSED (talimat düzeyi) |
| REQ-5 sır taraması | AC-2 | QA ve AppSec bağımsız: 13 desen 0, adres allow-list dışı 0 | PASSED |
| REQ-6 private | AC-5 | `gh repo view`: `PRIVATE main` (QA, AppSec) | PASSED at F; `<T>` BEKLİYOR |
| REQ-7 yol dondurma | AC-6 | Bugünkü durum PASSED; P2 ve P4 başlangıç anları QA'ca yeniden ölçülemez | PASSED (bugün); geçmiş anlar UNPROVEN |
| REQ-8 izlenen dosya yok | AC-7, AC-13 | AC-7 PASSED; AC-13 aşağıda | AC-7 PASSED; AC-13 BEKLİYOR |
| REQ-9 klon eş sonuç | AC-14 | QA: 112 dosya / 1053 test, 0 fail; `roster:check` rc 1 her iki tarafta aynı | PASSED |
| REQ-10 tool watch | AC-8, AC-9, AC-13 | `0 4`, `1 2`; 250 -> 246 | AC-8, AC-9 PASSED; AC-13 BEKLİYOR |
| REQ-11 belge işaretleri | AC-10, AC-11, AC-12 | AC-10, AC-11 PASSED; AC-12 bkz. A-1 | PASSED (A-1 kapandı) |

Kopuklar: yetim test yok; testsiz gereksinim yok. Eski kanıt: AC-4 ve AC-6'nın P2 anı, bu head'in öncesine ait (UNPROVEN olarak yukarıda). `docs/kanit/0031-folds.md` yok.

## 2. Test head'inde bekleyenler
- AC-13: `<T>` (test dalı head'i) yok. Ön koşu `e15eb40`'ta `CHECK GREEN (full)`; `<T>`'de temiz checkout'ta tam `harness/bin/check` ve her CI kontrolünün `success` sonucu bekleniyor.
- AC-5 tekrarı: QA `<T>`'de `ls-remote` ve `gh repo view` ölçümünü yinelemeli.

## 3. Uyum (hukuki görüş değildir; hukuk değerlendirmesi avukata aittir)

| Madde | Durum |
|---|---|
| Kişisel veri | Taşınan geçmişte git yazar ve committer üst verisi var: 332/332 adres `users.noreply.github.com` adresi, tek ad (repo sahibi); 158 `Co-Authored-By` hepsi `noreply@anthropic.com` (AppSec, QA). Özel alan (kimlik, sağlık, ödeme, konum, çocuk) yok. Gizlilik metni gerekmez: ürün verisi toplanmıyor. MET (kanıt: AC-2) |
| Görünürlük | Yeni repo `PRIVATE`, 1 ortak çalışan, 0 deploy key, 0 webhook, 0 fork, Pages yok (AppSec). Bu repo ise public: kulenin ayrılmaya kadarki geçmişi burada public kalır, mevcut CEO kararı `docs/KARARLAR.md:205-206`. MET (kanıt) ve bilinen kalıntı (AppSec F-01) |
| Bağımlılık lisansları | Kaynak: taşınan ağacın `package-lock.json` `license` alanı (`5a5d730`, 124 giriş; kayıt defteri çıktısı değil, ağ yok). MIT 79, Apache-2.0 25, MPL-2.0 12, BSD-3-Clause 2, BSD-2-Clause 2, ISC 2, BlueOak-1.0.0 1, 0BSD 1. GPL/AGPL/SSPL: 0. `package.json` `private: true`, kendi lisans alanı ve LICENSE dosyası yok. MPL-2.0 (12 paket) dosya düzeyinde karşılıklı paylaşım koşulu taşır; kule dağıtılmıyor, private. Yorum avukata: LAWYER REQUIRED yalnız kule ileride dağıtılırsa. Şimdi için NOT APPLICABLE (dağıtım yok; spec §11 "public release out of scope") |
| Yeni lisans | Yok, aynı kod ve sahip (spec §11). MET |
| Mağaza kuralları | NOT APPLICABLE (mobil iş yok) |
| Erişilebilirlik | NOT APPLICABLE (ekran yok, spec §4) |
| AppSec | PASS at `e15eb40`, CRITICAL 0 / HIGH 0 / MEDIUM 0 / LOW 0 / INFO 3 |

Sonuç: OPEN ITEMS (2): AC-13 ve AC-5 tekrarı (`<T>`). Hukuk gerektiren madde yok.

## 4. Kayıtlar
- **İç denetim (tur 1):** CLEAN at `e15eb40`, MEDIUM+ yok.
- **A-1 LOW, KAPANDI (2026-12-12):** AC-12 ilk okumasını ana oturum yapmıştı. Ayrı bir birim `list_issues` ile yeniden okudu: AGNCY-41, 42, 43, 44; her başlık tam bir kez.
- **A-3 LOW:** CB-5 aralıklı kırılır (ürün yarışı); düzeltme spec 0032. QA N-1: `<P4>` 6 koşuda 3 yeşil, `<P4>^` 6 koşuda 5 yeşil; `<P4>^`'de de kırıldığı için P4 kaynaklı değil.
- **A-4 INFO:** `harness/test/tool-watch.sh:685`, 50 ms p95 testinin payı az (38-43 ms ölçüldü).
- **Ruling:** ana oturum P5'i commit etti ve architecture-board düzenlemesinden sonra üç STACK.md cümlesinin her birinin önüne nokta koydu; diff `3 3` kaldı. Neden: okunabilirlik. Yanlışsa maliyet: tek satır geri alma.
- **AppSec INFO F-01:** bu repo public; kulenin ayrılmaya kadarki geçmişi burada public kalır (`docs/KARARLAR.md:205-206`). **F-02:** `.claude/launch.json:9` hâlâ eski yolu söylüyor (bilinçli, kuralı değiştirmiyor). **F-03:** `tool-watch.sh` ara sıra düşüyor (satır 371 ve 685); bu değişiklikten kaynaklanmıyor. CB-5 nedeni yük değil, `tool-watch` içindeki başlangıç yarışı (iç denetim A-3), düzeltme spec 0032.
- **CEO kararı Q-1** (silinen ve değişen test satırları): spec §14, Seçenek A, 2026-12-12. TabTab karar kaydı açılmadı: ajanların karar yazma işlemi yok; kayıt imzalı spec ve bu dosyadır.
- **QA notları:** N-2 `roster:check` rc 1 her iki düzende aynı (kulenin işi, kapsam dışı).

## 5. CEO'da kalan adımlar
- C-4: YAPILDI. PR #79, `test` -> `main`, birleştirme `f779f54`, 2026-12-12; ağaç `<T>` ile aynı.
- C-5: gerekmiyor; CEO yerel kule kodunun gidebileceğini söyledi (2026-12-12), ana checkout'ta `showcase/` yok.

## 6. `<T>` kapanışı (2026-12-12)
`<T>` = `e2f257df39dace5043af6acd8dc257d83b298ecb`. `e15eb40`'tan farkı yalnız üç eklenen rapor (`0031-appsec.md`, `0031-qa.md`, `0031-teslim.md`).
- **AC-13 PASSED (QA):** temiz checkout, kule klonu yok, tam kontrol `CHECK GREEN (full)`. CI: push koşusu 48977122524 `success`; PR koşusu 48979619211 1. denemede CB-5 ile düştü (A-3), testte değişiklik yapılmadan 2. denemede `success`.
- **AC-5 PASSED (QA):** yalnız `HEAD` ve `refs/heads/main`, ikisi de `147521b395074b4f72d46893c34bc2f79dfb88bb`; `PRIVATE`, `main`.
- **AppSec farkı PASS:** düzeltme gerektiren bulgu yok; `.github`, `approvals`, `harness/keys` değişmedi.

## Sonuç
Açık madde yok. AC-4 ve AC-6'nın geçmiş anları QA'ca UNPROVEN, P2 kaydına dayanıyor (iç denetim kabul etti).
