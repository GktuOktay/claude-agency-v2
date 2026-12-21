# Kalite ve uyum kaydı: spec 0038 (budget brake)

Head: c054242 | Dal: `spec/0038-budget-brake` | Lane 3 | Tarih: 2026-12-21 | Tur: 1
Girdiler (doğrudan okundu): imzalı spec `specs/active/0038-budget-brake.md` (§3, §5, §7, §8, §9, §11, Assumptions), `docs/kanit/0038-qa.md` (tur 1 6c95565, tur 2 5d3ae9c, tur 2b e12a883), `0038-appsec.md` (6c95565), `0038-appsec-r2.md` (5d3ae9c), `0038-audit.md` (51d5ad2), `0038-folds.md` (bağlayıcı: F-1, S-04, S-06), `0038-measure.md` (yalnız hükümler).
QA tablosu tekrarlanmadı; her satır QA, AppSec veya audit kanıtına referans verir. Kanıtı bu birim üretmedi. Kendim doğruladıklarım (salt okuma):
- `git diff --stat 5d3ae9c c054242`: 5 dosya, hepsi `docs/kanit/0038-*`, 123 ekleme, 0 silme. Kod ve test 5d3ae9c'den beri değişmedi.
- `loop.js` ve `usage-report.js` yalnız Node built-in modülleri (`fs`, `os`, `path`, `crypto`, `readline`) ve repo içi `agency-floor.js` / `loop.js` yüklüyor.
- `budget.test.js` 17, `usage.test.js` 6 test adı; her biri bir AC'ye veya fold'lanmış bir bulguya bağlı (bölüm 2).
- Ana checkout HEAD = 51d5ad2 (detached); 51d5ad2..c054242 yalnız docs, yani canlı `loop.js` incelenen kod (A-1).

