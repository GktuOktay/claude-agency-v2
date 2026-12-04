# 0019 W-1 probes (2026-12-03)

Host: macOS, Docker 29.9.3, Docker Compose v5.7.0. Redaction: no `.env` read or printed, no token used (only the literal string FAKE0000), compose output reduced to derived facts.

## Existing install state (PB-1)
- The install (`~/Desktop/Projects/penpot`, images 2.17.2) was stopped. The main session started its containers with `docker start` (no compose, no recreate) on 2026-12-03 about 15:xx UTC+3 (probe clock 22:15 +03). Nothing in the install was stopped, recreated or edited by W-1.
- File set of the running install, from compose labels `project.config_files`: `docker-compose.yaml` + `docker-compose.export.yaml`. `docker-compose.override.yaml` is not part of it.
- `docker compose up -d` in that folder (default set = yaml + override) fails: `service "penpot-frontend" depends on undefined service "penpot-exporter"` (the override profiles the exporter). So CB-2 `up` must pass `-f docker-compose.yaml -f docker-compose.export.yaml`, not rely on defaults.
- sha256 before and after (identical, `.env` excluded):
  - docker-compose.yaml 9a040db1059794aa...45cef
  - docker-compose.export.yaml 3701e1b1166c0268...bc986
  - docker-compose.override.yaml e796f5d598dfdc2a...600be
- `docker ps` before and after: same 6 penpot containers, same images (frontend, backend, exporter, mcp 2.17.2; postgres:15; valkey/valkey:8.1). mailcatch not running (profile `mail`).
- Observation: `penpot-frontend` is OOMKilled (RestartCount 13, mem_limit 192m from the install's own export override) and restarts in a loop, so `http://localhost:9001` flaps (empty reply, 301, timeouts between 200s). Install-side issue, not touched. Consequence for CB-1: `detect` may see `unreachable`/`timeout`/`not_penpot` on this host while the frontend restarts.
- `node harness/bin/penpot-setup.js detect` cannot run yet (W-2 not built); detect output on this host is deferred to W-2/W-5.

## P-1 official compose at tag 2.17.2
- URL `https://raw.githubusercontent.com/penpot/penpot/2.17.2/docker/images/docker-compose.yaml`, HTTP 200, 7971 bytes, sha256 `79330b4445d6c6dba6918d222d342a365710ba90b6bb8a8eae3d333155b0cf5e`.
- Services: penpot-frontend, penpot-backend, penpot-mcp, penpot-exporter, penpot-postgres, penpot-valkey, penpot-mailcatch. Images use `${PENPOT_VERSION:-2.16}` (default is NOT 2.17.2; override pins explicitly). Unpinned: `sj26/mailcatcher:latest` (A-8); pinned in override as `v0.11.0` (same digest as latest; tag list checked on Docker Hub), so no image is `latest`.
- Published ports upstream: frontend `9001:8080`, mailcatch `1080:1080`, both all-interface. No privileged, no docker.sock (only in a commented traefik example), no bind mounts; named volumes penpot_postgres_v15 and penpot_assets only. No port published for mcp, exporter, backend, postgres, valkey.
- Real `docker compose -f up.yaml -f harness/penpot/docker-compose.pin.yaml config --format json` (no `.env`, scratch dir), derived: frontend `127.0.0.1:9001->8080`, mailcatch `127.0.0.1:1080->1080`, no other ports, privileged none, volume types only `volume`, every image `name:tag@sha256`. Same run without the override: ports have no host_ip (0.0.0.0), confirming the override is needed. `config -q` rc 0.
- Minimum Compose for `!override`: 2.24.4 (from Compose release notes, not re-verified on an old binary; only v5.7.0 available here). Verified: v5.7.0.

## P-7 manifest-list digests (registry via `docker buildx imagetools inspect`, equal to the running install's RepoDigests)
frontend 94fa2864...ea27e, backend 770b55f6...b60bb55, exporter 72a8061e...d84306c8, mcp 84f3f07e...1be37, postgres:15 868b5ee2...11ccd, valkey 8.1 5032c4dd...5454325f7, mailcatcher v0.11.0 57204832...c60533 (full values in `harness/penpot/pin.json`). All match; none is per-arch (installed images are linux/arm64 and RepoDigest equals the list digest).

## P-2 identity endpoint (running install)
- `GET /api/rpc/command/get-profile` with `Accept: application/json`: 200 `{"id":"00000000-0000-0000-0000-000000000000","fullname":"Anonymous User"}` (without Accept: transit JSON, same fields). Pinned marker: that id and fullname. `GET /` is 200 text/html, title `Penpot | Full-stack design`. `/js/config.js` 200 (flags `enable-mcp disable-email-verification ...`).
- Version field: none found on these endpoints (`/js/version.txt` gives 301). Version evidence comes from the image tag only.
- Unknown API path: 405 `method-not-allowed` JSON. nginx answers 301 while restarting/proxying (not 3xx-follow; counts as `not_penpot`).

## P-3 token API
- No real token exists for the probe (none read, none created). Header form `Authorization: Token <token>` is from Penpot docs, not verified with a valid token.
- Observed with `Token FAKE0000`: `get-teams` 401 `authentication-required`; `create-project` (POST, `{}`) 401 `authentication-required`.
- **Spec gap vs CB-7 step 3:** `get-profile` with the fake token returns 200 and the anonymous profile, not 401. Validation by profile call must treat the zero-UUID profile as `token_invalid` (or validate with `get-teams`). Needs a ruling before W-3.
- Not verified (needs a real token on a throwaway profile): profile call shape for a real user, default team, project list and create, 404, 5xx, timeout, token expiry field.

## P-4 first profile and registration
Not verified: would require creating a profile, which modifies the install. Flags seen in `config.js` contain no `disable-registration`, so registration appears open (read).

## P-5 existing install file set
See "Existing install state".

## P-6 MCP
- `penpotapp/mcp:2.17.2` runs `node index.js --multi-user`, package name `mcp-server`, version.txt 2.17.2, no published port (internal only, reachable by the compose network).
- No Penpot MCP registration is present in this session (`claude mcp list` shows none, no `.mcp.json`). The client-side server name is chosen at registration, so `penpot` is unconfirmed (A-7). Decision for W-6: do NOT add `mcp__penpot` to the `product-designer` `tools:` line.
