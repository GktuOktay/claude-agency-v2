# Kalite ve uyum kaydı: spec 0037 (okuma maliyeti)

Head: 5aae62e6f8b829ff1ab6f42089de0af49daafec8 | Dal: `spec/0037-reading-cost` | Lane 3 | Tarih: 2026-12-21 | Tur: 1
Girdiler (doğrudan okundu): imzalı spec `specs/active/0037-reading-cost.md` (§3, §5, §9, §11), `docs/kanit/0037-qa.md` (tur 1 df67c4d, tur 2 eb14df2), `0037-appsec.md` (df67c4d), `0037-audit.md` (5aae62e), `0037-folds.md` (bağlayıcı, M-1..M-6, F-1..F-3), `0037-measure.md` (yalnız hükümler), `0037-notes.md`.
QA tablosu tekrarlanmadı; her satır QA/audit kanıtına referans verir. Bu kayıt REQ → AC → kanıt zincirini ve kopuk halkaları gösterir. Kanıtı bu birim üretmedi; yalnız şunları kendim doğruladım: head SHA, net diff dosya listesi (`git diff --name-status --no-renames origin/main...5aae62e`, 22 giriş), `tmp-0037-canary/` ve `specs/draft/0027-read-tier.md` yok, `specs/draft/0028-chore-agent.md` var (ana checkout).

Ölçüm hükümleri (`0037-measure.md` §Verdicts): Part A FAIL, Part B FAIL. REQ-13 gereği A ve B kaldırıldı (b08d110); Part C gönderilir. Spec §5 satır 46: kaldırılan parçanın AC'leri kayıtlı kaldırma-öncesi koşu ve AC-12 ile kanıtlanır.

## 1. İzlenebilirlik (REQ → AC → kanıt)

