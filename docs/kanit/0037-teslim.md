# Teslim kaydı: spec 0037 (okuma maliyeti)

- Spec: `specs/active/0037-reading-cost.md`, Lane 3, imzalı (Delta 1 sonrası yeniden imza, fbc8388; `approval.js verify` → `APPROVED`, AppSec ve audit)
- Dal: `spec/0037-reading-cost`
- Head: 5aae62e (gate raporları df67c4d üzerinde; zincir aşağıda)
- Tarih: 2026-12-21
- Proje desk config'i yok; bu kayıt CLAUDE.md "Uncertainty" gereği Rulings ve Assumptions'ı taşır.

## Ne gönderiliyor (Part C)
- `index-budget` lint kuralı: agent ve skill description en çok 200 karakter (fail), session dosyaları bütçesi aşılırsa `WARN  index-budget` (exit değişmez). Bütçe sabiti `SESSION_BUDGET = 33539` (31491 + 2048, §7.4). Kanıt: `lint-rules.sh` +13/-0; lint `ok    index-budget` (audit, 5aae62e).
- Türetilmiş birim sayıları (R-6): `helper.js` iki satır ve `detector.test.js` bir satır artık sabit rakam yerine dosyalardan türetilir; `site-data.js --check` sayfadaki `<N> agent` sayısı agent dosya sayısından farklıysa fail eder. Kanıt: QA tek-rakam probu (fail, sonra restore), `site map data is current`.
- Kabul satırı: `qa-verification`, `internal-audit`, `quality-compliance` playbook'larının `## Inputs` bölümüne "Criteria come from the signed spec file, read directly ..." satırı (+1/-0 her biri).
- Draft 0027 emekliye ayrıldı: `docs/kanit/0037-superseded-0027.md` (sha256 b88bf888...b58d, `0037-notes.md:126` ile eşit); `specs/draft/0027-read-tier.md` yok.

## Ne kaldırıldı ve neden (REQ-13)
Ölçüm iki parçayı da reddetti (`docs/kanit/0037-measure.md`); kaldırma F3-T1 commit'i b08d110'da yapıldı. `git grep` kalıntı taraması `specs/` ve `docs/kanit/` dışında boş.

| Parça | Ne idi | Karar veren sayılar | Sonuç |
|---|---|---|---|
| A | `harness/bin/brief.js` (derlenmiş brief, AGNCY-1) ve testi | toplam medyan 70.5% ham / 85.1% düzeltilmiş (sınır 70%); 0034 paketi 107.8% / 141.3% (sınır 100%); arm B kapsamı üç pakette de arm A'nın altında; iki arm B planında AC id eksik. Beş sınırdan dördünde FAIL; yalnız dispatch metni (2.4%-13.1%) geçti | FAIL, kaldırıldı |
| B | `reader` birimi (`haiku`), `reading-extraction` playbook'u ve eval seti | üç başarısız deneme; recall ve precision 100% yalnız 3/10, 2/10 ve 0/2 koşuda; reader medyan token Explore'un 88%-90%'ı (sınır 60%); son turda güvenlik soruları hâlâ başarısız. Kanarya değeri hiçbir cevapta görünmedi | FAIL, kaldırıldı |

Kaldırılan parçaların kaldırma öncesi kanıtı QA tur 2'de (eb14df2) kayıtlı: `BRIEF TESTS GREEN: 149 passed, 0 failed`, `TOOLS TESTS GREEN: 27 passed, 0 failed`, `EVAL SET OK (10 cases)`.

## Head zinciri
df67c4d → 7f1a618 → 5f55a4e → 5aae62e. df67c4d'den sonraki üç commit yalnız `docs/kanit/0037-*` dosyalarını değiştirdi (`0037-qa.md`, `0037-appsec.md`, `0037-folds.md`; hepsi ekleme). Kod veya kriter girdisi değişmedi. Audit full check'i (`CHECK GREEN (full)`), lint'i ve `site-data.js --check`'i 5aae62e'de yeniden koştu. Bu kayıt, `docs/kalite/0037-quality.md` ve `docs/kanit/0037-audit.md` commit'lenince head yine yalnız dokümanla ilerler.

