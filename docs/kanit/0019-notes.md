# Spec 0019 — Notlar (normatif olmayan metin)

Bu dosya `specs/draft/0019-penpot-setup.md` dosyasindan tasinan, normatif olmayan anlatimi tutar (spec boyut siniri: >=0018 icin 25.600 bayt). Normatif satirlar (CB, PB, Unlocks, Assumptions, Work packets, Test and evidence) spec'te kalir; burada bir celiskide spec kazanir.

## N-1 Summary: mekanizma maddeleri (Detect, Fresh install, Consent, Where references, Agents are fenced, product-designer)

- **Detect:** one GET to the configured URL (default `http://localhost:9001`) plus a Penpot identity check before any token is used. Reachable -> reuse. Not reachable, install directory found (`$PENPOT_HOME`, `~/Desktop/Projects/penpot`, `~/.local/share/penpot/*`) -> start it in place, its files untouched. Neither -> fresh install.
- **Fresh install:** official compose file fetched from `raw.githubusercontent.com/penpot/penpot/<pinned tag>/...` (reference: https://github.com/penpot/penpot; official self-host Docker guide on help.penpot.app), sha256 checked against `harness/penpot/pin.json`; images pinned as `name:tag@sha256:<manifest-list digest>`, never `latest` (currently 2.17.2); every published port forced to `127.0.0.1` with `!override`; named volumes; never `down -v`; the rendered compose config is never printed.
- **Consent:** starting containers needs the CEO's yes, once, on `/dev/tty`; without a terminal the command refuses and runs nothing. The consent screen warns on exposed ports, bind mounts, privileged mode, host network and `docker.sock`.
- **Where references live (Type 1 ruling):** the repo commits only `design.tool: penpot` and `design.penpot.project_name`. URL and project id are machine-local: `~/.config/penpot/<code>.url` and `<code>.project`; the token is `~/.config/penpot/<code>.token` (mode 600, never in repo, argv, environment, log or chat). `link` resolves the id by name lookup; on a mismatch the user-scope value wins.
- **Agents are fenced:** `.claude/settings.json` denies Read/Edit/Write/Grep/Glob on `~/.config/penpot/**` and Bash on `up`, `link`, `add`, `remove`, `apply` and the token path. Residual gap stated (CB-12).
- **`product-designer`:** its playbook gains Penpot use (MCP tools if present, else the current `docs/design/` output and "penpot not verified"); the `mcp__penpot` tool entry is added only if W-1 confirms the server name.

## N-2 Alternatives (board)

| Option | Self-hosted | License | Maintenance | Exit cost |
|---|---|---|---|---|
| Penpot self-hosted (chosen) | yes, Docker | MPL-2.0 (Scout to confirm) | active, releases to 2.17.x (Scout to confirm) | low: repo holds one tool key and a project name |
| Penpot cloud | no, data off machine | same code, hosted terms | operated by Penpot | low, but no Docker step and data leaves the machine |
| Figma (existing MCP) | no | proprietary, paid | commercial | medium: files live in Figma |
| Excalidraw self-hosted | yes | MIT (Scout to confirm) | active (Scout to confirm) | low, but diagrams only, no design tokens or components |
| none (current `docs/design/` text) | n/a | n/a | n/a | none |

## N-3 Intent (long prose)

For the CEO and every new project that has UI work: design work needs a real design tool the agents can point at, without hand-installing it or pasting links. Onboarding finds Penpot if it is there (the CEO already runs 2.17.2 at `~/Desktop/Projects/penpot`), offers to bring it up safely if not, and remembers which Penpot project belongs to the repository. Projects without UI work never see Docker. Now because spec 0016 introduces the onboarding questionnaire and the central project config this hangs on.

## N-4 Flow

### Where does the Penpot step sit in onboarding?
```mermaid
flowchart TD
  Q[Design tool answer] -->|none or unanswered| Z[Config: design none, nothing else]
  Q -->|penpot| K[Config: design.tool penpot only]
  K --> D[detect, CEO terminal or add]
  D -->|reachable| L[link]
  D -->|installed, stopped| U[up: reuse install, CEO yes]
  D -->|absent| F[up: fresh pinned install, CEO yes]
  U --> L
  F --> L
```
Description: the Penpot branch; `up` and `link` run only in the CEO's terminal. Text equivalent: `none`/unanswered ends at config; `penpot` writes `design.tool` only; later `detect` (or `add`) leads to `link` directly when Penpot is reachable, or through `up` (CEO yes) when it is stopped or absent.

## N-5 Gate round 1 (folded): map

| Finding | Where |
|---|---|
| spec-critic #1 cap 8 -> 9 | moved into 0016 (REQ-36, Summary, AC-38, appendix §7.7 row, pin updated by the main session); CB-9 only depends on it |
| #2 lane | header: lane 3, board mandatory |
| #3 compose probe, loopback, min version, `!override` | W-1 P-1, CB-4 |
| #4 probe endpoint, identity, errors | CB-1, CB-7, W-1 P-2/P-3, exit table |
| #5 Type 1: repo holds tool + name only | CB-7, CB-8, A-1 |
| #6-#10 removal path, one confirm, state table, validate before store, team and duplicate rule, `.env` and Bash gap, PB-4, `mcp__penpot` gating, floor in Unlocks, unanswered default, timing | CB-15, CB-14, exit table, CB-7, CB-12, PB-4, CB-11, Unlocks, CB-9, CB-1 |
| appsec S-01..S-08 | CB-8 (code regex), CB-1/7/16 (identity, redirects, URL parse), CB-12 (Bash denies, gap), CB-16 (https + tty), CB-6 (warnings), CB-4 (`!override`), CB-7 (expiry, data note), CB-5 (0600 at open, symlinks, randomBytes), CB-4 (no config print) |
| board: alternatives, manifest-list digest, 0020 manifest, pin bump lane, fresh path kept, STACK.md | Summary table, CB-4, Work packets note, A-12, A-11 |

## N-6 Assumptions: full rationale (spec keeps one-line form)

- A-1 (Type 1, ruled by the main session) Repo commits only `design.tool` and `design.penpot.project_name`; URL and project id are user-scope files; name lookup resolves the id; user scope wins on mismatch. Cost if wrong: one config key and two small files.
- A-2 (Type 3, accepted) The CEO said `ops-steward` runs `add` on request. 0016 REQ-28/REQ-32/REQ-39 forbid `ops-steward` to edit config or run commands, so it prepares the exact command and the CEO runs it.
- A-3 The CEO creates the Penpot access token in the Penpot UI (Profile -> Access tokens) and enters it once at the hidden prompt of `link`; no Penpot email/password is ever stored or sent by us.
- A-4 (Type 2) Fresh install dir `~/.local/share/penpot/<tag>/`; one Penpot per machine, shared by projects, one Penpot project per repository. Cost if wrong: move a directory.
- A-5 (Type 2) Pin is tag 2.17.2 (running now) with manifest-list digests. An existing install is trusted as it is.
- A-6 (Type 3) `ops-steward` has no shell; the main session runs read-only `detect` (the only allowed agent subcommand) and passes the line on.
- A-7 (Type 3) The Penpot MCP server is expected under the name `penpot`; the `mcp__penpot` tool entry exists only if W-1 confirms it.
- A-8 If the official compose at the tag uses an unpinned image (for example the mail catcher), `docker-compose.pin.yaml` pins it by tag and digest; W-1 reports which.
- A-11 A Penpot row goes into `docs/architecture/STACK.md` after signature, written by the main session (not a file of this spec).
- A-12 (Type 2) 0020's manifest already lists Penpot 2.17.2 (frontend, backend, exporter, mcp); `pin.json` becomes the file those pins live in; keeping the two equal is 0020's drift test, not a 0019 task.
- A-13 The Penpot license (MPL-2.0) and maintenance status in the alternatives table are as the CEO/board know them; Scout confirms before the first release.

## N-7 Out of scope: full text

- Installing or registering a Penpot MCP server (user-scope CEO step); `product-designer` works with or without one.
- Creating Penpot accounts, registration policy beyond the official pinned flags; Penpot upgrades beyond a `pin.json` change; Cloudflare-exposed or shared Penpot.
- The live link of this repository's project (CEO runs `link` or `add` after merge; needs his token); migrating old `proje-masasi` Penpot data; TabTab-side Penpot link behavior.
- Any change to 0016 beyond the cap, AC-38 wording and the §7.7 row already made there.

## N-8 W-1 row: full Task and Read cells (moved verbatim by Delta 2; W-1 is delivered)

- Task: W-1 Pin and probes (network, one run; output redacted: no `.env` value, no rendered config text): P-1 official compose at tag 2.17.2: sha256, images, services, published ports, volumes, privileged/docker.sock/bind mounts, any `latest`; real `docker compose config` asserting every binding loopback with the `!override` file; minimum Compose version. P-2 Penpot identity endpoint, expected status and marker, version field. P-3 token API: header form, profile call, default team, project list and create, 401/404/timeout/5xx behavior, token expiry. P-4 first profile and registration need. P-5 the existing install's file set (never open its `.env`); hashes before and after. P-6 MCP server name and the `penpotapp/mcp` image. P-7 manifest-list digests of every image (checked against the running install's RepoDigests)
- Read: `help.penpot.app` self-host Docker guide, https://github.com/penpot/penpot (`docker/images/` at the tag), `~/Desktop/Projects/penpot/docker-compose*.yaml` (not `.env`), `docs/kanit/0016-ekler.md` 7.1, 7.7, `specs/draft/0020-tool-update-watch.md` manifest line