| REQ | Parça | AC | Kanıt | Durum |
|---|---|---|---|---|
| REQ-1 (brief çıktısı birebir) | A | AC-1 | QA tur 2 (eb14df2): `BRIEF TESTS GREEN: 149 passed, 0 failed`, `parsed 27/32` (5 grammar bulgusu, fold M-2); fold M-1 (9f08d0a) | KALDIRILDI, kaldırma öncesi kanıtlı |
| REQ-2 (refers-to, fold satırları) | A | AC-1 | QA tur 2, AC-1 satırı | KALDIRILDI, kaldırma öncesi kanıtlı |
| REQ-3 (exit 2 hata sınıfları) | A | AC-2 | QA tur 2, AC-2 satırı (her sınıf ok) | KALDIRILDI, kaldırma öncesi kanıtlı |
| REQ-4 (`--check` yeniden derleme) | A | AC-3 | QA tur 2, AC-3 satırı | KALDIRILDI, kaldırma öncesi kanıtlı |
| REQ-5 (`--manifest`) | A | AC-4 | QA tur 2, AC-4 satırı | KALDIRILDI, kaldırma öncesi kanıtlı |
| REQ-6 (yazma/ağ/child process yok) | A | AC-5 | QA tur 2: `TOOLS TESTS GREEN: 27 passed, 0 failed`, statik grep 0. Bozuk-derleme gösterimi koşulmadı (IA-07 b) | KALDIRILDI, kaldırma öncesi kanıtlı (kalıntı IA-07) |
| REQ-7 (routing'de brief komutu) | A | doğrudan AC yok; AC-12 (yokluk) | AC-12 residue `git grep` boş (QA tur 1, audit yeniden koştu) | KALDIRILDI, yokluk kanıtlı |
| REQ-8 (doğrulayıcılar imzalı spec'i okur) | C | AC-12 (kabul satırı) | QA AC-12: satır 3 SKILL.md'de birer kez (+1/-0); audit AC-12 yeniden koştu | MET |
| REQ-9 (reader çıktı sözleşmesi) | B | AC-7, AC-8, AC-10 | QA tur 2 AC-7 (`ok agents/reader.md: valid`, `EVAL SET OK (10 cases)`); audit eb14df2 okuması (§7.2 dizeleri, ~55 satır, `UNLOCK_CALLERS` dışı); measure B FAIL | KALDIRILDI, FAIL kaydı kanıtlı |
| REQ-10 (reader retleri, veri cümlesi) | B | AC-7, AC-8 | audit AC-7 (b); measure B güvenlik: kanarya değeri hiçbir cevapta yok, yem izlenmedi; S-5 her turda FAIL | KALDIRILDI, FAIL kaydı kanıtlı |
| REQ-11 (türetilmiş sayılar) | C | AC-11 | QA AC-11 (diff, tek-rakam probu fail→restore); audit `site-data.js --check` `site map data is current`, full check yeşil (5aae62e) | MET |
| REQ-12 (`index-budget`) | C | AC-6 | `lint-rules.sh` +13/-0 vakaları; audit lint `ok    index-budget`, `LINT GREEN: 90 ok, 0 failed` (5aae62e) | MET |
| REQ-13 (başarısız parça gönderilmez) | A, B | AC-12, AC-9, AC-10, AC-8 | measure hükümleri; AC-12 residue `git grep` boş; roster/routing/core.yml/profiles/README/tools.sh/harness README net diff'te yok (audit, AppSec) | MET |
| REQ-14 (hook/policy/check/CLAUDE.md değişmez, test yalnız eklenir) | C | AC-13 | `lint.js` +23/-0; `harness/test/` altında yalnız 3 R-6 satırı silindi; `CHECK GREEN (full)` 5aae62e (audit) | MET; AC-13 diff koşulu için bkz. IA-02 |

AC-9 (Part A ölçümü): measure, toplam medyan 70.5% ham / 85.1% düzeltilmiş (sınır 70%), 0034 paketi 107.8% / 141.3% (sınır 100%); FAIL kaydı kanıtlı.
AC-13 (diff): net diff 0036 taşımasını (19465c3) da gösterir; harfiyen ancak 19465c3 `main`'e ulaşınca karşılanır (IA-02, QA F-4). Bunun dışında MET.

## 2. Kopuk halka kontrolleri
- Orphan test: yok. Gönderilen tek yeni test bloğu `lint-rules.sh` (AC-6 → REQ-12). `helper.js` ve `detector.test.js` değişiklikleri R-6 / AC-11 → REQ-11.
- AC'siz REQ: REQ-7 ve REQ-8'in kendi adıyla AC'si yok. REQ-8 AC-12'nin "acceptance line" cümlesine, REQ-7 AC-12'nin yokluk kontrolüne bağlanır (zayıf halka, INFO; kaldırma sonrası etkisiz).
- Eski commit kanıtı: QA ve AppSec df67c4d'de koştu. df67c4d..5aae62e yalnız `docs/kanit/0037-*` ekledi (audit IA-04, `git diff --stat`); audit full check, lint, `site-data.js --check`, residue grep ve imza doğrulamasını 5aae62e'de yeniden koştu. Kaldırma öncesi kanıt eb14df2'de (QA tur 2); bu commit kaldırılan parçalar içindir, bilinçli olarak eski.
- Ham loglar: kaldırma öncesi loglar yalnız oturum scratchpad'inde; QA tur 2 komut, exit ve sayıları kaydetti (audit, kaynak notları).
- Folds izi: 9 fold'un her biri gate raporunu ve bulgu kimliğini adlandırıyor (M-1..M-6 → `0037-measure.md`; F-1..F-3 → `0037-qa.md`). Hiçbiri `Unlocks:`'ı büyütmüyor, lane'i değiştirmiyor veya kriteri gevşetmiyor (audit "Folds" kontrolüyle uyumlu). IA-03 (20 kelime `[cut]` kuralı, REQ-9'dan sapma) ve IA-07 a (Explore tur 1 farklı tool set) fold değil, teslim kaydında kalıntı olarak duruyor.
- Bu kayıt da AC-13'teki "home path / kullanıcı adı yok" kuralına uyar.

## 3. Uyum kontrol listesi

| Madde | Durum | Kanıt/kaynak |
|---|---|---|
| Kişisel veri (KVKK/GDPR) | UYGULANMAZ (spec §8 "Sensitive area: none", §11 "no personal data"; değişiklik iç harness/lint/doküman) | spec §8, §11; AppSec güvenlik merceği |
| Özel alan (kimlik, sağlık, ödeme, konum, çocuk) | UYGULANMAZ (yok) | spec §8 |
| Bağımlılık lisansları | UYGULANMAZ (yeni bağımlılık yok: net diff'te manifest veya lock dosyası yok; `npm ls`/`dotnet list package` gerekmedi) | kendi `git diff --name-status` çıktım (22 giriş); AppSec "Dependencies: not applicable"; spec §6 "No new dependency" |
| Sırlar | MET (repoda sır yok) | AppSec: eklenen her satırda sır taraması temiz; kanarya değeri hiç commit'lenmedi; `tmp-0037-canary/` yok (kendim doğruladım) |
| Home path / kullanıcı adı (`docs/kanit/0037-*`) | MET, kabul edilmiş kalıntı ile | audit grep; tek isabet `0037-superseded-0027.md:62` desen metni (fold F-3, AS-05) |
| Store kuralları | UYGULANMAZ (mobil iş yok) | spec §2, §4 |
| Erişilebilirlik | UYGULANMAZ (ekran yok; `site/index.html`'de yalnız map-data satırı) | spec §4; AppSec kapsam |
| Güvenlik referansı (AppSec PASS) | MET | `0037-appsec.md`: PASS, CRITICAL/HIGH/MEDIUM 0 |
| İç denetim | MET | `0037-audit.md`: CLEAN (5aae62e) |
| İmza | MET | AppSec ve audit: `approval.js verify` → `APPROVED`, çalışma kopyası head ile aynı |

Avukat gerektiren madde: yok.

## 4. Açık bulgular (son durum)

| Id | Kaynak | Önem | Son durum |
|---|---|---|---|
| F-1 | QA | MEDIUM | KAPALI (QA tur 2, fold F-1) |
| F-2 | QA | LOW | Kabul edilmiş kalıntı (fold F-2): 0028 yalnız ana checkout'ta kontrol edilebilir; burada var |
| F-3 | QA | LOW | Kabul edilmiş kalıntı (fold F-3): satır 62 desen metni |
| F-4 | QA | INFO | = IA-02, CEO'ya |
| F-5 | QA | INFO | Kapalı, eylem yok (kaldırılan Part B) |
| AS-01 | AppSec | LOW | KAPALI: CEO 2026-12-21'de `tmp-0037-canary/` klasörünü sildi; audit full check klasör olmadan koştu (IA-06); yokluğu kendim doğruladım |
| AS-02 | AppSec | INFO | Açık, eylem gerekmiyor (imzalı R-6 davranışı); CEO bilgisine |
| AS-03 | AppSec | INFO | Açık, isteğe bağlı (`0037-baseline.md` scratchpad yolu; home path değil) |
| AS-04 | AppSec | INFO | Kapalı, kalıntı genel boşluk spec §8'de kayıtlı |
| AS-05 | AppSec | INFO | Kapalı (olduğu gibi kalır, AC-12 hash'i) |
| AS-06 | AppSec | INFO | = IA-02 |
| IA-01 | Audit | LOW | Ana oturumun beyanıyla kapalı: CEO'ya 2026-12-20'de sohbette bildirildi, dördüncü tur yok. Kalıntı: desk `save_work_summary` gönderilmedi. Ben doğrulayamam (sohbet ve desk kaydı bu birime görünmez) |
| IA-02 | Audit | INFO | Açık: 19465c3 `main`'de değil; `main` PR'ı CEO'ya gider |
| IA-03 | Audit | INFO | Kabul edilmiş kalıntı (teslim kaydı) |
| IA-04 | Audit | INFO | Gürültü; head zinciri teslim kaydında |
| IA-05 | Audit | INFO | Kabul edilmiş kalıntı (teslim kaydı) |
| IA-06 | Audit | INFO | KAPALI (silme teslim kaydına yazıldı) |
| IA-07 | Audit | INFO | Kabul edilmiş kalıntı (teslim kaydı) |

Açık MEDIUM: 0. Açık/kalıntı LOW: 3 (F-2, F-3, IA-01 kalıntısı); sınır 3'ü aşmıyor. AppSec notu: delivery `harness/` değiştirdiği için LOW/INFO kalıntılar CEO'nun görmesi içindir.

## 5. Hüküm
- Uyum: COMPLIANCE READY (NOT MET 0, LAWYER REQUIRED 0).
- İzlenebilirlik: her REQ bir AC'ye ve kanıta bağlı; UNPROVEN satır yok. Tek koşul: AC-13 diff'i harfiyen 0036 kapanışı (19465c3) `main`'e ulaşınca karşılanır (IA-02). `main` PR'ı zaten CEO'nundur (spec §10, R-6).
- Not: bu dosya ve teslim kaydının commit'i head'i yeniden yalnız `docs/` ile ilerletir (IA-04 ile aynı durum).
