# ADR 0003 — Desk kayıt defteridir; tek port, iki arka uç (A')

- Status: Proposed (spec 0016 imzasını ve Architecture board turunu bekliyor)
- Date: 2026-12-02
- Decider: CEO (spec 0016 imzası bu ADR'yi kabul sayar); öneren: software-architect
- Spec: `specs/active/0016-desk-bridge.md` §6; `docs/kanit/0016-ekler.md` E-5 (karar K-1). Spec bu ADR'den üstündür; ikisi ayrışırsa spec geçerlidir.
- Geçersiz kıldığı: tasarım taslağı A (tek arka uç varsayımı).

## Context (Bağlam)

Şirketin iş durumu (görevler, sorular, kararlar) dağınık dosyalarda ve sohbette duruyor. TabTab bir masa sunuyor, ama her ortamda erişilebilir olmayabilir; masa olmadan da iş yürümeli.

## Decision (Karar)

Desk, durumun kayıt defteridir. Tek bir port (`harness/bin/tt.js` + `harness/bin/desk/{common,local,tabtab}.js`) iki arka ucun önündedir: `tabtab` adaptörü (/mcp) ve `local` adaptörü (`agency/desk`). Birimler arka ucu bilmez; işlem adı, çıktı sözleşmesi, idempotency ve kuyruk portta durur. Yeni bağımlılık yok (Node yerlisi ve `git`).

Reddedilen seçenekler: (a) her ajandan ince MCP (bağlam hacmi yüksek, sözleşme dağınık); (b) yalnız md + hook eşitleme (çift gerçek kaynak). Seçilen: (c) hibrit port.

## Consequences (Sonuçlar)

- Artı: tek sözleşme, düşük bağlam hacmi.
- Eksi: bir betik kümesinin bakımı. Yanlış çıkarsa maliyeti adaptör değişimidir; birim sözleşmesi değişmez.
- Açık: `tabtab` arka ucu kopuksa kuyruk ve uzlaştırma (`ops-steward`) devreye girer.
