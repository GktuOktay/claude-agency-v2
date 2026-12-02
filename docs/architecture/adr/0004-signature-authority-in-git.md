# ADR 0004 — İmza yetkisi git'te kalır; TabTab salt okunur ayna (B)

- Status: Proposed (spec 0016 imzasını ve Architecture board turunu bekliyor)
- Date: 2026-12-02
- Decider: CEO (spec 0016 imzası bu ADR'yi kabul sayar); öneren: software-architect
- Spec: `specs/active/0016-desk-bridge.md` §6; `docs/kanit/0016-ekler.md` E-5 (karar K-2, Q-1). Spec bu ADR'den üstündür.

## Context (Bağlam)

Spec imzası git ed25519 ile CEO'nun kendi terminalinde atılıyor (`harness/`). TabTab WebAuthn sunabilir, ama imza zinciri harness'in kapı ve doğrulama koduna bağlı.

## Decision (Karar)

İmza yetkisi git'tedir (ed25519, CEO'nun terminali). TabTab imza durumunu yalnız salt okunur yansıtır; TabTab'da verilen bir onay spec imzası sayılmaz. Harness değişmez.

Reddedilen seçenekler: (b) TabTab WebAuthn tek yetki; (c) ikisi birden (çift yetki, çelişki riski). WebAuthn yetkisi bu işin kapsamı dışındadır (spec §13).

## Consequences (Sonuçlar)

- Artı: değişmez kural 1 ve kapı kodu aynen korunur.
- Eksi: CEO iki yüzey görür (TabTab'da durum, terminalde imza).
