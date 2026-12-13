# Spec 0030 — delta plan (2026-12-12)

Imzalı spec 0030 değişiyor; CEO yeniden imzalar. Lane 2 kalır, kapsam aynı.

## Kaçırılan
- `harness/test/fixtures/desk/detector.test.js:91` ('AC-39 success line shape') `units 18` literalini taşıyor: `solo-web` profilinde etkin birim sayısı.
- `python-engineer` orada etkin olduğundan doğru sayı 19; test şu an kırmızı.
- Spec yalnız `helper.js` sayı literallerine izin veriyordu.

## Neden kaçtı
- Taslak ve spec-critic katalog boyutu olan `24` literalini aradı; profil başına etkin birim sayısını aramadı.
- Delivery sırasında `check` testi kırdı; `harness/test`, README ve profiller taranınca başka sayı literali çıkmadı.

## Spec'te değişen
- `Unlocks:` başlığına `detector.test.js` eklendi; Summary (satır 13, 15, 16), REQ-10, REQ-11, AC-13 (a), §9 AC-13 satırı, T-8, P3 satırı, §13, R-2 güncellendi.
- AC-13 (a): `detector.test.js` numstat tam `1 1`, yalnız `units 18` -> `units 19`; `helper.js` `2 2` kalır.
- Dosya sayıları: Delivery 20 -> 21; harness altında 5 -> 6 dosya (harness/test altında 1 -> 2).
- İmza artık iki dosyada üç değişen mevcut test satırını kapsar (`helper.js` iki satır, `detector.test.js` bir satır). Hiçbir kriter gevşemedi; kesin sayı kesin kalır.

## Zaten commit'li
- P1 `2505a65`, P3 `3eba596` ve `4719364`, P2 `d51ce54`, sayfa `d393d8d`.

## Kalan
- P3'ün birimi `detector.test.js:91` içinde tek satır: `units 18` -> `units 19`. Sonra `check --fast`, QA.
- **AC-13 (c) ölçüm tabanı:** `main` yerine `origin/dev`; çünkü dal, `dev`'deki 0031 kapanışını da taşıyor. İzinli listeye §1'de kaynak gösterilen işe alım notu eklendi. (a) maddesi `main`'e göre kalır.