## Denetim bulgularının kaydı
- **IA-01 (Stop and report):** Part B üçüncü başarısız denemeden sonra ana oturum CEO'ya sohbette (2026-12-20) `reader`'ın kaldırılacağını bildirdi ve dördüncü tur koşmadı; F3-T1 (b08d110) parçayı kaldırdı. Desk `save_work_summary` gönderilmedi: kalıntı olarak kaydedildi. (Ana oturumun beyanı; kalite ofisi sohbet ve desk kaydını göremez.)
- **IA-06 (AppSec AS-01):** CEO `tmp-0037-canary/` klasörünü 2026-12-21'de, AppSec AS-01'den sonra sildi. Audit full check'i klasör olmadan koştu. Klasörün yokluğu kalite ofisince de doğrulandı. Klasör hiçbir commit'te yok (`git log --all -- tmp-0037-canary` boş, AppSec).
- **IA-03 (kabul edilmiş kalıntı):** eb14df2 fix commit'i `reader`'a "20 kelimeden uzun alıntı: ilk 20 kelime + ` [cut]`" kuralını ekledi; bu REQ-9'daki "en çok 200 karakter, uzunu `[cut]` ile biter" kuralından sapar ve fold olarak yazılmadı. Etkisi yok: Part B bu kurala bağlı olmayan sınırlarda (token 88%-90%, sınır 60%) başarısız oldu ve birim kaldırıldı. Gelecekteki bir reader spec'i kesme kuralını açıkça yazmalı.
- **IA-05 (kabul edilmiş kalıntı):** `0037-notes.md:63-64` yeniden başlatma tarihi ve 0027 sha256 için hâlâ "not yet" der; ikisi de satır 124-126'da cevaplanmıştır (yeniden başlatma gerekmedi; sha256 kayıtlı). Eski metin, düzeltilmedi.
- **IA-07 (kabul edilmiş kalıntı):** (a) Explore tur 1'de farklı bir tool set ile (Bash, ToolSearch) koştu, §9'un eşleştirme kuralına aykırı; sapma measure'da kayıtlı ama fold değil. Hükmü değiştirmez: token sınırı her okumada FAIL. (b) AC-5'in "bilerek bozulmuş derleme `tools.sh`'i düşürür" gösterimi koşulmadı; `tools.sh` suite'i yapısı gereği çalıştırdığı ve parça kaldırıldığı için etkisiz.
- **IA-02:** 0036 kapanış commit'i 19465c3 `main`'e ulaşana kadar diff'te görünür; bkz. Rulings.
- **QA F-2 (fold):** AC-12'nin `specs/draft/0028-chore-agent.md` hâlâ var kontrolü yalnız ana checkout'ta yapılabilir (dosya untracked). Ana checkout'ta var (audit ve kalite ofisi).

## Rulings (Type 2)
- Ruling: Ölçüm arm A excerpt'i tek `cat` ile dosyadan beslendi; her arm A transcript'inin ilk API mesajı düşürülerek düzeltildi (fold M-3) — günümüz pratiğini temsil etmesi için — yanlışsa: Part A hükmü ham (70.5%) ve düzeltilmiş (85.1%) okumada aynı, FAIL.
- Ruling: Paketler ayrık dosyalarda paralel worktree'lerde koştu ve cherry-pick ile birleştirildi — duvar saati kazancı, dosya çakışması yok — yanlışsa: birleştirmede çakışma; full check yeşil olduğu için oluşmadı.
- Ruling: df67c4d üzerindeki gate raporları geçerli kalır, çünkü sonraki commit'ler yalnız `docs/kanit/0037-*` değiştirdi — kod ve kriter girdisi aynı — yanlışsa: gate'ler yeniden koşar; audit kontrolleri 5aae62e'de yeniden koştu.
- Ruling: 0036 kapanış commit'i 19465c3 `main`'e ulaşana kadar diff'te kalır (IA-02); bu yüzden `main` PR'ı CEO'ya gider (zaten R-6 ve §10 gereği CEO'nundur) — yanlışsa: CEO 0036 yollarını PR'da kabul eder ya da 0036 kapanışı önce `main`'e iner.

## Assumptions
- Type 1: yok.
- Spec'in kendi Assumptions bölümü (R-1..R-8, Type 3 draft 0027 taşıma) imzalıdır; R-1 ve R-3 Part A ve kabul satırı içindir; Part A kaldırıldığı için R-1 uygulanmadı.

## Gate özeti
| Gate | Head | Sonuç |
|---|---|---|
| QA tur 1 + tur 2 | df67c4d (tur 2 kanıtı eb14df2) | ALL CRITERIA PROVEN; F-1 kapalı, F-2/F-3 kalıntı |
| AppSec tur 1 | df67c4d | PASS (LOW 1 kapalı, INFO 5) |
| Internal audit tur 1 | 5aae62e | CLEAN |
| Quality office tur 1 | 5aae62e | COMPLIANCE READY (`docs/kalite/0037-quality.md`) |
