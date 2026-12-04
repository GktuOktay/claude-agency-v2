# 0019 gate history and moved non-normative text

Moved verbatim from specs/active/0019-penpot-setup.md (spec stays normative; nothing here changes a criterion).

- Tier: quick · Lane 3 (raised from 2 at gate round 1: credential storage, new infrastructure dependency). Gates `spec-critic`, `appsec`, `architecture-board` ran in round 1, folded (map in "Gate round 1"); no second round unless a security hole. After signature: `delivery-manager` -> engineer -> `qa-engineer` -> `appsec` -> `internal-auditor` -> `quality-office`.

- Source: CEO decision 2026-12-02 (chat): no new unit; `ops-steward` handles Penpot at onboarding; `product-designer` uses Penpot; Penpot is opt-in (CEO clarification, same day); the fresh-install path stays (CEO asked for it).

- Depends on: spec 0016 (`specs/draft/0016-desk-bridge.md`, merged first; it defines `ops-steward`, `.agency/project.yml`, `harness/agency/onboarding.yml`, `harness/bin/agency-config.js`, and now carries the 9-question cap and the Design tool row in its appendix §7.7). Related: spec 0020 (tool update watch; its manifest `harness/tools.json` lists Penpot 2.17.2; 0019 edits no 0020 file).

- **Not done here:** installing a Penpot MCP server; Penpot accounts (CEO registers in the UI); upgrades beyond a `pin.json` change; remote or shared Penpot beyond confirmed https; migrating old `proje-masasi` Penpot data; TabTab's Penpot link (`attach_penpot_link` stays 0016's desk op); this repository's live link (CEO step after merge).

Order: `delivery-manager` plan -> W-1 -> (W-2 -> W-3) and W-4 in parallel -> W-5, W-6 -> `qa-engineer` -> `appsec` -> `internal-auditor` -> `quality-office` (the maker never verifies). No file is owned by two parallel packets. Pin bump later: a change of `harness/penpot/pin.json` only, lane 1, when the compose file's sha256 is unchanged; a changed compose file needs its new sha256 reviewed in the same change. The Penpot entry of 0020's manifest and `pin.json` must agree (0020's drift test; no 0019 file edit).
