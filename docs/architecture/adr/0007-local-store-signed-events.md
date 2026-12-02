# ADR 0007 — Yerel depo: yetim dal + imzalı, bağlı CEO olayları (E)

- Status: Proposed (spec 0016 imzasını ve Architecture board turunu bekliyor)
- Date: 2026-12-02
- Decider: CEO (spec 0016 imzası bu ADR'yi kabul sayar); öneren: software-architect
- Spec: `specs/active/0016-desk-bridge.md` §6; `docs/kanit/0016-ekler.md` E-5 (kararlar K-L1, K-L3; Q-4, R-3). Spec bu ADR'den üstündür.

## Context (Bağlam)

`local` arka ucu TabTab olmadan çalışmalı. Dosya yazabilen bir ajan CEO olaylarını sahteleyememeli ya da yeniden oynatamamalı.

## Decision (Karar)

Depo bir yetim dalda (`agency/desk`) durur: olay başına bir dosya, çalışma ağacı repo dışında (R-3). CEO olayları (`tt ceo-*`) ed25519 ile imzalanır; imza proje, repo ve hedefe bağlıdır.

Reddedilen seçenekler: (b) çalışma dalında klasör; (c) repo dışı depo; (d) `node:sqlite`; yalnız guard reddi (imzasız, bütünlük yok).

## Consequences (Sonuçlar)

- Artı: dal bağımsız, çakışmasız, geçmiş git'te.
- Eksi: soğuk katlamada 2.000 olay için süre sınırı (AC-40).
