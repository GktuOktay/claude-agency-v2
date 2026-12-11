# Spec 0017 teslim kaydı

Bu dosya imzalı spec'e yazılmaz; teslim sırasındaki kararlar ve kalıntı riskler burada tutulur. Ayrıntılı bulgu metinleri `docs/kanit/0017-folds.md`, `docs/kanit/0017-qa.md` ve `docs/kanit/0017-appsec.md` içindedir.

## Kararlar

- CEO 2026-12-11: QA F-7 (MEDIUM) için 2. tur sonrası 3. QA turu geriye dönük onaylandı (internal-auditor A-1). Düzeltme a4eee28, 98e480a; QA r3 98e480a'da kapalı.

## Kalıntı risk

Kabul edilen kalıntı riskler (hepsi INFO veya LOW; ayrıntı `docs/kanit/0017-folds.md` içindeki `Residual:` / `Fold:` satırlarında):

- S-R5-02 (LOW): `docs/kanit/0017-footprint.md` içindeki eski commit (fd784f7) git geçmişinde kalıyor; yeniden yazmak force push gerektirir (zarf eylemi). CEO bilgilendirildi.
- S-R5-04 (INFO): yazma sonrası sunucunun `key` ve `state` değerleri ham basılıyor (`main`'de de böyle); sonraki spec'te kaçışlanacak.
- S-R5-05 (INFO): `structuredContent` olmayan `get_issue` cevabında `projectId` denetimi atlanıyor (SC-F1 (c) izin veriyor).
- S-R6-01 (INFO): `ESC_RE` diğer Cf karakterlerini (U+00AD, U+180E, U+FFF9-FFFB, U+1D173-1D17A) kapsamıyor; kozmetik, `untrusted:` öneki duruyor. Sonraki spec: `\p{Cf}\p{Cc}\p{Zl}\p{Zp}` izin listesi.
- F-8 (INFO): `CODE_ASCII.test` değişkeni (mutant) test tarafından yakalanmıyor; `asciiUp` karşılaştırması aynı vakaları zaten reddediyor.

Kapanan INFO bulguları (kalıntı değil): F-9 (98e480a ile kapandı), S-R7-01 (`qa.md:36` artık `<username>` kullanıyor).
