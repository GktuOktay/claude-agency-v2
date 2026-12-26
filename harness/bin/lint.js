#!/usr/bin/env node
// lint.js: validates the company's agents and playbooks (SOP-01, SOP-02, SOP-09) and the container settings.
// Zero dependencies. Exit 1 on any failure.
"use strict";
const fs = require("fs");
const path = require("path");

const ROOT = process.env.COMPANY_LINT_ROOT ? path.resolve(process.env.COMPANY_LINT_ROOT) : path.resolve(__dirname, "..", "..");
// A redirected lint says so on its first line (spec 0004, AC-6); harness/bin/check unsets the variable before it runs lint.
if (process.env.COMPANY_LINT_ROOT) console.log("LINT ROOT OVERRIDDEN: " + ROOT);
const REQUIRED_SECTIONS = ["Purpose", "Inputs", "Method", "Output template", "Checklist", "Prohibitions", "Tools and permissions", "Stop and escalate", "Examples"];
let failures = 0, checks = 0;
const fail = (m) => { failures++; console.log("FAIL  " + m); };
const ok = (m) => { checks++; console.log("ok    " + m); };

function frontmatter(file) {
  const t = fs.readFileSync(file, "utf8");
  const m = t.match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) return null;
  const fm = {}; let listKey = null;
  for (const line of m[1].split("\n")) {
    const li = line.match(/^\s+-\s+(.*)$/);
    if (li && listKey) { fm[listKey].push(li[1].trim()); continue; }
    const kv = line.match(/^([A-Za-z][\w-]*):\s*(.*)$/);
    if (!kv) continue;
    if (kv[2] === "") { fm[kv[1]] = []; listKey = kv[1]; } else { fm[kv[1]] = kv[2]; listKey = null; }
  }
  return { fm, body: t.slice(m[0].length) };
}

// the units that review: agent-model (spec 0057) and desk-policy gate ops
const GATE_UNITS = ["spec-critic", "appsec", "architecture-board", "qa-engineer", "internal-auditor", "quality-office"];

const skillsDir = path.join(ROOT, ".claude", "skills");
const agentsDir = path.join(ROOT, ".claude", "agents");
const skillNames = new Set();