Ölçüm hükmü (`0038-measure.md`): en yüksek p95 104 (business-analyst) → 110; kural tabanı 120 → gönderilen `CEILING` = 120 (200'ün altında, brake gönderilir). Canlı probe: çağrı 16 §7.1 metniyle reddedildi, tekrarı geçti; rapor satırı `brief ... warned`; rollback gerekmedi.

## 1. İzlenebilirlik (REQ → AC → kanıt)

| REQ | AC | Test / kanıt | Durum |
|---|---|---|---|
| REQ-1 (ajan başına sayım, save set hariç) | AC-1, AC-3 | `budget.test.js` "AC-1 ..." (3 test); QA tur 2: 17/17 (5d3ae9c) | MET |
| REQ-2 (%80'de tek uyarı, edit reddedilmez) | AC-2 | "AC-2 warning once at call 16", "AC-2 edits at 16 and 17 ..."; canlı probe (measure) | MET |
| REQ-3 (limit üstü ret, 10 edit / 30 save, handback geçer) | AC-3 | "AC-3 ..." (3 test); QA tur 1 bozma denemesi (`GRACE = 11`, `SAVE_MAX = 31`) testleri kırdı; S-01 testi (fold'suz kapanış, AC-3 son cümle) | MET (S-06 kalıntısıyla, bkz. bölüm 4) |
| REQ-4 (limit = min(brief, tavan); yalnız `COMPANY_LOOP_MAX=0`) | AC-4 | "AC-4 brief reader", "AC-4 agent_id ...", "AC-4 no environment name ..."; "S-03 ..." testi; AppSec r2 probe (9 geçersiz değer → floor yine exit 2) | MET |
| REQ-5 (fail open; brief okunamazsa tavan) | AC-4, AC-5 | "AC-5 fail open", "AC-5 repeat guard ..."; `loop.sh` 18/0 | MET |
| REQ-6 (çalışma sonrası rapor, metin yok) | AC-6 | `usage.test.js` 6/6 (S-05 dahil); AppSec: çıktı yalnız sayı ve filtrelenmiş adlar | MET |
| REQ-7 (gate unit için model tabanı, ana oturum dahil) | AC-7 | "AC-7 floor", "AC-7 the floor still refuses when the budget step throws" | MET |
| REQ-8 (lane 3 kapanış denetimi) | AC-9, AC-10 (E-2) | QA AC-9: SKILL 9964 bayt (sınır 10000), `<NNNN>-closing.md` 5 yerde; AC-10: E-2 satırı | MET (statik) |
| REQ-9 (BA'nın beş ön kontrolü) | AC-9 | QA AC-9: BA SKILL satır 42-46, `templates/spec-tam.md:54` `Pre-checks:`; lint GREEN | MET (statik) |
| REQ-10 (`BUDGET STOP` alan gate `INCOMPLETE`) | AC-10, §7.1 metni | QA AC-10: E-1 `INCOMPLETE` cümlesiyle; stop metni AC-3 testinde | MET (statik) |
| — (ölçüm, canlı probe) | AC-8 | `0038-measure.md` + `<scratchpad>/0038-probe-d.log` satır 8 (audit eşleştirdi); fold F-1 notları e12a883'te eklendi, QA 2b doğruladı | MET |
| — (diff kapsamı, test satırı silinmez, full check) | AC-11 | QA tur 1/2: 0038 yolları `Unlocks:` / paket dosyaları içinde; `harness/test` numstat 271/0, 114/0, 4/0; `CHECK GREEN (full)` 5d3ae9c | MET; `main...HEAD` harfiyen için bkz. A-5 |

UNPROVEN satır: yok.

## 2. Kopuk halka kontrolleri
- Orphan test: yok. `budget.test.js` ve `usage.test.js` testleri adlarıyla AC-1..AC-7'ye bağlı; "S-01", "S-03", "S-05" testleri AppSec bulgularının kapanışıdır ve sırasıyla AC-3 (son cümle), REQ-4 / §7.1, §7.2'ye bağlıdır. `loop.sh`'e eklenen 4 satır yeni suite'leri başlatır (§9).
- AC'siz REQ: yok. REQ-8, REQ-9, REQ-10 yalnız metin kontrolüyle (string, `wc -c`, lint) kanıtlı; davranış testi yok. Bu imzalı §9'un seçimi (statik katman); zayıf halka değil, not olarak.
- Eski commit kanıtı: QA tur 2 ve AppSec r2 5d3ae9c'de koştu; 5d3ae9c..c054242 yalnız `docs/kanit/0038-*` (kendi `git diff --stat` çıktım). Full check 5d3ae9c'de yeşil; kod aynı olduğundan head için de geçerli. Gate raporlarının head adı ise c054242 değil (A-3).
- Platform notu: "S-01" testi Linux'ta `skip` (CASE_FOLD yalnız darwin/win32). QA ve AppSec darwin'de koştu ve geçti; Linux CI bu testi atlar. Bilgi notu, bulgu değil (Linux dosya sistemi büyük/küçük harf duyarlı, açık orada oluşmaz).
- Folds izi: F-1 → `0038-qa.md` F-1 → AC-8 (e12a883 ile uygulandı, QA 2b); S-04 → `0038-appsec-r2.md` → §8; S-06 → `0038-appsec-r2.md` → AC-3 son cümle, §8. Hiçbiri `Unlocks:`'ı büyütmüyor, lane'i değiştirmiyor, kriter kaldırmıyor veya gevşetmiyor (audit "Folds" kontrolüyle uyumlu).
- Spec'teki varsayımlar: T1-1 (Type 1, tool call sayımı) imza öncesi kararlaştırıldı ve imzayla kabul edildi; teslim sırasında yeni Type 1 yok.

## 3. Uyum kontrol listesi

| Madde | Durum | Kanıt/kaynak |
|---|---|---|
| Kişisel veri (KVKK/GDPR) | UYGULANMAZ (spec §11 "no personal data"; `usage-report.js` yalnız sayı, filtrelenmiş ajan/tip/model adı ve iş numarası basar; prompt, açıklama, araç sonucu, yol, kullanıcı adı basmaz) | spec §7.2, §11; AC-6 "marker string ... absent"; AppSec r1 "Reviewed with no finding" |
| Özel alan (kimlik, sağlık, ödeme, konum, çocuk) | UYGULANMAZ (yok) | spec §8, §11 |
| Kapanış denetimi içeriği | MET (kural metne yazıldı: transkript metni, mutlak/home yol, kullanıcı adı, oturum/ajan kimliği yok) | spec §7.3; QA AC-9 |
| Bağımlılık lisansları | UYGULANMAZ (yeni bağımlılık yok; yalnız Node built-in; manifest/lock değişmedi; `npm ls`/`dotnet list package` gerekmedi) | kendi `require` taramam; spec §6; AppSec "Node built-ins only" |
| Sırlar | MET (eklenen satırlarda anahtar, token, home path, kullanıcı adı yok) | AppSec r1 "Secrets"; audit A-6 (QA raporunda yalnız uid içeren scratchpad yolu, sır değil) |
| Store kuralları | UYGULANMAZ (mobil iş yok) | spec §2, §11 |
| Erişilebilirlik | UYGULANMAZ (ekran yok; `site/index.html`'de yalnız site map verisi) | spec §4; QA "UI gallery: not applicable" |
| Güvenlik referansı (AppSec PASS) | MET | `0038-appsec-r2.md`: PASS, CRITICAL/HIGH/MEDIUM/LOW 0, INFO 2 kalıntı (fold'lu) |
| İç denetim | MET (FIX REQUIRED'ın iki LOW'u kapandı, bkz. bölüm 4) | `0038-audit.md` (51d5ad2); A-1 ve A-2 kapanış kanıtı aşağıda |
| İmza | MET | QA tur 1 ve audit: `approval.js verify` → `APPROVED`; audit "Spec revisions after signature: 0" |

Avukat gerektiren madde: yok.

## 4. Açık bulgular (son durum)

| Id | Kaynak | Önem | Son durum |
|---|---|---|---|
| F-1 | QA | INFO | KAPALI (fold F-1; e12a883 `0038-measure.md`'ye iki not ekledi; QA 2b doğruladı) |
| S-01 | AppSec | LOW | KAPALI (5d3ae9c; AppSec r2 probe ve test) |
| S-02 | AppSec | INFO | KAPALI, belgelendi (`harness/README.md` Sınırlar satırı; davranış §7.1 gereği) |
| S-03 | AppSec | INFO | KAPALI (5d3ae9c; yalnız tam `"0"` hook'u kapatır) |
| S-04 | AppSec | INFO | Kabul edilmiş kalıntı (fold S-04): eski `loop.sh` satırı hiçbir şey test etmiyor; ayrı spec (harness/test değişikliği CEO'ya gider) |
| S-05 | AppSec | INFO | KAPALI (5d3ae9c; `lstat`, test) |
| S-06 | AppSec | INFO | Kabul edilmiş kalıntı (fold S-06): APFS'de U+017F ile state dosyası kontrolü atlanabilir; yalnız kasıtlı; sonraki spec dev/ino karşılaştırması |
| A-1 | Audit | LOW | KAPALI: ana checkout 51d5ad2'de (kendim doğruladım); 51d5ad2..c054242 yalnız docs, yani canlı `loop.js` S-01/S-03 düzeltmeli incelenen kod. Not: HEAD hâlâ detached; 0038 `dev`'e ulaşınca ana checkout dalına dönmeli |
| A-2 | Audit | LOW | KAPALI (e12a883; QA 2b) |
| A-3 | Audit | INFO | Açık, `main` birleşmesi için: gate raporları 5d3ae9c / e12a883'ü adlandırıyor, PR head'ini değil; AppSec r2'de 2 INFO kalıntı ve teslim `harness/` değiştiriyor. `test`→`main` PR'ı ya QA ve AppSec'in son head onayıyla ya da CEO'ya gider. `dev` birleşmesini engellemez |
| A-4 | Audit | INFO | KAPALI: teslim kaydında Ruling (b) ve (c) |
| A-5 | Audit | INFO | Açık, terfi sırası: 0036 ve 0037 önce `main`'e; fdba4ef'i taşıyan `main` PR'ı CEO'ya gidebilir. 0038 kusuru değil |
| A-6 | Audit | INFO | Ertelendi: `0038-qa.md` satır 17 ve 62'de mutlak scratchpad yolu (uid ve oturum dizini; home path ve kullanıcı adı yok). Bu kayıt ve teslim kaydı `<scratchpad>` kullanır |

Açık MEDIUM: 0. Açık LOW: 0. Kalıntı INFO: S-04, S-06 (fold'lu). `main` birleşmesine kadar açık INFO: A-3, A-5.

## 5. Hüküm
- Uyum: COMPLIANCE READY (NOT MET 0, LAWYER REQUIRED 0).
- İzlenebilirlik: her REQ bir AC'ye ve kanıta bağlı; UNPROVEN satır yok; orphan test yok.
- Koşul (`main` için, `dev` için değil): A-3 ve A-5 nedeniyle `test`→`main` PR'ı exception 1 ile otomatik birleşmez; ya QA ve AppSec son PR head SHA'sını adlandırır ve AppSec kalıntıları fold kaydıyla kapatılmış sayılır, ya da PR CEO'ya gider.
- Not: bu dosyanın ve teslim kaydının commit'i head'i yalnız `docs/` ile ilerletir.
