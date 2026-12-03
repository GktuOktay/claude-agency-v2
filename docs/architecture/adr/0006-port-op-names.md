# ADR 0006 — Port işlem adları TabTab araç adlarıdır (D)

- Status: Proposed (spec 0016 imzasını ve Architecture board turunu bekliyor)
- Date: 2026-12-02
- Decider: CEO (spec 0016 imzası bu ADR'yi kabul sayar); öneren: software-architect
- Spec: `specs/active/0016-desk-bridge.md` §6; `docs/kanit/0016-ekler.md` E-5 (karar K-8), E-6 (7.6). Spec bu ADR'den üstündür.

## Context (Bağlam)

Port iki arka uca konuşur; TabTab sözleşmesi dışarıdan, bizden habersiz değişebilir.

## Decision (Karar)

Port işlem adları TabTab araç adlarıdır. Sözleşme kopyası `harness/desk/tabtab-tools.snapshot.json`, eşleme `harness/desk/parity.json`, kontrol `harness/bin/desk-parity.js`. Parity = ad kümesi eşitliği; arka ucun desteklemediği işlem `unsupported` döner.

Reddedilen seçenek: (b) kendi adlarımız + eşleme tablosu (kayma görünmez kalır).

## Consequences (Sonuçlar)

- Artı: TabTab'da bir yeniden adlandırma parity kontrolünü kırar, yani görünür olur.
- Eksi: TabTab adları şirketin kendi sözlüğüne sızar.
