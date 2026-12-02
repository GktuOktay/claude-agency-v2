# ADR 0008 — Merkezi yapılandırma katmanları; zemin zorlama dosyalarında; create-only bootstrap (F)

- Status: Proposed (spec 0016 imzasını ve Architecture board turunu bekliyor)
- Date: 2026-12-02
- Decider: CEO (spec 0016 imzası bu ADR'yi kabul sayar); öneren: software-architect
- Spec: `specs/active/0016-desk-bridge.md` §6, §7.1; `docs/kanit/0016-ekler.md` E-5 (kararlar K-C1, K-C3, K-C5, K-O2, K-T; Q-6, Q-7, Q-10). Spec bu ADR'den üstündür.

## Context (Bağlam)

Proje başına ayar (yığın, kapı birimleri, arka uç) gerekiyor; ayar sistemin tabanını gevşetmemeli ve düşman bir repo token'ı yönlendirememeli.

## Decision (Karar)

- Katmanlar: `harness/agency/core.yml` (katalog, varsayılanlar), `.agency/project.yml` (yol sınıfı satır 4), kullanıcı kapsamı (TabTab adresi ve token, sabit rol adları; depoda değil).
- Biçim: katı YAML alt kümesi (YAML 1.2 çekirdek skalerleri), kendi ayrıştırıcı (`harness/agency-floor.js`); JSON yedek.
- Zemin zorlama dosyalarındadır (satır 2). Kapalı kapı birimi, lane'i imzada bloklar (lint); kapı atlanmaz.
- İlk yazma create-only bootstrap'tır (tek tıklama; kapıda bir değişiklik gerektirir). Yedek: `install-project.sh --config`.

Reddedilen seçenekler: YAML paketi (sıfır bağımlılığı bozar); `.claude/agency.yml` satır 2'de; yolu değiştirmemek (her imzalı spec ayarı değiştirebilir); depo içi TabTab adresi (appsec S-01).

## Consequences (Sonuçlar)

- Artı: zemin gevşemez, ayar okunur ve yorum taşır.
- Eksi: bootstrap için bir kapı değişikliği gerekir; kendi ayrıştırıcının bakımı bize aittir.
