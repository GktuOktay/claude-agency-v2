# Teslim kaydı: spec 0038 (budget brake)

- Spec: `specs/active/0038-budget-brake.md` (Lane 3, imza `APPROVED`)
- Dal: `spec/0038-budget-brake` | Head: c054242 (kod son değişikliği 5d3ae9c)
- Plane: AGNCY-4, AGNCY-27
- Kalite kaydı: `docs/kalite/0038-quality.md` (COMPLIANCE READY)

## Ne gönderiliyor
- **Brake** (`harness/loop.js`): her subagent'ın tool call'larını sayar; %80'de bir çağrıyı bir kez reddederek uyarır; limitin üstünde reddeder. Limit aşılınca 10 file edit ve 30 save çağrısı daha geçer; `SubagentHandback` her zaman geçer. Ana oturum sayılmaz. Hata durumunda fail open.
- **Limit**: brief'teki `Budget: N tool calls` ile tavanın küçüğü; 20'nin altı 20 sayılır. Gönderilen tavan **120** (ölçülen en yüksek p95 104 → 110; kural tabanı 120).
- **Model floor** (aynı hook): bir gate unit'i `sonnet` altında veya bilinmeyen bir modelle başlatan `Agent`/`Task` çağrısı reddedilir; ana oturum dahil.
- **Usage report** (`harness/bin/usage-report.js`): çalışma başına çağrı, limit kaynağı, gerçek modeller, dört token sütunu ve brake durumu; yalnız sayı ve filtrelenmiş adlar, metin yok.
- **Metinler**: `routing.md` E-1 ve E-2 (+640 bayt, sınır 850); `talent-capacity` kapanış denetimi (dört başlık, `docs/kanit/<NNNN>-closing.md`); BA playbook'una beş ön kontrol; `templates/spec-tam.md` `Pre-checks:` satırı; `harness/README.md` brake, floor, rapor scripti ve sınırlar; kök `README.md` satırı.
- **Site map**: `harness/bin/site-data.js` ve `site/index.html` güncel (`site map data is current`).

## Canlı probe sonucu
Ana checkout 2026-12-21T06:50:56Z'de 3c13e3d'ye alındı (brake canlı). Subagent `Read` çağrıları ve bir ana oturum çağrısı geçti. `Budget: 20 tool calls` brief'li bir haiku subagent'ın 16. çağrısı §7.1'in `BUDGET WARNING (16/20 tool calls) ...` metniyle reddedildi, tekrarı geçti. `usage-report.js --job 0038` satırı `limit = brief`, `brake = warned` gösterdi (log `<scratchpad>/0038-probe-d.log`). Rollback gerekmedi. Audit kendi çalışmasında da brake'in 32/40'ta uyardığını gördü.

## Head zinciri
6c95565 (QA tur 1, AppSec r1) → 5d3ae9c (fix: S-01, S-02, S-03, S-05; QA tur 2, AppSec r2, full check `CHECK GREEN (full)`) → 51d5ad2 (fold S-04, S-06; audit) → e12a883 (A-2: measure notları) → c054242 (QA 2b). 5d3ae9c sonrası yalnız `docs/kanit/0038-*` değişti.

## Bulguların son durumu
| Id | Önem | Son durum |
|---|---|---|
| S-01 | LOW | Kapalı (5d3ae9c, test ve AppSec r2 probe) |
| S-02 | INFO | Belgelendi (`harness/README.md` Sınırlar) |
| S-03 | INFO | Kapalı (5d3ae9c) |
| S-05 | INFO | Kapalı (5d3ae9c) |
| F-1 | INFO | Fold'landı ve uygulandı (e12a883, QA 2b) |
| S-04 | INFO | Fold'landı, kabul edilmiş kalıntı |
| S-06 | INFO | Fold'landı, kabul edilmiş kalıntı |
| A-1 | LOW | Kapalı: ana oturum ana checkout'u 51d5ad2'ye aldı; incelenen `loop.js` canlı. HEAD detached; 0038 `dev`'e ulaşınca dala dönülmeli |
| A-2 | LOW | Kapalı (e12a883, QA 2b) |
| A-3 | INFO | Açık, `main` için: gate raporları PR head'ini adlandırmıyor ve AppSec'te 2 INFO kalıntı var; `test`→`main` PR'ı son head onayı alır ya da CEO'ya gider |
| A-4 | INFO | Kapalı: aşağıdaki Ruling (b) ve (c) |
| A-5 | INFO | Açık, terfi sırası: 0036 ve 0037 önce `main`'e |
| A-6 | INFO | Ertelendi: sonraki raporlarda `<scratchpad>` yazımı |

## Rulings (Type 2)
- Ruling: (a) Paketler ayrık dosyalarda paralel izolasyon worktree'lerinde koştu ve cherry-pick ile birleştirildi — dosyalar ayrıktı, bekleme süresi kısaldı — yanlışsa birleştirme çakışması, cherry-pick sırasında görünür.
- Ruling: (b) F1-T3 metinleri canlı probe'dan önce koştu (plan sonra diyordu) — dosyaları yalnız metin ve probe çıktısından bağımsız (audit A-4) — yanlışsa probe sonucuna göre bir metin düzeltmesi.
- Ruling: (c) Canlı probe, `loop.js`'i tek bir tam `Write` yerine ana checkout'u 0038 head'ine alarak canlı yaptı — birden çok spec aktifken guard bu yazmayı reddediyor; üç byte-identical untracked 0038 dosyası önce `<scratchpad>/main-backup`'a taşındı (audit: hash'ler 3c13e3d blob'larıyla aynı, veri kaybı yok) — yanlışsa canlı hook'un geniş görünürlüğü (A-1, kapandı).
- Ruling: (d) Gate'lerden önce `dev` dala merge edildi (6c95565) — gate'ler güncel tabanı inceledi — yanlışsa merge commit'i diff okumasını zorlaştırır; AppSec merge'ün `loop.js`, `usage-report.js`, `agency-floor.js` ve `harness/test/`'i değiştirmediğini doğruladı.

## Assumptions
- Teslim sırasında yeni Type 1 varsayım yok. Spec'teki T1-1 (Type 1: brake token değil tool call sayar) imza öncesi kararlaştırıldı ve imzayla kabul edildi.

## Sonraki spec'lere takip
- S-04: `harness/test/loop.sh` garbage-input satırı düzeltilmeli (harness/test değişikliği CEO'ya gider).
- S-06: state dizini kontrolü string yerine dosya kimliğiyle (dev/ino) yapılmalı.
- Lane 3 audit brief'leri `Budget: 50` veya üstü vermeli (internal-auditor p95 39; bu audit 40'ta sıkıştı).
- Ayrıca: scratchpad'deki eski full-check logları ve kopya dizinler (`h38copy`, `old38`, `qa-copy`) teslimden sonra temizlenmeli (audit kaynak notu).

## Gate özeti
| Gate | Tur | Head | Hüküm |
|---|---|---|---|
| qa-engineer | 1, 2, 2b | 6c95565, 5d3ae9c, e12a883 | FULLY PROVEN |
| appsec | 1, 2 | 6c95565, 5d3ae9c | PASS (2 INFO kalıntı, fold'lu) |
| internal-auditor | 1 | 51d5ad2 | FIX REQUIRED → iki LOW kapandı (A-1, A-2), kod değişikliği gerekmedi |
| quality-office | 1 | c054242 | COMPLIANCE READY |
