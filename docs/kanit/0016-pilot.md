# 0016 pilot evidence: SR-IMS on the TabTab desk

Spec: `specs/done/0016-desk-bridge.md` (AC-44, AC-45). Pilot project: SR-IMS (`/Users/goktugoktay/Desktop/Projects/SR-IMS`), backend `tabtab`, server `http://127.0.0.1:7300`.
Date: 2026-12-06. Status: **setup done, binding open** (the CEO step below). Measurements M-0..M-10 not yet taken.

No token, environment variable or `~/.config/tabtab/` content is recorded here.

## 1. Connection (MCP `list_projects`)

```
mcp__tabtab__list_projects
{"items":[
 {"code":"AGNCY","status":"active","untrusted":{"title":"Claude Agency"}},
 {"code":"INSTA","status":"active","untrusted":{"title":"InstaAnalytic"}},
 {"code":"MASA","status":"active","untrusted":{"title":"Proje Masası Portalı"}},
 {"id":"01M81YNS7M31HRVPWK7VP21C2Y","code":"SAR","status":"active","untrusted":{"title":"Search and Rescue Information Management System"}},
 {"code":"STACK", ...}, {"code":"TWIT", ...}, {"code":"VAULT", ...}]}
```

SR-IMS maps to TabTab project `SAR` (imported Plane/BookStack data: reports SAR-RP1..RP31).

## 2. Config `.agency/project.yml`

```
node harness/bin/agency-config.js init --answers <scratchpad>/ans.json --repo-name SR-IMS --out <scratchpad>/project.yml
wrote .../project.yml                                  (exit 0)
node harness/bin/agency-config.js validate SR-IMS/.agency/project.yml
ok /Users/goktugoktay/Desktop/Projects/SR-IMS/.agency/project.yml
node harness/bin/agency-config.js effective SR-IMS/.agency/project.yml
sha12 64a271526503                                     (exit 0)
```

Content: `project.code: SAR`, `title: "SR IMS"`, `human_language: tr`, `desk.backend: tabtab`, `stacks: [dotnet, react]`, `profile: solo-web`, `design.tool: penpot`, `design.penpot.project_name: "SR IMS"`.

## 3. Install (CEO choice: full)

```
sh harness/bin/install-project.sh /Users/goktugoktay/Desktop/Projects/SR-IMS
installed: .../SR-IMS/.claude/settings.json (hooks -> .../claude-agency-v2/harness). Specs go in .../SR-IMS/specs/active, signatures in .../SR-IMS/approvals.
exit=0
```

`SR-IMS/.claude/settings.json` was absent before; it now holds the 0004 hooks (loop, guard, gate `--host`), notify, SubagentStop `desk-hook.js`, SessionStart `session-start.js`, Stop, and the deny rules for `~/.config/tabtab/**`, `~/.config/agency/**`, `~/.cache/agency/**`, `~/.claude/projects/**`. `specs/active/` and `approvals/` created (empty). Observed at once in the running session: the guard refused Bash commands naming `desk-hook`/`session-start` and a `grep` whose argument looked like a `tt.js` write op (`desk/*.js`, false positive).

## 4. Test DESK record

A `qa-engineer` (haiku) report ended with:

```
DESK
create_report "SAR desk pilot test 2026-12-06" "SR-IMS desk pilot (spec 0016): test record written by qa-engineer through the SubagentStop desk hook. Safe to ignore."
```

Result: **not on the desk**. `list_reports project=SAR` still lists 31 reports (SAR-RP1..RP31), none new. Cause:

```
cd SR-IMS && node harness/bin/tt.js doctor
desk: backend=tabtab code=SAR bound=no
warn: token_missing agency-gate
```

The project code is not bound to this repository. `tt.js init` binds it, and because `SAR` is already on the server it asks `Bind project code SAR ... ? [y/N]` on the terminal (`tabtab.js` `init`); an agent session has no TTY, so this is a CEO step. The hook's own log (`~/.cache/agency/<repoId>/hook.log`) is denied to agents by design and was not read. `agency-gate` token missing: gate ops (`record_gate_result`) will fail until the gate identity is issued; `create_report` uses the default identity.

Session-start line: not run here (the guard forbids running `session-start.js` from Bash); it shows in the next session opened in SR-IMS.

## 5. AC-45 bars (state now)

| Bar | State |
|---|---|
| (a) digest ≤ 1,600 bytes | not measured (next session) |
| (b) one line per port write | not measured (no write landed) |
| (c) md records mirrored on desk | not started (no pilot job yet) |
| (d) M-7 ≤ 40 % of M-0 | not measured |
| (e) question shows options + recommendation; answer in next digest | not started |
| (f) zero secret hits | nothing written yet |

## 6. Next steps

1. CEO, own terminal: `cd /Users/goktugoktay/Desktop/Projects/SR-IMS && node /Users/goktugoktay/Desktop/Projects/claude-agency-v2/harness/bin/tt.js init`, answer `y`.
2. New session in SR-IMS: record the session-start line (code, backend, digest bytes).
3. Re-run the test DESK line; record the `list_reports` row.
4. Run the next SR-IMS lane 1/2 job with the desk; fill M-0..M-10 and the AC-45 table.