for (const d of fs.existsSync(skillsDir) ? fs.readdirSync(skillsDir) : []) {
  const f = path.join(skillsDir, d, "SKILL.md");
  if (!fs.existsSync(f)) { fail(`skills/${d}: SKILL.md missing`); continue; }
  const p = frontmatter(f);
  if (!p) { fail(`skills/${d}: frontmatter missing`); continue; }
  if (p.fm.name !== d) fail(`skills/${d}: name '${p.fm.name}' must equal the folder name`);
  if (!p.fm.description || p.fm.description.length < 30) fail(`skills/${d}: description missing or too short`);
  const headings = [...p.body.matchAll(/^##\s+(.+)$/gm)].map((x) => x[1].trim());
  const missing = REQUIRED_SECTIONS.filter((s) => !headings.includes(s));
  const order = REQUIRED_SECTIONS.map((s) => headings.indexOf(s));
  const sorted = order.every((v, i) => i === 0 || v > order[i - 1]);
  if (missing.length) fail(`skills/${d}: missing sections: ${missing.join(", ")}`);
  else if (!sorted) fail(`skills/${d}: sections are not in the standard order`);
  else ok(`skills/${d}: standard playbook format`);
  if (!/- \[ \]/.test(p.body)) fail(`skills/${d}: checklist has no items`);
  skillNames.add(d);
}

for (const f of fs.existsSync(agentsDir) ? fs.readdirSync(agentsDir).filter((x) => x.endsWith(".md")) : []) {
  const p = frontmatter(path.join(agentsDir, f));
  const label = `agents/${f}`;
  if (!p) { fail(`${label}: frontmatter missing`); continue; }
  const { fm } = p;
  let bad = false;
  if (fm.name !== f.replace(/\.md$/, "")) { fail(`${label}: name must equal the file name`); bad = true; }
  if (!fm.description || fm.description.length < 40) { fail(`${label}: description missing or too short`); bad = true; }
  if (!fm.tools) { fail(`${label}: tools allowlist is required (no implicit inheritance)`); bad = true; }
  if (!fm.model) { fail(`${label}: model is required`); bad = true; }
  if (!fm.maxTurns) { fail(`${label}: maxTurns is required (quota guard)`); bad = true; }
  const tools = (fm.tools || "").split(",").map((s) => s.trim());
  if (tools.includes("Agent")) { fail(`${label}: Agent tool not allowed in v0 (flat delegation through the chief of staff)`); bad = true; }
  for (const s of fm.skills || []) if (!skillNames.has(s)) { fail(`${label}: skill '${s}' does not exist`); bad = true; }
  if (!(fm.skills || []).length) { fail(`${label}: every unit needs a playbook skill (SOP-01)`); bad = true; }
  // independence rules (AUD-01): reviewers/critics must have no write tools
  if (["internal-auditor", "spec-critic", "appsec"].includes(fm.name)) {
    const write = tools.filter((t) => ["Write", "Edit", "MultiEdit", "NotebookEdit"].includes(t));
    if (write.length) { fail(`${label}: independent unit must not have write tools (${write.join(",")})`); bad = true; }
  }
  if (!bad) ok(`${label}: valid`);
}

try {
  const s = JSON.parse(fs.readFileSync(path.join(ROOT, "harness", "container-settings.json"), "utf8"));
  const deny = (s.permissions && s.permissions.deny) || [];
  const must = ["Bash(rm *)", "Bash(git push *)", "Bash(curl *)", "Read(~/.company/**)", "Write(approvals/**)", "Edit(approvals/**)"];
  const lacking = must.filter((m) => !deny.includes(m));
  if (lacking.length) fail("container-settings.json: deny rules missing: " + lacking.join(", "));
  else ok("container-settings.json: required deny rules present");
  const hook = JSON.stringify(s.hooks || {});
  if (!/gate\.js/.test(hook)) fail("container-settings.json: gate hook missing");
  else ok("container-settings.json: gate hook present");
} catch (e) { fail("container-settings.json: " + e.message); }

if (fs.existsSync(path.join(ROOT, "harness", "keys"))) {
  const bad = fs.readdirSync(path.join(ROOT, "harness", "keys")).filter((x) => !x.endsWith(".pub.pem") && x !== ".gitkeep");
  if (bad.length) fail("harness/keys contains non-public files: " + bad.join(", "));
  else ok("harness/keys: only public keys");
}

// --- web tools only where research is the job (prompt-injection surface stays small)
const WEB_OK = new Set(["product-manager", "scout"]);
for (const f of fs.existsSync(agentsDir) ? fs.readdirSync(agentsDir).filter((x) => x.endsWith(".md")) : []) {
  const p = frontmatter(path.join(agentsDir, f));
  if (!p) continue;
  const tools = (p.fm.tools || "").split(",").map((s) => s.trim());
  const web = tools.filter((t) => t === "WebFetch" || t === "WebSearch");
  if (web.length && !WEB_OK.has(p.fm.name)) fail(`agents/${f}: web tools (${web.join(",")}) only for ${[...WEB_OK].join(", ")}`);
}
for (const f of fs.existsSync(agentsDir) ? fs.readdirSync(agentsDir).filter((x) => x.endsWith(".md")) : []) {
  const p = frontmatter(path.join(agentsDir, f));
  if (!p) continue;
  const tools = (p.fm.tools || "").split(",").map((s) => s.trim());
  if (tools.some((t) => t === "WebFetch" || t === "WebSearch") && tools.includes("Bash")) fail(`agents/${f}: web tools and Bash together (web content could become commands)`);
}
ok("web tools limited to research units, never combined with Bash");

// --- host guard wired into project settings (envelope on the host)
try {
  const hs = JSON.parse(fs.readFileSync(path.join(ROOT, ".claude", "settings.json"), "utf8"));
  const pre = JSON.stringify((hs.hooks && hs.hooks.PreToolUse) || []);
  if (!/guard\.js/.test(pre)) fail(".claude/settings.json: guard hook (harness/guard.js) is not wired for Bash");
  else ok(".claude/settings.json: envelope guard wired for Bash");
  const stop = JSON.stringify((hs.hooks && hs.hooks.Stop) || []);
  if (!/stop\.js/.test(stop)) fail(".claude/settings.json: Stop hook (harness/stop.js) is not wired");
  else ok(".claude/settings.json: evidence (Stop) hook wired");
} catch (e) { fail(".claude/settings.json: " + e.message); }

// --- visual standards (SOP: visual-standards)
const specT = path.join(ROOT, "templates", "spec-tam.md");
if (fs.existsSync(specT)) {
  const n = (fs.readFileSync(specT, "utf8").match(/```mermaid/g) || []).length;
  if (n < 4) fail(`templates/spec-tam.md: expected at least 4 mermaid diagram slots (UX flow, architecture, data, deployment), found ${n}`);
  else ok(`templates/spec-tam.md: ${n} diagram slots`);
}
const siteDir = path.join(ROOT, "site");
const ALLOWED_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com", "cdnjs.cloudflare.com", "cdn.jsdelivr.net", "unpkg.com"];
for (const f of fs.existsSync(siteDir) ? fs.readdirSync(siteDir).filter((x) => x.endsWith(".html")) : []) {
  const t = fs.readFileSync(path.join(siteDir, f), "utf8"), L = `site/${f}`;
  const problems = [];
  if (!/<meta\s+name="viewport"/.test(t)) problems.push("viewport meta missing");
  if (!/prefers-color-scheme:\s*dark/.test(t)) problems.push("no dark theme");
  if (!/<title>[^<]{3,}<\/title>/.test(t)) problems.push("title missing");
  if (!/<html[^>]*\blang=|documentElement\.lang\s*=/.test(t)) problems.push("page language not set (html lang)");
  for (const m of t.matchAll(/<svg\b([^>]*)>/g)) {
    const a = m[1];
    if (/aria-hidden="true"/.test(a)) continue;
    if (/role="group"/.test(a) && /aria-label="[^"]+"/.test(a)) continue; // interactive graphic with focusable, labelled children
    if (!/role="img"/.test(a)) problems.push("svg without role=img: " + a.slice(0, 50).trim());
    else if (!/aria-label="[^"]+"/.test(a) && !/<title>/.test(t.slice(m.index, m.index + 400))) problems.push("svg role=img without a label");
  }
  for (const m of t.matchAll(/<img\b([^>]*)>/g)) if (!/\balt=/.test(m[1])) problems.push("img without alt");
  // Loaded resources only (src=, and href= on <link>); plain navigation links (<a href>) load nothing (CEO 2026-11-15).
  const loaded = [...t.matchAll(/\bsrc="(https?:\/\/[^"]+)"/g), ...t.matchAll(/<link\b[^>]*\bhref="(https?:\/\/[^"]+)"/g)];
  for (const m of loaded) {
    let h = ""; try { h = new URL(m[1]).hostname; } catch {}
    if (h && !ALLOWED_HOSTS.includes(h)) problems.push("external host not allowed: " + h);
  }
  if (problems.length) fail(`${L}: ${[...new Set(problems)].join("; ")}`); else ok(`${L}: visual standards (viewport, dark theme, labelled svgs, hosts)`);
}
// agent image: pinned versions, no floating tags (supply chain)
try {
  const df = fs.readFileSync(path.join(ROOT, "harness", "docker", "Dockerfile"), "utf8");
  const bad = [];
  if (!/ARG CLAUDE_CODE_VERSION=\d+\.\d+\.\d+/.test(df)) bad.push("Claude Code version not pinned");
  if (!/ARG GRAPHIFY_VERSION=\d+\.\d+\.\d+/.test(df)) bad.push("graphify version not pinned");
  if (/playwright/i.test(df) && !/ARG PLAYWRIGHT_VERSION=\d+\.\d+\.\d+/.test(df)) bad.push("Playwright version not pinned");
  if (/axe-core/i.test(df) && !/ARG AXE_PLAYWRIGHT_VERSION=\d+\.\d+\.\d+/.test(df)) bad.push("axe version not pinned");
  for (const m of df.matchAll(/^FROM\s+(\S+)/gm)) if (/:latest$|^[^:\s]+$/.test(m[1]) && !/^\w+$/.test(m[1])) bad.push("floating base image: " + m[1]);
  if (/\bsudo\b|--privileged/.test(df)) bad.push("privilege escalation in Dockerfile");
  if (bad.length) fail("harness/docker/Dockerfile: " + bad.join("; ")); else ok("harness/docker/Dockerfile: pinned versions, no floating tags");
} catch (e) { fail("harness/docker/Dockerfile: " + e.message); }

// container hardening flags: nothing weakens the agent container (AppSec review 2026-11-02)
{
  const binDir = path.join(ROOT, "harness", "bin"); const bad = [];
  for (const f of fs.readdirSync(binDir).filter((x) => x.endsWith(".sh"))) {
    const s = fs.readFileSync(path.join(binDir, f), "utf8").split("\n").filter((l) => !/^\s*#/.test(l)).join("\n");
    if (/seccomp=unconfined|--privileged|--cap-add|--ipc=host|docker\.sock/.test(s)) bad.push(`${f}: weakening flag or docker socket`);
    if (/--no-sandbox/.test(s) && f !== "visual-check.sh") bad.push(`${f}: --no-sandbox only allowed in visual-check.sh`);
  }
  const vc = fs.existsSync(path.join(binDir, "visual-check.sh")) ? fs.readFileSync(path.join(binDir, "visual-check.sh"), "utf8") : "";
  if (vc && !(/--network none/.test(vc) && /:ro/.test(vc) && !/--env-file|HTTPS?_PROXY/.test(vc.split("\n").filter((l) => !/^\s*#/.test(l)).join("\n")))) bad.push("visual-check.sh: must run with --network none, read-only page dir, no env-file and no proxy");
  if (bad.length) fail("container flags: " + bad.join("; ")); else ok("container flags: no weakening flags, --no-sandbox only in the isolated visual container");
}

// CI workflows: pinned actions, minimal permissions, no dangerous triggers (supply chain)
{
  const wfDir = path.join(ROOT, ".github", "workflows"); const bad = [];
  for (const f of fs.existsSync(wfDir) ? fs.readdirSync(wfDir).filter((x) => /\.ya?ml$/.test(x)) : []) {
    const s = fs.readFileSync(path.join(wfDir, f), "utf8");
    const code = s.split("\n").filter((l) => !/^\s*#/.test(l)).join("\n");
    for (const m of code.matchAll(/^\s*-?\s*uses:\s*(\S+)/gm)) if (!/^[\w.-]+\/[\w.\/-]+@[0-9a-f]{40}$/.test(m[1]) && !m[1].startsWith("./")) bad.push(`${f}: action not pinned to a commit SHA: ${m[1]}`);
    if (!/^permissions:/m.test(code)) bad.push(`${f}: top-level permissions block missing`);
    if (/permissions:[\s\S]{0,80}(write-all|contents:\s*write)/.test(code)) bad.push(`${f}: write permissions (CI must not publish or push)`);
    if (/pull_request_target/.test(code)) bad.push(`${f}: pull_request_target is forbidden`);
    if (/\$\{\{\s*github\.event\.(issue|pull_request|comment|head_commit)[^}]*\}\}/.test(code) && /run:/.test(code)) bad.push(`${f}: untrusted event text interpolated into a script`);
    if (/secrets\./.test(code)) bad.push(`${f}: CI check must not use secrets`);
  }
  if (!fs.existsSync(path.join(wfDir, "check.yml"))) bad.push("check.yml workflow missing");
  if (bad.length) fail("CI workflows: " + bad.join("; ")); else ok("CI workflows: actions pinned to SHAs, read-only permissions, no secrets, no dangerous triggers");
}

// playbook evaluation sets (SOP-04): every unit playbook has a set of >=3 cases that checks itself
{
  const evalMod = require("./eval.js"); const bad = [];
  const unitSkills = new Set();
  for (const f of fs.existsSync(agentsDir) ? fs.readdirSync(agentsDir).filter((x) => x.endsWith(".md")) : []) {
    const p = frontmatter(path.join(agentsDir, f)); if (p && (p.fm.skills || [])[0]) unitSkills.add(p.fm.skills[0]);
  }
  // spec 0008 REQ-28: a skill whose description starts "Playbook:" needs an eval set even when no unit owns it (on-demand playbooks)
  const evalSkills = new Set(unitSkills);
  for (const d of fs.existsSync(skillsDir) ? fs.readdirSync(skillsDir) : []) {
    const f = path.join(skillsDir, d, "SKILL.md");
    const p = fs.existsSync(f) ? frontmatter(f) : null;
    if (p && /^Playbook:/.test(p.fm.description || "")) evalSkills.add(d);
  }
  for (const s of evalSkills) {
    const file = path.join(ROOT, "evals", s + ".md");
    if (!fs.existsSync(file)) { bad.push(`evals/${s}.md missing`); continue; }
    for (const pr of evalMod.validate(file)) bad.push(`evals/${s}.md: ${pr}`);
  }
  if (bad.length) fail("evaluation sets: " + bad.join("; ")); else ok(`evaluation sets: ${evalSkills.size} playbooks, each with >=3 self-checking cases`);
}

// notification and enforcement-file hooks, and the templates the processes rely on
try {
  const hs = JSON.parse(fs.readFileSync(path.join(ROOT, ".claude", "settings.json"), "utf8"));
  const notif = JSON.stringify((hs.hooks && hs.hooks.Notification) || []);
  if (!/notify\.js/.test(notif)) fail(".claude/settings.json: Notification hook (harness/notify.js) is not wired"); else ok(".claude/settings.json: CEO notification hook wired");
  const pre = (hs.hooks && hs.hooks.PreToolUse) || [];
  if (!/loop\.js/.test(JSON.stringify(pre))) fail(".claude/settings.json: loop guard (harness/loop.js) is not wired"); else ok(".claude/settings.json: loop guard wired (all tools)");
  const cs = JSON.parse(fs.readFileSync(path.join(ROOT, "harness", "container-settings.json"), "utf8"));
  if (!/loop\.js/.test(JSON.stringify((cs.hooks && cs.hooks.PreToolUse) || []))) fail("container-settings.json: loop guard (loop.js) is not wired"); else ok("container-settings.json: loop guard wired");
  // host-gate-owner (AC-12, board-K5): on the host one hook owns the file tools, the gate in host mode. It must run for
  // each of the four tools; no entry that covers a file tool may run the guard or the gate in another form (two owners
  // would mean two answers for one edit); the guard stays wired for Bash. The '|| exit 2' suffix is hook-wrapper's rule.
  {
    const FILE_TOOLS = ["Write", "Edit", "MultiEdit", "NotebookEdit"];
    // Does an entry's matcher cover the tool? No matcher, "" and "*" cover every tool; otherwise a name list (a|b) or a
    // regular expression over the whole name. `unsure` is the answer for a matcher this rule cannot read.
    const covers = (matcher, tool, unsure) => {
      if (matcher === undefined || matcher === null || matcher === "" || matcher === "*") return true;
      if (typeof matcher !== "string") return unsure;
      if (matcher.split("|").map((x) => x.trim()).includes(tool)) return true;
      try { return new RegExp("^(?:" + matcher + ")$").test(tool); } catch { return unsure; }
    };
    const commandsOf = (e) => ((e && Array.isArray(e.hooks)) ? e.hooks : []).map((h) => (h && typeof h.command === "string" ? h.command : ""));
    const isHostGate = (c) => /\bgate\.js\b["']?\s+--host(?=\s|$)/.test(c);
    const entries = Array.isArray(pre) ? pre : [];
    const bad = [];
    for (const tool of FILE_TOOLS) {
      if (!entries.some((e) => covers(e && e.matcher, tool, false) && commandsOf(e).some(isHostGate))) bad.push(`the host gate (gate.js --host) is not wired for ${tool}`);
      const others = entries.filter((e) => covers(e && e.matcher, tool, true)).flatMap(commandsOf).filter((c) => /\b(gate|guard)\.js\b/.test(c) && !isHostGate(c));
      if (others.length) bad.push(`${tool} also runs ${[...new Set(others.map((c) => (/\bguard\.js\b/.test(c) ? "guard.js" : "gate.js without --host")))].join(" and ")} (one owner: only gate.js --host decides a file-tool write)`);
      // One owner also means one run (AC-12, QA D-1): the host gate command twice for a tool is two answers for one edit.
      // Counted among the commands that carry the '|| exit 2' suffix: one without it already fails hook-wrapper (every
      // gate.js command does), so no duplicate passes lint, and that finding keeps its own rule id alone (T-7 case of AC-11).
      const owners = entries.filter((e) => covers(e && e.matcher, tool, true)).flatMap(commandsOf).filter((c) => isHostGate(c) && /\|\| exit 2\s*$/.test(c)).length;
      if (owners > 1) bad.push(`${tool} runs the host gate (gate.js --host) ${owners} times (one owner: one entry, one command per file tool)`);
    }
    if (!entries.some((e) => covers(e && e.matcher, "Bash", false) && commandsOf(e).some((c) => /\bguard\.js\b/.test(c)))) bad.push("the guard (guard.js) is not wired for Bash");
    if (bad.length) fail("host-gate-owner .claude/settings.json: " + bad.join("; "));
    else ok("host-gate-owner: gate.js --host is the one owner of Write, Edit, MultiEdit and NotebookEdit; the guard is wired for Bash");
  }
} catch (e) { fail(".claude/settings.json: " + e.message); }
for (const t of ["scorecard.md", "uyum-kontrol.md", "olay-postmortem.md", "destek-triyaj.md"]) {
  if (!fs.existsSync(path.join(ROOT, "templates", t))) fail(`templates/${t} missing`);
}
ok("process templates present (scorecard, compliance, incident, support triage)");

// the intro page's node map is generated from the real agents: it must not drift
try {
  require("child_process").execFileSync("node", [path.join(__dirname, "site-data.js"), "--check"], { stdio: "pipe" });
  ok("site/index.html: node-map data matches the agents and relations");
} catch (e) { fail("site/index.html: node-map data is stale or invalid (run node harness/bin/site-data.js --write): " + String(e.stderr || e.message).trim().split("\n")[0]); }

// graph output stays out of git
const gi = fs.existsSync(path.join(ROOT, ".gitignore")) ? fs.readFileSync(path.join(ROOT, ".gitignore"), "utf8") : "";
if (!/graphify-out/.test(gi)) fail(".gitignore: graphify-out/ must be ignored (derived output)"); else ok(".gitignore: graphify-out/ ignored");

// ---- spec 0004 rules. Each prints its rule id as the first word after "FAIL  " or "WARN  " (spec §9);
// harness/test/lint-rules.sh asserts the ids. A WARN line does not change the exit code.
const warn = (m) => console.log("WARN  " + m);
const q = (s) => JSON.stringify(String(s)).slice(0, 200);          // spec and glob text is chosen by an agent: always quoted

// unlocks-header, unlocks-row2 (AC-6, §7.3, Ruling R-10): an active spec fails, a draft only warns.
{
  let policy = null;
  try { policy = require(path.join(__dirname, "..", "policy.js")); } catch (e) { fail("unlocks-header harness/policy.js cannot be loaded: " + String(e.message).split("\n")[0]); }
  const SAMPLES = ["CLAUDE.md", ".mcp.json", ".claude/settings.json", ".claude/settings.local.json", ".claude/commands/x.md", ".github/workflows/check.yml",
    "harness/keys/ceo.pub.pem", "harness/container-settings.json",
    ...["approval", "gate", "guard", "loop", "notify", "policy", "stop"].map((n) => `harness/${n}.js`), "harness/x.js",
    ...["approve", "ceo-keygen", "company-run", "install-project", "install-global"].map((n) => `harness/bin/${n}.sh`)];
  const walk = (dir, rel, out) => {
    let entries = []; try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return out; }
    for (const e of entries) {
      if (e.name === ".git" || e.name === "node_modules") continue;
      const r = rel ? rel + "/" + e.name : e.name;
      if (e.isDirectory()) walk(path.join(dir, e.name), r, out); else out.push(r);
    }
    return out;
  };
  // Every path the policy puts in row 2: the files of the tree plus the fixed sample list. Each entry carries the
  // root-relative path and, for a nested root, the path relative to that root (globs are matched against both).
  let row2 = null;
  const enforcementPaths = () => {
    if (row2) return row2;
    row2 = [];
    const ctx = { root: ROOT, mainRoot: ROOT, mode: "host", cfgDirs: [], home: null, platform: process.platform };
    for (const rel of new Set([...SAMPLES, ...walk(ROOT, "", [])])) {
      let c; try { c = policy.classify(path.join(ROOT, rel), ctx); } catch { c = { row: 2, rel }; }   // unresolvable: counted (fail closed)
      if (c.row === 2) row2.push([...new Set([rel, c.rel])]);
    }
    return row2;
  };
  const dirs = [["active", fail], ["draft", warn]];
  for (const [kind, report] of dirs) {
    const dir = path.join(ROOT, "specs", kind);
    const files = policy && fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith(".md")).sort() : [];
    let badHeader = 0, badGlob = 0;
    for (const f of files) {
      const label = `specs/${kind}/${f}`;
      let h; try { h = policy.parseHeader(fs.readFileSync(path.join(dir, f), "utf8")); } catch (e) { h = { unlocks: null, errors: ["not readable: " + e.message] }; }
      if (h.errors.length || !Array.isArray(h.unlocks)) { badHeader++; report(`unlocks-header ${q(label)}: invalid 'Unlocks:' header, the whole field is ignored: ${h.errors.join("; ")}`); continue; }
      // §7.3 as amended by the delta of 2026-11-22: an exact path may open an enforcement file, a glob never does.
      // Entry kinds come from the policy (unlockKinds, Ruling R-23), so lint, the gate and the signing preview agree.
      const hits = [];
      const kinds = policy.unlockKinds(h.unlocks, ROOT, { root: ROOT, mainRoot: ROOT, mode: "host", cfgDirs: [], home: null, platform: process.platform });
      const fold = (s) => String(s).normalize("NFC").toLowerCase();
      for (const g of h.unlocks) {
        if (/[*?]/.test(g)) {
          // Folded on every platform: a glob that reaches row 2 on darwin or win32 is refused everywhere (row 2 itself folds everywhere, R-14).
          const hit = enforcementPaths().find((names) => names.some((n) => policy.matchGlob(g, n, true)));
          if (hit) hits.push(`glob ${q(g)} matches enforcement path ${q(hit[0])}`);
        } else if (kinds.locked.includes(g)) {
          hits.push(`${q(g)} is a locked path: no header opens signatures, keys or git metadata`);
        } else if (kinds.enforcement.includes(g)) {
          // Ruling R-27: the gate compares with exact case, so an entry that differs from a known enforcement path only in case opens nothing its author meant.
          const known = enforcementPaths().flat();
          const twin = known.find((n) => fold(n) === fold(g));
          if (twin && !known.some((n) => n.normalize("NFC") === g.normalize("NFC"))) hits.push(`${q(g)} names enforcement path ${q(twin)} in another case (the exact path is required)`);
        }
      }
      if (hits.length) { badGlob++; report(`unlocks-row2 ${q(label)}: an exact path may open an enforcement file, a glob never does: ${hits.join("; ")}`); }
    }
    if (kind === "active" && policy) {
      if (!badHeader) ok(`unlocks-header: ${files.length} active spec(s), 'Unlocks:' header valid or absent`);
      if (!badGlob) ok("unlocks-row2: no glob of an active spec reaches an enforcement path, no literal entry is locked or wrongly cased");
    }
  }
}

// hook-wrapper (AC-11): a gate or guard hook that crashes or is missing must block (exit 2), a stop hook must not.
{
  const WRAPPED = /\|\| exit 2\s*$/;
  const commands = (file) => {
    const s = JSON.parse(fs.readFileSync(path.join(ROOT, file), "utf8")); const out = [];
    for (const [event, entries] of Object.entries((s && s.hooks) || {})) {
      for (const e of Array.isArray(entries) ? entries : []) for (const h of (e && e.hooks) || []) if (h && typeof h.command === "string") out.push({ event, command: h.command });
    }
    return out;
  };
  const bad = [];
  try {
    for (const { event, command } of commands(path.join(".claude", "settings.json"))) {
      if (/\b(gate|guard)\.js\b/.test(command) && !WRAPPED.test(command)) bad.push(`.claude/settings.json: ${event} command for ${/gate\.js/.test(command) ? "gate.js" : "guard.js"} lacks the '|| exit 2' suffix`);
      if ((/\bstop\.js\b/.test(command) || /^(Stop|SubagentStop)$/.test(event)) && /\|\|\s*exit\s+2\b/.test(command)) bad.push(`.claude/settings.json: ${event} stop command carries '|| exit 2'`);
    }
  } catch (e) { bad.push(".claude/settings.json: " + e.message); }
  try {
    for (const { event, command } of commands(path.join("harness", "container-settings.json"))) {
      if (/\bgate\.js\b/.test(command) && !WRAPPED.test(command)) bad.push(`harness/container-settings.json: ${event} command for gate.js lacks the '|| exit 2' suffix`);
    }
  } catch (e) { bad.push("harness/container-settings.json: " + e.message); }
  if (bad.length) fail("hook-wrapper " + bad.join("; ")); else ok("hook-wrapper: gate and guard commands end with '|| exit 2', stop commands do not");
}

// fixture-sanitized (AC-13): the repository is public, so a recorded hook payload carries no home path and no session id.
{
  const dir = path.join(ROOT, "harness", "test", "fixtures");
  const PATTERNS = [["/Users/ path", /\/Users\//], ["/home/<name> path", /\/home\/[a-z]/], ["UUID", /[0-9a-f]{8}-[0-9a-f]{4}-/i]];
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort() : [];
  const bad = [];
  if (!files.length) bad.push("harness/test/fixtures: no fixture found");
  for (const f of files) {
    const t = fs.readFileSync(path.join(dir, f), "utf8");
    try { JSON.parse(t); } catch { bad.push(`${f}: does not parse as JSON`); }
    for (const [name, re] of PATTERNS) if (re.test(t)) bad.push(`${f}: contains a ${name}`);   // the match itself is never printed
  }
  for (const f of ["pretooluse-main.json", "pretooluse-subagent.json", "subagentstop.json"]) {
    if (files.length && !files.includes(f)) warn(`fixture-sanitized harness/test/fixtures/${f} is missing (AC-13 names it; not captured in T-1)`);
  }
  if (bad.length) fail("fixture-sanitized " + bad.join("; ")); else ok(`fixture-sanitized: ${files.length} fixture(s) parse, no home path, no UUID`);
}

// texts-0004 (AC-14): string checks against the real files: the README and template parts (T-8, T-8b), and the exact
// texts of spec 0004 §7.6 for CLAUDE.md rule 1 and two lines of .claude/rules/routing.md (T-9, written together with
// the wiring those texts describe, REQ-32).
{
  const RULE1 = "1. **No signature, no code.** Every job starts with a spec (large job: `templates/spec-tam.md`, small job/bug: `spec-hizli.md`). Only the CEO signs a spec (`harness/`), in his own terminal; an agent does not sign and does not write to the signature directory. Where the hook set of spec 0004 is installed, the host hooks do not let an unsigned edit to code or product config through silently: sessions run in `auto` mode, where it is refused (in a mode proven to show the CEO's permission dialog it gets that dialog); an exception for a whole job is a quick spec plus one signature. The host hooks stop accidents, not a determined agent, and have known gaps (`harness/README.md`). If a signed spec changes, the signature drops: stop, write a delta plan, get it re-signed.";
  const LANE0 = "- **0** chat, trivial fix, rename, config tweak: the main session answers chat and decides, a `haiku` or `sonnet` subagent does the trivial fix, rename or config tweak, fresh test/build output shown. No spec, no units. Where the hook set of spec 0004 is installed, an unsigned code edit on the host is refused in `auto` mode, in which sessions run, until a signed active spec opens it (in a mode proven to show the permission dialog it needs a CEO click).";
  const LASTLINE = "Default stack .NET + React, a preference not a restriction. Where the hook set of spec 0004 is installed (`harness/bin/install-project.sh` from spec 0004 on, or its entries merged by hand; earlier installs keep the old hooks) and the workspace has a `specs/` folder, the host hooks do not let an unsigned code or product-config edit through silently, nor an enforcement-file edit unless the signed spec's `Unlocks:` names that file by its exact path (refusal in `auto` mode, in which sessions run; a dialog in a mode proven to show it); they stop accidents, not a determined agent, and have known gaps (`harness/README.md`, Bilinen boşluklar). Elsewhere follow the pipeline by instruction and get spec approval in chat.";
  const bad = [];
  const read = (rel) => { try { return fs.readFileSync(path.join(ROOT, rel), "utf8"); } catch { bad.push(`${rel}: not readable`); return null; } };
  // The body of a level-2 section: the lines after the exact heading line, up to the next level-2 heading.
  const section = (text, heading) => {
    const lines = text.split("\n").map((l) => l.replace(/\r$/, ""));
    const i = lines.indexOf(heading); if (i < 0) return null;
    const j = lines.findIndex((l, k) => k > i && l.startsWith("## "));
    return lines.slice(i + 1, j < 0 ? undefined : j).join("\n");
  };
  const README = "harness/README.md";
  const ORDER = "hard-deny > enforcement > product-config > code > outside > free";                    // Ruling R-17
  const RULE = "classify both the lexical and the resolved path, stronger class wins";                 // the name §7.1.1 defines
  const EXACT = "an exact path may open an enforcement file, a glob never does";                       // the rule name §7.3 defines
  const BLOCK = "ENFORCEMENT FILES THIS SIGNATURE OPENS";                                              // the preview heading of §7.5
  const readme = read(README);
  if (readme !== null) {
    const gaps = section(readme, "## Bilinen boşluklar");
    if (gaps === null) bad.push(`${README}: section '## Bilinen boşluklar' missing`);
    else {
      const missing = [];
      // An id counts only where it opens its own entry (a table row or a list item): a mention such as "G-1..G-22" or "see G-21" is no entry.
      for (let n = 1; n <= 22; n++) if (!new RegExp(`^(\\| ?|[-*] )G-${n}(?![\\w-])`, "m").test(gaps)) missing.push("G-" + n);
      if (missing.length) bad.push(`${README}: '## Bilinen boşluklar' lacks ${missing.join(", ")}`);
    }
    const classes = section(readme, "## Yol sınıfları");
    if (classes === null) bad.push(`${README}: section '## Yol sınıfları' missing`);
    else {
      if (!classes.includes(ORDER)) bad.push(`${README}: '## Yol sınıfları' lacks the strength order '${ORDER}'`);
      if (!classes.includes(RULE)) bad.push(`${README}: '## Yol sınıfları' lacks the rule '${RULE}'`);
      if (!classes.includes(EXACT)) bad.push(`${README}: '## Yol sınıfları' lacks the rule '${EXACT}'`);
    }
    // Delta 2026-11-22 (T-8b, AC-14): where and how the CEO signs, the permission-mode section, and the amended G-1 row.
    const signing = section(readme, "## CEO nerede ve nasıl imzalar");
    if (signing === null) bad.push(`${README}: section '## CEO nerede ve nasıl imzalar' missing`);
    else if (!signing.includes(BLOCK)) bad.push(`${README}: '## CEO nerede ve nasıl imzalar' lacks '${BLOCK}'`);
    if (section(readme, "## İzin kipi ve onay penceresi") === null) bad.push(`${README}: section '## İzin kipi ve onay penceresi' missing`);
    if (gaps !== null) {
      const g1 = gaps.split("\n").find((l) => /^\| ?G-1(?![\w-])/.test(l));
      if (g1 !== undefined && !g1.includes("Unlocks:")) bad.push(`${README}: the G-1 row of '## Bilinen boşluklar' lacks 'Unlocks:'`);
    }
  }
  for (const rel of ["templates/spec-tam.md", "templates/spec-hizli.md"]) {
    const t = read(rel); if (t === null) continue;
    const lines = t.split("\n").map((l) => l.replace(/\r$/, ""));
    const end = lines.findIndex((l) => l.startsWith("## "));
    const n = (end < 0 ? lines : lines.slice(0, end)).filter((l) => /^- Unlocks: /.test(l)).length;   // header as in §7.3
    if (n !== 1) bad.push(`${rel}: the header must carry the optional '- Unlocks: ' line exactly once, found ${n}`);
  }
  // T-9: the three exact texts of §7.6. Each is one whole line; a rule or lane line is found by how it starts, so the
  // text moved elsewhere, changed, or followed by a later last line does not count.
  const linesOf = (t) => t.split("\n").map((l) => l.replace(/\r$/, ""));
  const claude = read("CLAUDE.md");
  if (claude !== null && linesOf(claude).find((l) => l.startsWith("1. ")) !== RULE1) bad.push("CLAUDE.md: rule 1 is not the exact text of spec 0004 §7.6");
  const routing = read(".claude/rules/routing.md");
  if (routing !== null) {
    const lines = linesOf(routing);
    if (lines.find((l) => l.startsWith("- **0** ")) !== LANE0) bad.push(".claude/rules/routing.md: the lane-0 line is not the exact text of spec 0004 §7.6");
    if (lines.filter((l) => l.trim() !== "").pop() !== LASTLINE) bad.push(".claude/rules/routing.md: the last line is not the exact text of spec 0004 §7.6");
  }
  if (bad.length) fail("texts-0004 " + bad.join("; "));
  else ok("texts-0004: harness/README.md names G-1..G-22, the class strength order and the two-path rule; both spec templates carry '- Unlocks:'; CLAUDE.md rule 1 and the lane-0 and last lines of routing.md are the texts of §7.6");
}

// md-freeze (spec 0017, AC-2): a file whose line 1 is the freeze pointer must keep its body (all bytes after line 1's
// newline) under the pointer's sha256, and line 1 must equal line 1 of the file on `main` when that is a pointer.
// A file without a pointer on either side is not checked. Stops accidents, not a determined agent (T-8).
{
  const POINTER = /^<!-- frozen: spec 0017; live record: desk; body-sha256 ([0-9a-f]{64}) -->$/;
  const bad = [];
  // appsec S-02: anchor on the remote-tracking main first (a local `main` can be moved), then the local one. No anchor and
  // a pointer-tracked file: fail under CI=true (the PR checkout must fetch main); not-CI keeps the old "not checked".
  const gitq = (args) => require("child_process").spawnSync("git", ["-C", ROOT].concat(args), { encoding: "buffer", maxBuffer: 64 * 1024 * 1024 });
  let anchor = null;
  if (fs.existsSync(path.join(ROOT, ".git"))) {
    for (const ref of ["refs/remotes/origin/main", "refs/heads/main"]) if (gitq(["rev-parse", "--verify", "-q", ref + "^{commit}"]).status === 0) { anchor = ref; break; }
  }
  for (const rel of ["STATE.md", "docs/ACIK-ISLER.md", "docs/KARARLAR.md"]) {
    let buf = null;
    try { buf = fs.readFileSync(path.join(ROOT, rel)); } catch { /* absent: not checked */ }
    let mainLine1 = null;
    if (anchor !== null) {
      const r = gitq(["show", anchor + ":" + rel]);
      if (r.status === 0) mainLine1 = r.stdout.toString("utf8").split("\n")[0].replace(/\r$/, "");
    }
    const mainPointer = mainLine1 !== null && POINTER.test(mainLine1);
    let line1 = null, body = null;
    if (buf !== null) {
      const nl = buf.indexOf(10);
      line1 = (nl < 0 ? buf : buf.subarray(0, nl)).toString("utf8");
      body = nl < 0 ? Buffer.alloc(0) : buf.subarray(nl + 1);
    }
    // appsec S-02 / N-1: under CI with no anchor nothing can be compared, so every present file fails, pointer or not.
    if (anchor === null && process.env.CI === "true" && buf !== null) { bad.push(rel + " (CI: no origin/main or main to anchor line 1)"); continue; }
    const pointerLike = line1 !== null && line1.startsWith("<!-- frozen:");
    if (!mainPointer && !pointerLike) continue;
    const m = line1 === null ? null : POINTER.exec(line1);
    if (!m) { bad.push(rel); continue; }
    if (require("crypto").createHash("sha256").update(body).digest("hex") !== m[1]) { bad.push(rel); continue; }
    if (mainPointer && line1 !== mainLine1) bad.push(rel);
  }
  if (bad.length) for (const f of bad) fail("md-freeze: " + f);
  else ok("md-freeze: no frozen file changed");
}

// spec-size, spec-summary, spec-packets, spec-template (spec 0018): active fails, draft warns (R-10 pattern).
{
  const NEW_FROM = 18, MAX_BYTES = 25600;
  // visible lines: not inside a fenced block or an HTML comment (both still count for size)
  const visible = (text) => {
    const out = []; let fence = false, comment = false;
    for (const raw of text.split("\n")) {
      const l = raw.replace(/\r$/, "");
      if (comment) { if (l.includes("-->")) comment = false; out.push(null); continue; }
      if (fence) { if (l.startsWith("```")) fence = false; out.push(null); continue; }
      if (l.startsWith("```")) { fence = true; out.push(null); continue; }
      if (l.trimStart().startsWith("<!--") ) { if (!l.includes("-->")) comment = true; out.push(null); continue; }
      out.push(l);
    }
    return out;
  };
  const cells = (l) => l.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
  const isPlaceholder = (c) => /^<[^>]*>$/.test(c);
  // first table after the heading: header cells 1-3 Task/Read/Files, separator, then data rows (needReal: one non-placeholder row)
  const packetsOk = (vis, needReal) => {
    const h = vis.findIndex((l) => l !== null && /^## Work packets\s*$/.test(l));
    if (h < 0) return false;
    let i = h + 1;
    while (i < vis.length && (vis[i] === null || vis[i].trim() === "")) i++;
    // the table must be the first visible non-blank content that starts with a pipe, before the next heading
    for (let j = h + 1; j < vis.length; j++) { if (vis[j] !== null && /^## /.test(vis[j])) return false; if (vis[j] !== null && /^\s*\|/.test(vis[j])) { i = j; break; } }
    if (i >= vis.length || vis[i] === null || !/^\s*\|/.test(vis[i])) return false;
    const hd = cells(vis[i]);
    if (!(hd.length >= 3 && /^task/i.test(hd[0]) && /^read/i.test(hd[1]) && /^files/i.test(hd[2]))) return false;
    const sep = vis[i + 1];
    if (sep === undefined || sep === null || !/^\s*\|[\s:|-]+\|?\s*$/.test(sep) || !sep.includes("-")) return false;
    if (!needReal) return true;
    for (let k = i + 2; k < vis.length && vis[k] !== null && /^\s*\|/.test(vis[k]); k++) {
      const c = cells(vis[k]);
      if (c.length >= 3 && [c[0], c[1], c[2]].every((x) => x !== "" && !isPlaceholder(x))) return true;
    }
    return false;
  };
  const summaryLines = (vis) => {
    const first = vis.findIndex((l) => l !== null && /^## /.test(l));
    if (first < 0 || !/^## Summary\s*$/.test(vis[first])) return null;
    return first;
  };
  const checkSpec = (text, raw) => {   // returns array of [rule, message]
    const bad = [];
    const rawLines = text.split("\n").map((l) => l.replace(/\r$/, ""));
    const vis = visible(text);
    const header = rawLines.slice(0, Math.max(0, rawLines.findIndex((l) => /^## /.test(l))));
    const exc = header.find((l) => /^- Size exception:/.test(l));
    const bytes = Buffer.byteLength(text, "utf8");
    if (bytes > MAX_BYTES && !(exc && exc.replace(/^- Size exception:/, "").trim() !== "")) bad.push(["spec-size", `${raw}: ${bytes} bytes, above ${MAX_BYTES} (move evidence to docs/kanit/ or add a '- Size exception:' header line)`]);
    const tier = header.find((l) => /^- Tier:/.test(l)) || "";
    if (!/\blane 1\b/i.test(tier)) {
      const first = summaryLines(vis);
      let okS = false;
      if (first !== null) {
        let end = vis.findIndex((l, idx) => idx > first && l !== null && /^## /.test(l)); if (end < 0) end = vis.length;
        const body = rawLines.slice(first + 1, end);
        while (body.length && body[0].trim() === "") body.shift();
        while (body.length && body[body.length - 1].trim() === "") body.pop();
        okS = body.length >= 1 && body.length <= 40 && body.some((l, idx) => l.trim() !== "" && vis[first + 1 + (rawLines.slice(first + 1, end).length - body.length > 0 ? rawLines.slice(first + 1, end).findIndex((x) => x.trim() !== "") : 0) + idx] !== null);
      }
      if (!okS) bad.push(["spec-summary", `${raw}: the first '## ' heading must be '## Summary' with 1 to 40 lines (at least one visible text line)`]);
      if (!packetsOk(vis, true)) bad.push(["spec-packets", `${raw}: needs a '## Work packets' table with header Task | Read | Files and at least one real row`]);
    }
    return bad;
  };
  const found = { "spec-size": [], "spec-summary": [], "spec-packets": [], "spec-template": [] };
  const warned = { "spec-size": [], "spec-summary": [], "spec-packets": [] };
  for (const dir of ["active", "draft"]) {
    const d = path.join(ROOT, "specs", dir);
    let names = []; try { names = fs.readdirSync(d); } catch { continue; }
    for (const f of names.sort()) {
      const m = /^(\d{4})-/.exec(f);
      if (!m || !f.endsWith(".md") || parseInt(m[1], 10) < NEW_FROM) continue;
      let text; try { text = fs.readFileSync(path.join(d, f), "utf8"); } catch { continue; }
      for (const [rule, msg] of checkSpec(text, q("specs/" + dir + "/" + f))) (dir === "active" ? found : warned)[rule].push(msg);
    }
  }
  for (const rel of ["templates/spec-hizli.md", "templates/spec-tam.md"]) {
    let t = null; try { t = fs.readFileSync(path.join(ROOT, rel), "utf8"); } catch { /* missing template: other rules report it */ }
    if (t === null) continue;
    const vis = visible(t);
    if (!vis.some((l) => l !== null && /^## Summary\s*$/.test(l))) found["spec-template"].push(`${rel}: no '## Summary' section`);
    if (!packetsOk(vis, false)) found["spec-template"].push(`${rel}: no '## Work packets' table with header Task | Read | Files`);
  }
  for (const rule of Object.keys(found)) {
    for (const m of warned[rule] || []) warn(rule + " " + m);
    if (found[rule].length) fail(rule + " " + found[rule].join("; "));
    else ok(rule + (rule === "spec-template" ? ": both spec templates carry Summary and Work packets" : ": specs numbered " + NEW_FROM + " and up are clean"));
  }
}

// secret-names (spec 0010 REQ-5, D2-15): no keystore, profile or key file name in the tree, only android/app/debug.keystore.
{
  const r = require("child_process").spawnSync(process.execPath, [path.join(__dirname, "secret-names.js"), ROOT], { encoding: "utf8" });
  if (r.status === 0) ok("secret-names: no secret file name in the tree");
  else if (r.status === 1) fail("secret-names " + r.stdout.trim().split("\n").join(", "));
  else fail("secret-names scan could not run: " + String(r.stderr || "").trim().split("\n")[0]);
}

// texts-0010 (AC-7): the README parts of spec 0010 (gaps G-23..G-27, the two headings, the repair shape, the CEO-terminal note).
{
  const bad = [];
  let readme = "";
  try { readme = fs.readFileSync(path.join(ROOT, "harness", "README.md"), "utf8"); } catch { bad.push("harness/README.md: not readable"); }
  const lines = readme.split("\n").map((l) => l.replace(/\r$/, ""));
  for (const g of ["G-23", "G-24", "G-25", "G-26", "G-27"]) if (!lines.some((l) => l.startsWith("| " + g + " |"))) bad.push("README: gap row " + g + " missing");
  for (const h of ["## Hook kaynağı güvenle nasıl değiştirilir", "## CEO'ya ait komutlar"]) if (!lines.includes(h)) bad.push("README: heading '" + h + "' missing");
  if (readme.includes("specs/active/0004-")) bad.push("README: still names specs/active/0004-");
  const g9 = lines.find((l) => l.startsWith("| G-9 |"));
  if (!g9 || !g9.includes("D2")) bad.push("README: the G-9 entry lacks the mode-rule sentence (D2)");
  const i = lines.indexOf("## Hook'lar kilitlenirse (kurtarma yolu R)");
  let sec = "";
  if (i >= 0) { const j = lines.findIndex((l, k) => k > i && l.startsWith("## ")); sec = lines.slice(i + 1, j < 0 ? undefined : j).join("\n"); }
  if (!sec.includes("git restore --source=HEAD -- harness/")) bad.push("README: the section Hook'lar kilitlenirse lacks the repair shape");
  if (!readme.includes("git rm --cached")) bad.push("README: the CEO-terminal note (git rm --cached) is missing");
  if (bad.length) fail("texts-0010 " + bad.join("; "));
  else ok("texts-0010: README carries G-23..G-27, the two headings, the repair shape and the CEO-terminal note");
}

// ---- spec 0016 rules (AC-27, AC-37): agency-config, desk-policy, lane-block. Messages carry codes and paths, never file text.
{
  let CFG = null;
  try { CFG = require(path.join(__dirname, "agency-config.js")); } catch (e) { fail("agency-config harness/bin/agency-config.js cannot be loaded: " + String(e.message).split("\n")[0]); }
  const projFile = path.join(ROOT, ".agency", "project.yml");
  const rel = (f) => path.relative(ROOT, f).split(path.sep).join("/");
  const reason = (e) => `${e && typeof e.code === "string" && /^[a-z_]{1,40}$/.test(e.code) ? e.code : "invalid"}:${e && Number.isInteger(e.line) ? e.line : 1}`;

  if (CFG) {
    const files = [];
    if (fs.existsSync(projFile)) files.push(projFile);
    const pd = path.join(ROOT, "profiles");
    if (fs.existsSync(pd)) for (const f of fs.readdirSync(pd).filter((x) => x.endsWith(".yml")).sort()) files.push(path.join(pd, f));
    const bad = [];
    for (const f of files) { try { CFG.validateFile(f, ROOT); } catch (e) { bad.push(`${q(rel(f))} (${reason(e)})`); } }
    if (bad.length) fail("agency-config invalid: " + bad.join("; "));
    else ok(`agency-config: ${files.length} file(s) valid`);
  }

  // desk-policy: keys are existing agents; no CEO, project-creation or spec-revision op; gate ops only for gate units
  {
    const bad = [];
    let pol = null;
    try { pol = JSON.parse(fs.readFileSync(path.join(ROOT, "harness", "desk-policy.json"), "utf8")); } catch { bad.push("harness/desk-policy.json: not readable JSON"); }
    if (pol) {
      const agents = new Set(fs.existsSync(agentsDir) ? fs.readdirSync(agentsDir).filter((x) => x.endsWith(".md")).map((x) => x.replace(/\.md$/, "")) : []);
      const FORBIDDEN = ["create_project", "revise_spec", "create_spec_from_decision", "ceo-answer", "ceo-clarify", "ceo-accept", "ceo-approve", "ceo-reject", "ceo-done", "ceo-apply"];
      const GATE_OPS = ["record_gate_result", "close_finding"];
      const chk = (name, ops, isUnit) => {
        if (!Array.isArray(ops)) { bad.push(`${q(name)}: not a list`); return; }
        if (isUnit && !agents.has(name)) bad.push(`${q(name)}: not an existing agent`);
        for (const o of ops) {
          if (typeof o !== "string") { bad.push(`${q(name)}: non-string op`); continue; }
          if (/^ceo-/.test(o) || FORBIDDEN.includes(o)) bad.push(`${q(name)}: forbidden op ${q(o)}`);
          else if (GATE_OPS.includes(o) && !GATE_UNITS.includes(name)) bad.push(`${q(name)}: gate op ${q(o)} for a non-gate unit`);
        }
      };
      if (!pol.units || typeof pol.units !== "object" || Array.isArray(pol.units)) bad.push("units: not a map");
      else for (const [k, v] of Object.entries(pol.units)) chk(k, v, true);
      chk("default", pol.default, false);
    }
    if (bad.length) fail("desk-policy " + bad.join("; "));
    else ok("desk-policy: keys are existing agents, no forbidden op");
  }

  // lane-block (Q-7): an active spec whose Tier: lane the effective config blocks cannot be signed
  {
    const bad = [];
    let eff = null;
    if (CFG && fs.existsSync(projFile)) { try { eff = CFG.effectiveOf(projFile, "project", ROOT); } catch { eff = null; } } // invalid config: agency-config reports it
    const dir = path.join(ROOT, "specs", "active");
    if (eff && eff.lanes && fs.existsSync(dir)) {
      const units = new Set(Array.isArray(eff.units) ? eff.units : []);
      for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".md")).sort()) {
        let text = ""; try { text = fs.readFileSync(path.join(dir, f), "utf8"); } catch { continue; }
        const tl = text.split("\n").find((l) => /^[-*]?\s*Tier:/.test(l));
        const m = tl && tl.match(/\bLane\s+([0-3])\b/i);
        if (!m) continue;
        const lane = Number(m[1]);
        if (Number.isInteger(eff.lanes.max) && lane > eff.lanes.max) bad.push(`${q("specs/active/" + f)}: lane ${lane} above lanes.max ${eff.lanes.max}`);
        else if (lane === 2) for (const u of ["appsec", "architecture-board"]) if (new RegExp("\\b" + u + "\\b").test(tl) && !units.has(u)) bad.push(`${q("specs/active/" + f)}: lane 2 names ${u}, which is disabled`);
      }
    }
    if (bad.length) fail("lane-block " + bad.join("; "));
    else ok(eff ? "lane-block: no active spec sits in a blocked lane" : "lane-block: no project config, no lane blocked");
  }
}

// index-budget (spec 0037 REQ-12, section 7.4): a description above 200 characters fails; the files every session loads
// (CLAUDE.md and .claude/rules/*.md) warn above the recorded budget. The budget is the size at spec 0037 plus 2,048 bytes, plus 521 at spec 0055.
{
  const MAX_DESCRIPTION = 200;
  const SESSION_BUDGET = 34060;
  const bad = [];
  const long = (label, file) => {
    let p = null; try { p = frontmatter(file); } catch { p = null; }
    const n = p && p.fm.description ? Array.from(String(p.fm.description)).length : 0;
    if (n > MAX_DESCRIPTION) bad.push(`${q(label)}: description is ${n} characters, the limit is ${MAX_DESCRIPTION}`);
  };
  if (fs.existsSync(agentsDir)) for (const f of fs.readdirSync(agentsDir).filter((x) => x.endsWith(".md")).sort()) long("agents/" + f, path.join(agentsDir, f));
  if (fs.existsSync(skillsDir)) for (const d of fs.readdirSync(skillsDir).sort()) { const f = path.join(skillsDir, d, "SKILL.md"); if (fs.existsSync(f)) long("skills/" + d, f); }
  let size = 0;
  const rulesDir = path.join(ROOT, ".claude", "rules");
  const loaded = [path.join(ROOT, "CLAUDE.md")];
  if (fs.existsSync(rulesDir)) for (const f of fs.readdirSync(rulesDir).filter((x) => x.endsWith(".md")).sort()) loaded.push(path.join(rulesDir, f));
  for (const f of loaded) { try { size += fs.statSync(f).size; } catch { /* a missing file adds nothing */ } }
  if (bad.length) fail("index-budget " + bad.join("; "));
  else if (size > SESSION_BUDGET) warn(`index-budget the files loaded in every session are ${size} bytes, above the recorded budget of ${SESSION_BUDGET}`);
  else ok("index-budget: descriptions at most 200 characters, session files within budget");
}

// skill-ceiling (spec 0057 §7.1): no SKILL.md grows past its recorded byte size; only an enforcement file raises it
{
  const sizes = new Map();
  for (const d of fs.existsSync(skillsDir) ? fs.readdirSync(skillsDir).sort() : []) {
    const f = path.join(skillsDir, d, "SKILL.md");
    if (fs.existsSync(f)) sizes.set(d, fs.statSync(f).size);
  }
  const bad = [], slack = [];
  let ceilings = null;
  if (sizes.size || fs.existsSync(path.join(ROOT, "harness", "skill-ceilings.js"))) {
    try {
      const m = require(path.join(ROOT, "harness", "skill-ceilings.js"));
      if (m && Object.getPrototypeOf(m) === Object.prototype) ceilings = m; else bad.push("harness/skill-ceilings.js does not export a plain object");
    } catch (e) { bad.push("harness/skill-ceilings.js cannot be loaded: " + String(e.message).split("\n")[0]); }
  }
  if (ceilings) {
    for (const [name, size] of sizes) {
      if (!Object.prototype.hasOwnProperty.call(ceilings, name)) { bad.push(`${q(name)}: no ceiling`); continue; }
      const n = ceilings[name];
      if (!Number.isInteger(n) || n <= 0) bad.push(`${q(name)}: the ceiling is not a positive integer`);
      else if (size > n) bad.push(`${q(name)} is ${size} bytes, ceiling ${n}`);
      else if (n - size > 256) slack.push(`${q(name)} is ${size} bytes, ceiling ${n}: lower it in the next spec that opens the file`);
    }
    for (const name of Object.keys(ceilings)) if (!sizes.has(name)) bad.push(`${q(name)}: a ceiling without a SKILL.md`);
  }
  if (bad.length) fail("skill-ceiling " + bad.join("; "));
  else if (slack.length) for (const s of slack) warn("skill-ceiling " + s);
  else ok(`skill-ceiling: ${sizes.size} skill(s) within their ceiling`);
}

// agent-model (spec 0057 §7.2): a known model name, and no review unit on haiku
{
  const bad = [];
  for (const f of fs.existsSync(agentsDir) ? fs.readdirSync(agentsDir).filter((x) => x.endsWith(".md")).sort() : []) {
    const p = frontmatter(path.join(agentsDir, f));
    if (!p) continue;
    if (!["haiku", "sonnet", "opus"].includes(p.fm.model)) bad.push(`${q("agents/" + f)}: model is not haiku, sonnet or opus`);
    else if (p.fm.model === "haiku" && GATE_UNITS.includes(f.replace(/\.md$/, ""))) bad.push(`${q("agents/" + f)}: a gate unit cannot run on haiku`);
  }
  if (bad.length) fail("agent-model " + bad.join("; "));
  else ok("agent-model: every model is known, no gate unit on haiku");
}

// path-refs (spec 0057 §7.3): a backticked repository path in an agent, SKILL.md or rule file exists. Existence only.
{
  const PLANNED = "harness/bin/settings-patch.js"; // R-3: named by routing.md before it exists; drop when it lands
  const list = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir).sort() : []);
  const skills = list(skillsDir);
  const scanned = [];
  for (const dir of [agentsDir, path.join(ROOT, ".claude", "rules")]) for (const f of list(dir).filter((x) => x.endsWith(".md"))) scanned.push({ file: path.join(dir, f), own: skills });
  for (const d of skills) { const f = path.join(skillsDir, d, "SKILL.md"); if (fs.existsSync(f)) scanned.push({ file: f, own: [d] }); }
  const bad = [];
  for (const { file, own } of scanned) {
    for (const line of fs.readFileSync(file, "utf8").split("\n")) {
      if (line.startsWith("```")) continue;
      for (const [, span] of line.matchAll(/`([^`]*)`/g)) {
        if (/\s|<|\*|NNNN/.test(span) || span === PLANNED) continue;
        let found;
        if (/^refs\/.*\.md$/.test(span)) found = own.some((s) => fs.existsSync(path.join(skillsDir, s, span)));
        else if (/^(\.claude\/.*\.md|templates\/.*|harness\/.*\.(js|sh))$/.test(span)) found = fs.existsSync(path.join(ROOT, span));
        else continue;
        if (!found) bad.push(`${q(path.relative(ROOT, file).split(path.sep).join("/"))}: ${q(span)} does not exist`);
      }
    }
  }
  if (bad.length) fail("path-refs " + bad.join("; "));
  else ok(`path-refs: backticked repository paths exist (${scanned.length} file(s))`);
}

// roster-readme (spec 0051 section 7.6): every unit in .claude/agents has a README.md row whose first cell is its name
{
  let lines = []; try { lines = fs.readFileSync(path.join(ROOT, "README.md"), "utf8").split("\n"); } catch { /* a missing file has no rows */ }
  const units = fs.existsSync(agentsDir) ? fs.readdirSync(agentsDir).filter((x) => x.endsWith(".md")).sort().map((x) => x.replace(/\.md$/, "")) : [];
  const missing = units.filter((u) => !lines.some((l) => l.startsWith("| `" + u + "` |")));
  if (missing.length) fail("roster-readme README.md has no row for: " + missing.join(", "));
  else ok("roster-readme: every unit has a row in README.md");
}

console.log(`\nLINT ${failures ? "FAILED" : "GREEN"}: ${checks} ok, ${failures} failed`);
process.exit(failures ? 1 : 0);
