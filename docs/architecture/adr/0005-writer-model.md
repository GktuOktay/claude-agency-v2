# ADR 0005 — Yazıcı modeli: DESK bloğu + hook + ops-steward; ana oturum yalnız okur (C')

- Status: Proposed (spec 0016 imzasını ve Architecture board turunu bekliyor)
- Date: 2026-12-02
- Decider: CEO (spec 0016 imzası bu ADR'yi kabul sayar); öneren: software-architect
- Spec: `specs/active/0016-desk-bridge.md` §6; `docs/kanit/0016-ekler.md` E-5 (karar K-9). Spec bu ADR'den üstündür.
- Geçersiz kıldığı: tasarım taslağı C.

## Context (Bağlam)

Kural 3: üreten doğrulamaz; birimlerin masaya yazma aracı olmamalı. Ana oturum işçi işi yapmaz, yalnızca yönlendirir ve denetler.

## Decision (Karar)

Birim raporuna bir DESK bloğu koyar. `SubagentStop` hook'u (`harness/desk-hook.js`) bloğu ayrıştırır, kimliği yükten alır, `desk-policy.json` izin listesine ve karara karşı doğrular, port modülünü çağırır. Bakım işini (kurulum, parity taslağı, uzlaştırma) `ops-steward` portla yapar. Ana oturum masaya yazmaz; yalnız `session-start.js` özetini okur. Zemin `desk-floor.js`'tedir (sır taraması, zarf zemini, TTY, CEO imza denetimi, kimlik seçimi).

Reddedilen seçenekler: (b) her yazma için `ops-steward` (yazma başına ek ajan); (c) birimlere yazma aracı (kural 3'ü bozar). Seçilen: (a).

## Consequences (Sonuçlar)

- Artı: yazma başına ek ajan yok; birimlerde yazma aracı yok.
- Eksi: ayrıştırma hatası kuyruğa düşer ve uzlaştırma ister.
