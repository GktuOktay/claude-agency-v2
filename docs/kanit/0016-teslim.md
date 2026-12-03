# Teslim raporu: spec 0016 desk bridge

PR: https://github.com/GktuOktay/claude-agency-v2/pull/46 (dal `feat/0016-desk-bridge`, head 0cb5a89 + bu belge commit'i)

## Özet
Desk köprüsü (spec 0016) teslimde. Kod temiz; iç denetim yalnız süreç gerekçesiyle durdurdu (F1-F6). Bu belgeler eksik süreç kayıtlarını kapatır: `0016-audit.md`, `0016-appsec.md`, bu teslim, KARARLAR girdisi, README bilinen boşluk, STATE.

## Kanıt
- Yerel check @0cb5a89: CHECK GREEN (full), 3991 ok, 0 FAIL.
- CI 47060199502 @0cb5a89: success. CI 47058769495 @205a9ec: success, "desk timing (AC-40, serial, last)" dahil (warm p95 62-66 ms ≤150, cold 107-112 ms ≤300).
- Approval verify: APPROVED; spec sha 661bb8435676 = imza; appendix pin eşleşiyor.
- harness/test: main...HEAD 0 silme; AC-18 sıkılaştırıldı; AC-40 warm bilgi satırı assertion'a döndü (f368d28).
- Sırlar: yok.

## Rulings
- F3 (Type 2): "AC-16 queued line + exit 3 is CLI-only; the CLI can no longer take the gate identity (code-level control), so the path is unreachable; the hook path is covered by hook.log + queue tokenRole." Yanlışsa maliyet: eksik gate token görünürlüğü yalnız log'da.
- F4 (Type 2): "AC-5 secrets table inline in core.test.js instead of fixtures/desk/secrets.txt — same coverage, all patterns named" ve "AC-40 fake-TabTab p95 over 20 runs (spec 50) — keeps check time down; limit unchanged." Yanlışsa maliyet: daha gürültülü p95.
- Pilot maddeleri AC-42..45, T-9, P-2/P-4/P-7 merge sonrası pilotlara ertelendi (Pilot B, TabTab agency-gate bağımlılıklarında bekliyordu; artık TabTab PR #17'de).
- PB-4, AC-33/34/36 yalnız okuma kanıtı olarak kabul edildi.

## Assumptions
Teslimden Type 1/3 maddeleri: M-0 için S=1, 9 onboarding sorusu, bütçe model eşlemesi, surface üst bilgi yorumu olarak, özet olmadan digest.

## Bilinen boşluklar
- S-03 (LOW): ikinci döngüde yeniden tanımlanan for-döngüsü değişkeni kapalı yolu açar; metin-atlatma sınıfı, kod katmanı gate/ceo işlemlerini yine reddeder. CEO kararı 2026-12-03.
- `harness/README.md` bilinen boşluklar listesi.

## Açık takipler
- rejected/ ve queue/ için saklama kuralı ve metinde yol yazmama kuralı: 0017'ye.
- TabTab'te fixture tarihi zaman bombası.
- Lint pin'leri ve STATE'teki diğer takipler.
