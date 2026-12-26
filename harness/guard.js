#!/usr/bin/env node
// guard.js: PreToolUse hook for Bash on the HOST (outside the container). Turns envelope actions into CEO decisions.
//   decision "ask"  -> the CEO is asked; in headless (-p) runs nobody can answer, so the call is refused.
//   exit 2          -> hard block (e.g. --no-verify).
//   no output       -> no opinion; normal permission rules apply.
// Envelope (constitution rule 4): push/merge to main, releases, repo changes, deletions, history rewriting.
// Fail closed: unreadable input or an internal error blocks (exit 2).
"use strict";
process.on("uncaughtException", (e) => { process.stderr.write("BLOCKED by company guard: internal error (fail closed): " + e.message + "\n"); process.exit(2); });
const { execFileSync } = require("child_process");
// The shared write policy (spec 0004 §7.1) decides Bash writer targets. A load failure does not block Bash: the guard asks for
// each call instead, so the CEO can allow one repair command (REQ-29); every rule that needs no policy keeps working.
let policy = null; let policyError = null;
try { policy = require("./policy.js"); } catch (e) { policyError = e instanceof Error ? e : new Error(String(e)); }

const PROTECTED = (process.env.COMPANY_PROTECTED_BRANCHES || "main,master").split(",").map((s) => s.trim()).filter(Boolean);
const isProtected = (b) => PROTECTED.includes(b.replace(/^refs\/heads\//, "").replace(/^.*:/, ""));
// Destinations only the push rules protect (spec 0032 §7.4 Push 5): a push to `test` asks, a PR merge into `test` does not.
const PUSH_PROTECTED = [...new Set([...PROTECTED, "test"])];
// Destination of a push refspec (REQ-36): drop one leading "+", take the part after the last ":", drop a leading refs/heads/ or heads/.
const refDst = (r) => r.replace(/^\+/, "").replace(/^.*:/, "").replace(/^(refs\/)?heads\//, "");

// Lookups always run `git` and `gh` from PATH, never the word written in the command (REQ-37).
// One 10 s deadline of their own for all `gh` lookups of a guard call (spec 0034 REQ-5); the `git` deadline in qgit is separate.
// ghLate: a lookup was killed or not started because of it.
let ghDeadline = 0; let ghLate = false;
function ghLook(a, cwd) {
  if (!ghDeadline) ghDeadline = Date.now() + 10000;
  const left = ghDeadline - Date.now();
  if (left <= 0) { ghLate = true; return null; }
  try { return execFileSync("gh", a, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: Math.min(5000, left), killSignal: "SIGKILL" }).trim(); }
  catch (e) { if (e.killed || e.signal || e.code === "ETIMEDOUT") ghLate = true; return null; }
}
function prBase(arg, cwd, repo) {
  if (process.env.COMPANY_PR_BASE) return process.env.COMPANY_PR_BASE;
  const a = ["pr", "view"]; if (arg) a.push(arg); if (repo) a.push("--repo=" + repo); a.push("--json", "baseRefName", "-q", ".baseRefName");
  return ghLook(a, cwd) || null;
}

// CI state of a PR as a list of words (conclusion of a completed check, else its status; CHECK_MISSING, UNKNOWN); null when
// the lookup failed. COMPANY_PR_CI="SUCCESS,FAILURE" overrides for tests.
function prChecks(arg, cwd, repo) {
  if (process.env.COMPANY_PR_CI !== undefined) return process.env.COMPANY_PR_CI.split(",").map((s) => s.trim()).filter(Boolean);
  const a = ["pr", "view"]; if (arg) a.push(arg); if (repo) a.push("--repo=" + repo);
  a.push("--json", "statusCheckRollup");
  const r = ghLook(a, cwd);
  return r === null ? null : rollupWords(r);
}
function rollupWords(r) {
  let j;
  try { j = JSON.parse(r); } catch { return r ? r.split(",").filter(Boolean) : ["UNKNOWN"]; }   // older stubs print `SUCCESS`
  if (j && j.statusCheckRollup === null) return [];
  if (!j || !Array.isArray(j.statusCheckRollup)) return ["UNKNOWN"];
  const word = (v) => (typeof v === "string" && v ? v : "UNKNOWN");
  const out = []; const runs = new Map();   // run id of the workflow `check` -> job name -> count
  for (const c of j.statusCheckRollup) {
    if (!c || typeof c !== "object") { out.push("UNKNOWN"); continue; }
    // a commit status never stands in for a CI run: SUCCESS gives no word
    if (c.__typename === "StatusContext") { if (c.state !== "SUCCESS") out.push(word(c.state)); continue; }
    out.push(word(c.status === "COMPLETED" ? c.conclusion : c.status));
    if (c.workflowName !== "check") continue;
    const m = /\/runs\/([0-9]+)\//.exec(c.detailsUrl); const id = m ? m[1] : "";
    const names = runs.get(id) || new Map(); runs.set(id, names);
    names.set(String(c.name), (names.get(String(c.name)) || 0) + 1);
  }
  // no `part (` name may occur more often than `check` in its run: each run needs its own `check`
  const short = (n) => [...n].some(([name, v]) => name.startsWith("part (") && v > (n.get("check") || 0));
  if ([...runs.values()].some(short)) out.push("CHECK_MISSING");
  return out;
}
const fs = require("fs"); const path = require("path");
const GOOD_CHECK = new Set(["SUCCESS", "SKIPPED", "NEUTRAL"]);

// Remove heredoc bodies and quoted strings so words inside commit messages do not trigger rules.
function strip(cmd) {
  let s = cmd.replace(/<<-?\s*['"]?(\w+)['"]?[\s\S]*?\n\s*\1(?=\s|$)/g, " ");
  s = s.replace(/'[^']*'/g, "''").replace(/"(?:[^"\\]|\\.)*"/g, '""');
  return s;
}
function segments(s) { return s.split(/&&|\|\||;|\||\n/).map((x) => x.trim()).filter(Boolean); }
function tokens(seg) { return seg.split(/\s+/).filter(Boolean).filter((t) => !/^\w+=/.test(t)); }

// The files that enforce the envelope. A session that can rewrite them can lift its own limits (B11): changes need the CEO.
const ENFORCEMENT = /(^|\/)(harness\/(guard|gate|stop|approval|loop)\.js|harness\/keys\/|harness\/container-settings\.json|\.claude\/settings(\.local)?\.json|approvals\/|\.github\/workflows\/|CLAUDE\.md$)/;
const FILE_TOOLS = new Set(["Write", "Edit", "MultiEdit", "NotebookEdit"]);
const WRAPPERS = new Set(["sudo", "env", "time", "nohup", "command", "exec", "nice", "npx", "bunx"]);
const baseCmd = (t) => { const c = t.find((x) => !WRAPPERS.has(x) && !x.startsWith("-")); return c ? path.basename(c) : ""; };
const FILE_WRITERS = new Set(["cp", "mv", "rm", "ln", "chmod", "chown", "tee", "truncate", "dd", "install"]);
// Deploy, publish, store and remote-access tools (B13). Each call is an envelope action: the CEO approves one by one.
const REMOTE_BIN = new Set(["ssh", "scp", "sftp", "rsync", "sendmail", "mail", "mutt", "fastlane", "altool", "notarytool", "iTMSTransporter", "transporter",
  "aws", "az", "gcloud", "vercel", "netlify", "firebase", "flyctl", "fly", "heroku", "wrangler", "cloudflared", "kubectl", "helm", "terraform", "pulumi", "eas", "appcenter"]);
const PUBLISH = [["npm", "publish"], ["pnpm", "publish"], ["yarn", "publish"], ["dotnet", "nuget", "push"], ["nuget", "push"], ["twine", "upload"], ["cargo", "publish"],
  ["docker", "push"], ["docker", "login"], ["xcrun", "altool"], ["xcrun", "notarytool"]];
const LOCAL_HOST = /^(https?:\/\/)?(localhost|127\.0\.0\.1|\[::1\])([:\/]|$)/i;
// Spec 0016 T-10 (AC-29, AC-30). The port's operations that only read; every other `tt.js` operation is a write (fail closed:
// an unknown name is a write). Names are the read-only tools of harness/desk/tabtab-tools.snapshot.json plus the local read commands.
const DESK_READ_OPS = new Set(["ops", "doctor", "digest", "export", "ack_answers", "get_agent_guide", "get_answers_since", "get_approval", "get_approval_policy",
  "get_context", "get_decision", "get_goal", "get_issue", "get_my_audit", "get_project", "get_question", "get_spec", "list_available_work", "list_commits",
  "list_cycles_modules", "list_decisions", "list_deliveries", "list_diagrams", "list_documents", "list_expectations", "list_glossary", "list_issues",
  "list_notifications", "list_penpot_links", "list_phases", "list_projects", "list_reports", "list_requirements", "list_risks", "list_work_packages",
  "read_diagram", "read_document", "read_report", "search_records"]);
const DESK_GATE_OPS = ["record_gate_result", "close_finding"];                                   // the gate units' hook writes these, never ops-steward
const AGENCY_STEWARD_SUBS = ["validate", "effective", "summary", "init", "answers", "detect", "optout"];
// appsec S-01b-1: node resolves `x` to `x.js`, so the stem names the file too (a path word, with or without `.js`)
const DESK_HOOK_FILES = /(^|[^\w.-])(desk-hook|desk-floor|session-start)(\.js)?(?![\w-]|\.\w)/i;
const DESK_STATE_DIRS = /\.config\/(tabtab|agency)|\.cache\/agency/i;
// final guard round, item 1 (appsec S-02c-1): APFS is case-insensitive, so `NODE` and `TT.js` name the same files
const INTERP = /^(node(js)?|bun|deno|python[\d.]*|perl|ruby|php|tsx|ts-node)$/i;
// node's own resolution: `tt` and `tt.js` are the same module (any case)
const isMod = (x, name) => { const b = path.basename(x).toLowerCase(); return b === name + ".js" || b === name; };
const GUARDED_STEMS = ["tt", "agency-config", "desk-hook", "desk-floor", "session-start"];
// item 2 (S-02c-3): a guarded stem anywhere in the text of a command whose interpreter reads its program from stdin or a heredoc
const GUARDED_STEM_ANY = /(^|[^\w-])(tt|agency-config|desk-hook|desk-floor|session-start)(\.js)?(?![\w-])/i;
// spec 0042 7.3: agency.js and its wrapper `agency`: the name as script word, not as a path part (harness/agency/, .agency/, agency-config)
const AGENCY_WRAPPERS = new Set(["script", "expect", "unbuffer", "env", "nohup", "timeout", "xargs", "exec", "sh", "bash", "zsh",
  "nice", "command", "time", "caffeinate", "stdbuf", "screen", "tmux", "setsid", "sudo", "ionice", "chroot", "doas", "builtin", "eval", "watch", "parallel", "coproc", "ssh"]);
const AGENCY_PATH_ANY = /agency\.js(?![\w-])|bin\/agency(?![\w\/.-])/i;
const AGENCY_TOKEN_ANY = /(^|[^\w.\/-])agency(\.js)?(?![\w\/.-])|bin\/agency(\.js)?(?![\w-])/i;
// item 4: interpreter flags whose next word is inline code (no script word follows) or a module/preload name
const CODE_FLAG = /^(-[a-zA-Z]*[epc]|--eval|--print|--command)$/;
const MOD_FLAG = /^(-r|--require|--import|--loader|--experimental-loader|-m)$/;
// item 4: the script word of an interpreter command (first non-flag word after it) plus preload values; inline code
// (-e/-c) and later arguments are left alone. stdin: no script word and no inline code (`node`, `node -`, `node < f`, heredoc).
function interpWords(words, ii) {
  const mods = []; let script = null; let code = false;
  for (let i = ii + 1; i < words.length; i++) {
    const w = words[i];
    if (CODE_FLAG.test(w)) { code = true; break; }
    if (MOD_FLAG.test(w)) { if (words[i + 1] !== undefined) mods.push(words[++i]); continue; }
    const eq = /^(--require|--import|--loader|--experimental-loader)=(.*)$/.exec(w);
    if (eq) { mods.push(eq[2]); continue; }
    if (/^\d*[<>]/.test(w)) { if (/^\d*(<|>|<<|>>|<<<|<&|>&)$/.test(w)) i++; continue; }   // a redirect is not the script
    if (w.startsWith("-")) continue;
    script = w; break;
  }
  return { mods, script, stdin: !code && script === null };
}
// appsec S-01b-2/3: a shell word the shell rewrites ($x, ${x}, $'..', $(..), `..`, * ? [..], {a,b}) as a regular expression
// of the texts it could become. home: `~`, $HOME, ${HOME} stand for "" (the caller's candidates start at the home folder).
function shellRe(word, home) {
  let re = ""; let lastVar = -1; let atStart = true;
  for (let i = 0; i < word.length;) {
    const c = word[i]; const rest = word.slice(i);
    let m;
    if (i === 0 && c === "~" && (word.length === 1 || word[1] === "/")) { re += home ? "" : ".*"; i += 1; atStart = false; continue; }
    if (home && (m = /^(\$HOME|\$\{HOME\})(?![\w])/.exec(rest))) { re += ""; i += m[0].length; atStart = false; continue; }
    if (c === "$" || c === "`") {
      m = /^(\$'(?:[^'\\]|\\.)*'?|\$\{[^}]*\}?|\$\([^)]*\)?|\$\w+|\$.?|`[^`]*`?)/.exec(rest);
      re += ".*"; lastVar = re.length; i += m[0].length; atStart = false; continue;
    }
    if (c === "*") { re += (atStart ? "(?!\\.)" : "") + "[^/]*"; i++; atStart = false; continue; }
    if (c === "?") { re += (atStart ? "(?!\\.)" : "") + "[^/]"; i++; atStart = false; continue; }
    if (c === "[" && (m = /^\[!?\]?[^\]]*\]/.exec(rest))) { re += "[^/]"; i += m[0].length; atStart = false; continue; }
    if (c === "{" && (m = /^\{[^{}]*(,|\.\.)[^{}]*\}/.exec(rest))) { re += ".*"; lastVar = re.length; i += m[0].length; atStart = false; continue; }
    re += c.replace(/[.*+?^${}()|[\]\\\/]/g, "\\$&"); atStart = c === "/"; i++;
  }
  return { re, lastVar };
}
const DYN = /[$`*?[]|\{[^{}]*(,|\.\.)[^{}]*\}/;
const GLOB = /[*?[]|\{[^{}]*(,|\.\.)[^{}]*\}/;
// the basenames a module word could name: every harness file outside test/ (with and without `.js`) and the guarded stems
let HARNESS_NAMES = null;
function harnessNames() {
  if (HARNESS_NAMES) return HARNESS_NAMES;
  const out = new Set(["tt", "agency-config", "desk-hook", "desk-floor", "session-start", "approval", "guard", "gate", "policy", "desk-parity", "common", "local", "tabtab"]);
  const walk = (d, depth) => {
    let ents = []; try { ents = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of ents) {
      if (e.isDirectory()) { if (depth < 4 && e.name !== "test" && e.name !== "node_modules") walk(path.join(d, e.name), depth + 1); continue; }
      out.add(e.name); out.add(e.name.replace(/\.js$/, ""));
    }
  };
  walk(__dirname, 0);
  for (const n of [...out]) out.add(n + ".js");
  return (HARNESS_NAMES = [...out]);
}
// S-01b-2: a dynamic word in an interpreter command whose last path part could match a harness file or guarded stem
function dynModule(word) {
  if (!DYN.test(word)) return false;
  const lastPart = word.replace(/\/+$/, "").split("/").pop() || word;
  const { re, lastVar } = shellRe(lastPart, false);
  // after a variable the expansion may carry a slash: only the text after the last expansion is known
  const tail = lastVar >= 0 ? ".*" + re.slice(lastVar) : re;
  let rx; try { rx = new RegExp("^" + tail + "$", "i"); } catch { return true; }          // fail closed; APFS: any case
  return harnessNames().some((n) => rx.test(n));
}
// S-01b-3: a glob word that could expand to a desk state folder, one of its parents, or a file inside it
const STATE_CANDIDATES = ["/.config", "/.cache", "/.config/tabtab", "/.config/agency", "/.cache/agency"];
function globState(word) {
  if (!GLOB.test(word)) return false;
  let w = word;
  if (!/^(~(\/|$)|\$HOME(?!\w)|\$\{HOME\})/.test(w)) {
    // not rooted at home: leading parts that cannot be a dot folder or carry an expansion may be the home path itself
    const parts = w.split("/").filter((p, i) => p !== "" || i > 0);
    while (parts.length && !/^\.(?!\.?$)/.test(parts[0]) && !/[$`]/.test(parts[0])) parts.shift();
    if (!parts.length) return false;
    w = "~/" + parts.join("/");
  }
  // every leading part of the word: if one could be a state folder or its parent, the glob reaches into it
  const parts = w.split("/");
  for (let k = 1; k <= parts.length; k++) {
    const { re } = shellRe(parts.slice(0, k).join("/"), true);
    let rx; try { rx = new RegExp("^" + re + "$", "i"); } catch { return true; }             // fail closed; APFS: any case
    if (STATE_CANDIDATES.some((c) => rx.test(c))) return true;
  }
  return false;
}
// A push refspec that names the desk branch (any form): `agency/desk`, `refs/heads/agency/desk`, `+x:agency/desk`, `:agency/desk`, a glob.
// `dyn`: the word holds run-time text, whose `*` says nothing about the refspec (such a refspec asks on its own).
const deskRefspec = (r, dyn) => r.replace(/^\+/, "").split(":").some((p) => /^((refs\/)?heads\/)?agency\/desk$/.test(p) || (!dyn && p.includes("*")));

const ask = (why) => {
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "ask", permissionDecisionReason: "CEO onayı gerekir: " + why } }));
  process.exit(0);
};
const deny = (why) => { process.stderr.write("BLOCKED by company guard: " + why + "\n"); process.exit(2); };

// ---- spec 0004 T-6: the Bash branch (§7.4, §7.5, §7.7, §7.8) ---------------------------------
// Text taken from the event or from a spec appears in a reason as a JSON string literal, cut to 200 characters (§7.8).
const quote = (s) => { const q = JSON.stringify(String(s)); return q.length > 200 ? q.slice(0, 199) + "…" : q; };
// Modes proven to show a hook dialog (§7.7). Without the policy module only the two modes the signed spec names remain.
const ASK_MODES = policy && Array.isArray(policy.ASK_MODES) ? policy.ASK_MODES : ["default", "plan"];
const HEREDOC = /<<-?\s*['"]?(\w+)['"]?[\s\S]*?\n\s*\1(?=\s|$)/g;                           // the expression of strip()
// Writer view: the body is data, the rest of the heredoc's own line (its redirect, a pipe) stays command text.
const HEREDOC_LINE = /<<-?\s*['"]?(\w+)['"]?([^\n]*)\n(?:[\s\S]*?\n)?[ \t]*\1(?=\s|$)/g;
const MARK = /\x01(\d+)\x02/g;

// strip() with a memory: every quoted string becomes one opaque word (\x01<n>\x02) that maps back to its content (Ruling R-7).
function stripMap(cmd, heredoc, keepLine) {
  const q = [];
  const back = (s) => s.replace(MARK, (_, n) => q[+n].raw);
  let s = cmd.replace(heredoc, keepLine ? (_, w, rest) => " " + rest + " " : " ");
  s = s.replace(/'[^']*'/g, (m) => { q.push({ k: "s", raw: m, text: m.slice(1, -1) }); return "\x01" + (q.length - 1) + "\x02"; });
  s = s.replace(/"(?:[^"\\]|\\.)*"/g, (m) => { const raw = back(m); q.push({ k: "d", raw, text: raw.slice(1, -1) }); return "\x01" + (q.length - 1) + "\x02"; });
  return { s, q, back, clean: (x) => x.replace(MARK, (_, n) => (q[+n].k === "s" ? "''" : '""')) };
}
// One word of a mapped view: its unquoted text, and whether that text is a literal path (§7.4 Resolution).
function unq(word, q) {
  const whole = /^\x01(\d+)\x02$/.exec(word);
  if (whole) { const e = q[+whole[1]]; return { text: e.text, literal: e.k === "s" || !/[$`\\]/.test(e.text), quoted: true }; }
  if (word.includes("\x01")) return { text: word.replace(MARK, (_, n) => q[+n].text), literal: false, quoted: true };
  return { text: word, literal: !/[$`*?\[{(\\]/.test(word), quoted: false };
}

const REDIRECT = /(?:&|(?<![^\s])\d+)?>>?[ \t]*(&?[^\s<>]*)/g;
const DEVICE = /^\/dev\/(null|stdout|stderr|tty|fd\/.*)$/;
const SHELLS = new Set(["sh", "bash", "zsh"]);
const INSTALLERS = new Set(["install-global.sh", "install-project.sh"]);
const W_LAST = new Set(["cp", "install", "ln"]);
const W_EVERY = new Set(["mv", "rm", "touch", "unlink", "tee", "truncate"]);
const W_AFTER_FIRST = new Set(["chmod", "chown"]);
const W_VALUE_OPTS = { truncate: ["-s", "-r"], touch: ["-t", "-d", "-r"], install: ["-m", "-o", "-g"], mv: ["-S"], cp: ["-S"], ln: ["-S"] };

// Segments of the writer view: command word, operands and redirect words, each with its unquoted text.
function parseSegments(full) {
  const m = stripMap(full, HEREDOC_LINE, true);
  return segments(m.s).map((seg) => {
    const redirects = [];
    const body = seg.replace(REDIRECT, (_, wd) => { if (wd && !wd.startsWith("&")) redirects.push(unq(wd, m.q)); return " "; });
    const words = body.split(/\s+/).filter(Boolean);
    const ws = words.map((x) => unq(x, m.q));
    const ci = words.findIndex((x, j) => !/^\w+=/.test(x) && !WRAPPERS.has(ws[j].text) && !ws[j].text.startsWith("-"));   // as baseCmd reads it
    const cmd = ci < 0 ? "" : path.basename(ws[ci].text);
    const ops = ci < 0 ? [] : ws.slice(ci + 1);
    // `sh <script> ...`: the script is the command of the segment for the installer and signing rules
    let script = cmd; let args = ops;
    if (SHELLS.has(cmd)) {
      const si = ops.findIndex((o) => !o.text.startsWith("-"));
      if (si >= 0) { script = path.basename(ops[si].text); args = ops.slice(si + 1); }
    }
    return { raw: m.back(seg), cmd, ops, script, args, redirects };
  });
}

// Write targets and all operands of a recognised writer (§7.4); null when the command is not one.
function writerOperands(cmd, ops) {
  const isSed = cmd === "sed", isPerl = cmd === "perl", isDd = cmd === "dd";
  if (!(isSed || isPerl || isDd || W_LAST.has(cmd) || W_EVERY.has(cmd) || W_AFTER_FIRST.has(cmd))) return null;
  if (isDd) {
    const strip = (o) => Object.assign({}, o, { text: o.text.replace(/^\w+=/, "") });
    return { targets: ops.filter((o) => o.text.startsWith("of=")).map(strip), operands: ops.map(strip) };
  }
  const operands = []; const targets = [];
  let end = false; let inPlace = false; let scriptGiven = false;
  for (let j = 0; j < ops.length; j++) {
    const x = ops[j].text;
    if (!end && x === "--") { end = true; continue; }
    if (!end && x.length > 1 && x.startsWith("-")) {
      if (isSed) {
        if (/^(-[a-zA-Z]*i|--in-place)/.test(x)) {
          inPlace = true;
          // an empty word right after -i / --in-place is the BSD backup suffix, not an operand (Ruling R-19)
          if ((x === "--in-place" || /^-[a-zA-Z]*i$/.test(x)) && ops[j + 1] && ops[j + 1].text === "") { j++; continue; }
        }
        if (/^-[a-zA-Z]*[ef]$/.test(x) || x === "--expression" || x === "--file") { scriptGiven = true; j++; }
        else if (/^--(expression|file)=/.test(x)) scriptGiven = true;
      } else if (isPerl) {
        if (/^-[a-zA-Z0-9]*i/.test(x)) inPlace = true;
        if (/^-[a-zA-Z0-9]*[eE]$/.test(x)) { scriptGiven = true; j++; }
      } else if (x === "-t" || x === "--target-directory") { if (ops[j + 1]) targets.push(ops[j + 1]); j++; }
      else if ((W_VALUE_OPTS[cmd] || []).includes(x)) j++;
      continue;
    }
    if (x === "-") continue;
    operands.push(ops[j]);
  }
  if (isSed || isPerl) {
    if (!inPlace) return null;
    targets.push(...(scriptGiven ? operands : operands.slice(1)));
  } else if (W_LAST.has(cmd)) { if (operands.length >= 2) targets.push(operands[operands.length - 1]); }
  else if (W_EVERY.has(cmd)) targets.push(...operands);
  else targets.push(...operands.slice(1));
  return { targets, operands };
}

const SIGNING = /\.company\b|ceo\.key|approval\.js\s+(sign|keygen)|\bapprove\.sh\b|ceo-keygen/;
const SIGNING_REST = /\.company\b|ceo\.key|approval\.js\s+(sign|keygen)|ceo-keygen/;                 // a segment whose approve.sh call is judged on its own
const SIGNING_WHY = "CEO imzası, CEO anahtarı veya ajan belirteci. Bu penceredeki onay, imzanın kendisidir.";
const PREVIEW_FIRST = "run harness/bin/approve.sh <ws> --preview first";
const GIT_VALUE_OPTS = new Set(["-C", "-c", "--git-dir", "--work-tree", "--namespace", "--exec-path", "--super-prefix", "--config-env", "--attr-source"]);
const GIT_CONFIG_KEY = /hooksPath|core\.editor|credential|^alias\./i;
const GIT_CONFIG_WHY = "git yapılandırması (kanca yolu/kimlik/takma ad).";
const GIT_ENV = /^(GIT_DIR|GIT_WORK_TREE|GIT_EXEC_PATH|GIT_CONFIG_\w*)=/;

// Spec 0010 REQ-8: the repair shape, matched on the whole command before any other rule. It only returns hook sources to the
// content of HEAD, so it gets no opinion in every mode and for every caller, also when policy.js cannot be loaded.
const REPAIR_SHAPE = /^git restore --source=HEAD -- harness\/[A-Za-z0-9_-]+\.js( harness\/[A-Za-z0-9_-]+\.js)*$/;

// ---- spec 0010 T-4: the D2 view (Ruling R-1), the store, signing and key rules (REQ-1..3) and the rollback rule (REQ-7) ----
// One view of the command for these rules only; the older rules keep their own views. It reads the visible words of every
// command part; words built at run time, scripts and abbreviations are not seen (README G-23, G-24).
const D2_S = new Set(["fastlane", "eas", "eas-cli", "altool", "notarytool", "itmstransporter", "transporter", "appcenter", "appcenter-cli", "firebase", "firebase-tools", "bundletool"]);
const D2_S_SHOWN = { itmstransporter: "iTMSTransporter" };
const D2_F = new Set(["-exportarchive", "-exportnotarizedapp", "-allowprovisioningupdates", "-allowprovisioningdeviceregistration"]);
const D2_G = /^(:?[\w.-]+:)*:?(publish|promote|appdistributionupload)/i;
const D2_K = new Set("cd ls cat head tail grep rg find which type man echo printf mkdir rm cp mv touch chmod wc diff stat test [".split(" "));
const D2_K_GIT = new Set("status diff log show add commit mv rm grep blame ls-files checkout switch restore stash branch".split(" "));
const D2_SHELL = new Set(["sh", "bash", "zsh", "dash", "ksh"]);
const D2_ROLLBACK = new Set(["restore", "checkout", "reset", "stash", "apply", "am", "read-tree", "checkout-index"]);
const D2_MSG_SUB = new Set(["commit", "tag", "merge", "stash", "notes"]);
const D2_EDGE = /^[(){}!$`<>;&|"']+|[(){}!$`<>;&|"']+$/g;
const d2base = (s) => path.basename(String(s)).toLowerCase();
// The subcommand of the git word at index i and the index of the word after it; global options skipped as gitRules does.
function d2GitSub(o, i) {
  let k = i + 1;
  while (k < o.length && o[k].startsWith("-")) k += GIT_VALUE_OPTS.has(o[k]) ? 2 : 1;
  return { sub: o[k], at: k };
}
// A pathspec word that may name a hook source: a glob character, `:/`, a leading dot (`.`, `./harness`, `.claude/...`), `harness`,
// `<x>/harness`, `harness/<x>.js` or a path deeper in `harness/` (a branch name such as `harness/0010-x` has one segment and does not count).
const d2Hook = (w) => {
  const s = w.replace(/\/+$/, "");
  if (/[*?\[]/.test(w) || w.startsWith(":/") || w.startsWith(".")) return true;
  return s === "harness" || s.endsWith("/harness") || /(^|\/)harness\/[^/]+\.js$/.test(s) || /^harness\/[^/]+\//.test(s);
};
const D2_SUBST = /\$\(|`/;
const d2DirOpt = (x) => ["cd", "pushd"].includes(d2base(x)) || x === "-C" || ["--chdir", "--directory", "--git-dir", "--work-tree"].includes(x) || /^--(chdir|directory|git-dir|work-tree)=/.test(x);

// -> [{ kind: "store"|"signing"|"secret"|"rollback", tool }]
function d2Scan(full, cwd, rootOf) {
  const hits = []; const add = (kind, tool) => { if (!hits.some((h) => h.kind === kind && h.tool === tool)) hits.push({ kind, tool }); };
  // continuation lines joined; here-doc bodies dropped, except a body fed to a shell word (read as words)
  const bodies = [];
  let text = full.replace(/\\\r?\n/g, "").replace(HEREDOC, (m, tag, off, whole) => {
    const before = whole.slice(0, off); const nl = m.indexOf("\n");
    if (/(?:^|[\s|&;(])(?:\S*\/)?(?:sh|bash|zsh|dash|ksh)(?=\s|$)/.test(before.slice(before.lastIndexOf("\n") + 1) + m.slice(0, nl))) bodies.push(m.slice(nl + 1));
    return " ";
  });
  if (bodies.length) text += "\n" + bodies.join("\n");
  const mp = stripMap(text, /(?!)/g, false);
  // opacity is tested with double-quoted content kept and single-quoted content blanked
  let opaque = bodies.length > 0 || /\$\(|`|<\(|>\(/.test(mp.s.replace(MARK, (_, n) => (mp.q[+n].k === "s" ? "''" : mp.q[+n].text)));
  const parts = mp.s.split(/&&|\|\||;|\||\n|(?<![<>&])&(?![>&])/).map((x) => x.trim()).filter(Boolean).map((raw) => {
    const words = [];
    for (const w of raw.split(/\s+/).filter(Boolean)) {
      const u = unq(w, mp.q); const whole = /^\x01\d+\x02$/.test(w);
      let t = whole ? u.text : u.text.replace(/\\(.)/g, "$1").replace(D2_EDGE, "");
      if (t !== "") words.push({ t, q: u.quoted, msg: false });
    }
    return { raw, words };
  });
  // triggers of the D2-opaque list (§7); `-c` is case-sensitive
  for (const p of parts) {
    const o = p.words.map((w) => w.t); const lc = o.map(d2base);
    const ci = o.findIndex((x) => !/^\w+=/.test(x));
    const later = (i, f) => o.slice(i + 1).some(f);
    if (lc.some((x) => x === "eval" || x === "xargs") || (ci >= 0 && (lc[ci] === "source" || lc[ci] === "."))) opaque = true;
    lc.forEach((b, i) => {
      if (D2_SHELL.has(b) && (i === ci || later(i, (x) => /^-[A-Za-z]*c[A-Za-z]*$/.test(x)) || /<<</.test(p.raw) || /<</.test(p.raw))) opaque = true;
      if (b === "env" && later(i, (x) => /^-[A-Za-z]*S/.test(x))) opaque = true;
      if ((b === "npx" || b === "pnpm" || b === "su" || (b === "npm" && later(i, (x) => x === "exec"))) && later(i, (x) => x === "-c" || x === "--call")) opaque = true;
      if (b === "osascript" && later(i, (x) => x === "-e")) opaque = true;
      if (b === "find" && later(i, (x) => ["-exec", "-execdir", "-ok", "-okdir"].includes(x))) opaque = true;
      if (b === "git" && i >= 0 && !o[i].startsWith("-")) {
        if (later(i, (x) => x === "-c" || x === "--exec" || x.startsWith("--exec=") || x === "-x" || x === "rebase" || x === "filter-branch")) opaque = true;
        const bi = o.indexOf("bisect", i); const si = o.indexOf("submodule", i);
        if ((bi >= 0 && o[bi + 1] === "run") || (si >= 0 && o[si + 1] === "foreach")) opaque = true;
      }
    });
  }
  const trim = (s) => s.replace(D2_EDGE, "");
  for (const p of parts) {
    // git message values (-m, --message) of commit, tag, merge, stash and notes are data (REQ-3)
    const o0 = p.words.map((w) => w.t);
    const gi = o0.findIndex((x, i) => d2base(x) === "git" && !x.startsWith("-") && !/^\w+=/.test(x));
    if (gi >= 0) {
      const { sub, at } = d2GitSub(o0, gi);
      if (D2_MSG_SUB.has(sub)) for (let j = at + 1; j < p.words.length; j++) {
        const t = p.words[j].t;
        if ((t === "-m" || t === "--message" || /^-[A-Za-z]*m$/.test(t)) && p.words[j + 1]) p.words[j + 1].msg = !D2_SUBST.test(p.words[j + 1].t);   // a substitution in the message is no plain data
        else if (t.startsWith("--message=")) p.words[j].msg = !D2_SUBST.test(t);
      }
    }
    p.flat = !opaque ? p.words : p.words.flatMap((w) => (w.q ? [w, ...w.t.split(/[\s;&|]+/).map(trim).filter(Boolean).map((t) => ({ t, q: false, msg: w.msg }))] : [w]));
    const o = p.words.map((w) => w.t); const ci = o.findIndex((x) => !/^\w+=/.test(x));
    p.cmd = ci >= 0 ? d2base(o[ci]) : "";
    let k = D2_K.has(p.cmd);
    if (p.cmd === "git") k = D2_K_GIT.has(d2GitSub(o, ci).sub);
    else if (p.cmd === "brew") k = ["info", "list", "search"].includes(o[ci + 1]);
    else if (p.cmd === "gem") k = o[ci + 1] === "list";
    else if (p.cmd === "npm") k = ["ls", "view"].includes(o[ci + 1]);
    p.inert = k && !opaque;
  }
  // `cd`, `pushd` or a directory option (-C, --chdir, ...) makes a relative word point somewhere else: no temp-set trust
  const hasCd = parts.some((p) => p.flat.some((w) => d2DirOpt(w.t)));
  const revPath = (x) => /^[^/]*:/.test(x);                      // <rev>:path names a blob, not a file of the working directory
  const tempOnly = (v) => !!policy && !hasCd && policy.allowedLocation(v, cwd, rootOf()) && path.resolve(cwd, v) !== path.join(path.resolve(rootOf()), "android", "app", "debug.keystore");
  for (const p of parts) {
    const f = p.flat.map((w) => w.t); const lc = f.map((x) => x.toLowerCase());
    if (!p.inert) {
      // REQ-1: tool words
      for (const w of f) {
        const cands = [w]; const eq = w.lastIndexOf("="); if (eq >= 0) cands.push(trim(w.slice(eq + 1)));
        for (const c of cands) {
          const b = d2base(c).replace(/(.)@[^@/]*$/, "$1");
          if (D2_S.has(b)) add("store", D2_S_SHOWN[b] || b); else if (/^bundletool.*\.jar$/.test(b)) add("store", "bundletool");
        }
        if (w.toLowerCase().includes("androidpublisher")) add("store", "androidpublisher");
        if (w.toLowerCase().includes("api.appstoreconnect.apple.com")) add("store", "api.appstoreconnect.apple.com");
      }
      if (f.some((x) => d2base(x) === "xcodebuild") && lc.some((x) => D2_F.has(x) || x.startsWith("-authenticationkey"))) add("store", "xcodebuild");
      f.forEach((x, i) => { if (["gradlew", "gradlew.bat", "gradle"].includes(d2base(x)) && f.slice(i + 1).some((y) => D2_G.test(y) && !/tomavenlocal$/i.test(y))) add("store", "gradle"); });
      // REQ-2: signing material
      f.forEach((x, i) => {
        const b = d2base(x); const next = lc[i + 1]; const rest = f.slice(i + 1);
        if (b === "security" && next !== undefined && next !== "find-identity" && next !== "help") add("signing", "security");
        if (b === "keytool" && next !== undefined && !["-genkeypair", "-genkey", "-help"].includes(next)) add("signing", "keytool");
        if (b === "codesign") {
          let sign = false; let adhoc = true;
          rest.forEach((y, j) => {
            let val = null;
            if (y.startsWith("--sign")) { sign = true; val = y.startsWith("--sign=") ? y.slice(7) : y === "--sign" ? rest[j + 1] : "?"; }
            else if (/^-[A-Za-z0-9]+$/.test(y) && y.includes("s")) { sign = true; const tail = y.slice(y.indexOf("s") + 1); val = tail !== "" ? tail : rest[j + 1]; }
            if (val !== null && val !== "-") adhoc = false;
          });
          if (sign && !adhoc) add("signing", "codesign");
        }
        if (b === "apksigner" && next === "sign") {
          const ks = rest.findIndex((y) => y === "--ks" || y.startsWith("--ks="));
          const v = ks < 0 ? null : rest[ks].startsWith("--ks=") ? rest[ks].slice(5) : rest[ks + 1];
          if (!(v && tempOnly(v))) add("signing", "apksigner");
        }
        if (b === "jarsigner") {
          const ks = rest.indexOf("-keystore");
          if (!(ks >= 0 && rest[ks + 1] && tempOnly(rest[ks + 1]))) add("signing", "jarsigner");
        }
      });
    }
    // REQ-7: rollback of hook sources by a plain git command (no inert set, no exceptions)
    p.flat.forEach((w, i) => {
      if (d2base(w.t) !== "git" || w.t.startsWith("-") || /^\w+=/.test(w.t)) return;
      const { sub, at } = d2GitSub(f, i);
      if (D2_ROLLBACK.has(sub) && p.flat.slice(at + 1).some((x) => !x.msg && d2Hook(x.t))) add("rollback", sub);
    });
    // REQ-3: secret-file names (the inert set does not apply)
    if (policy && !(!opaque && ["ls", "stat", "test", "["].includes(p.cmd))) {
      for (const w of p.flat) {
        if (w.msg) continue;
        const pat = policy.secretFileName(w.t);
        if (!pat) continue;
        const eq = w.t.lastIndexOf("=");
        if (!hasCd && !revPath(w.t) && (policy.allowedLocation(w.t, cwd, rootOf()) || (eq >= 0 && policy.allowedLocation(w.t.slice(eq + 1), cwd, rootOf())))) continue;
        add("secret", pat);
      }
    }
  }
  return hits;
}

// ---- spec 0032 item 4 (§7.4): one reader of shell words for the git and gh rules ---------------------------------------------
// A newline after an odd number of backslashes is removed together with the last one.
const joinLines = (s) => s.replace(/\\(\r?\n|[\s\S])/g, (m, c) => (c.endsWith("\n") ? "" : m));   // backslashes pair left to right
const LEX_REDIR = /^(?:&>>?|<<<|<>|<&|<|>>?[&|!]?)/;
const LEX_RESERVED = new Set(["if", "then", "elif", "else", "do", "while", "until", "time", "!", "{", "}"]);
const isAssign = (w) => /^\w+=/.test(w.t);
// The word at index i is where a command name stands: only marks, assignments, options, wrappers and reserved words before it.
const atCommand = (words, i) => {
  let from = i; while (from > 0 && !words[from - 1].mark) from--;
  return words.slice(from, i).every((w) => isAssign(w) || /^(-|\d+$)/.test(w.t) || LEX_RESERVED.has(w.t) || WRAPPERS.has(path.basename(w.t)));
};
// For each position of s: where the first `)` without its own `(` stands when reading starts there outside quotes (s.length: nowhere).
// Skips quotes, backslash escapes, `$(...)`, `${...}` and backticks; comments and heredoc bodies are read like any text. One pass from
// the end to the start, so the cost is linear however many `((` there are (S-55).
function closers(s) {
  const N = s.length; const tab = () => new Int32Array(N + 3).fill(N);
  const p = tab(); const dq = tab(); const bt = tab(); const ds = tab(); const br = tab(); const bq = tab();   // end of: `(`, `"`, backtick, `$'`, `${`, `${` inside `"`
  let sq = N;                                                                            // the next `'`
  for (let j = N - 1; j >= 0; j--) {
    const c = s[j]; const n = c === "$" ? s[j + 1] : "";
    if (c === "\\") { for (const t of [p, dq, bt, ds, br, bq]) t[j] = t[j + 2]; continue; }
    const tick = c === "`" ? bt[j + 1] + 1 : 0; const sub = n === "(" ? p[j + 2] + 1 : 0;
    const str = c === '"' ? dq[j + 1] + 1 : 0;
    const bare = str || tick || sub || (c === "'" ? sq + 1 : n === "'" ? ds[j + 2] + 1 : n === "{" ? br[j + 2] + 1 : j + 1);   // after the item at j, outside `"`
    const quoted = tick || sub || (n === "{" ? bq[j + 2] + 1 : j + 1);                    // the same inside `"`
    p[j] = c === ")" ? j : c === "(" ? p[p[j + 1] + 1] : p[bare];
    br[j] = c === "}" ? j : br[bare];
    dq[j] = c === '"' ? j : dq[quoted];
    bq[j] = c === "}" ? j : bq[str || quoted];
    bt[j] = c === "`" ? j : bt[j + 1];
    ds[j] = c === "'" ? j : ds[j + 1];
    if (c === "'") sq = j;
  }
  return p;
}
// Reads a command line as the shell splits it. Quotes are paired left to right (S-24). `$(...)`, backticks, `<(...)` and `>(...)`
// stay inside one run-time word and their content is kept as a command list of its own (seg.subs). Redirects and heredoc bodies are
// dropped. An unquoted `&`, `)` or `#` becomes a mark "end", an unquoted `(` a mark "open".
// Word: t = text without quotes, blank = as strip() shows it, q = quoted or escaped somewhere, dyn = run-time text,
// split = may become several words, glob = * ? [, brace = { }, tilde = unquoted leading ~.
// Result: segs [{ words, subs, bad }], bad = a quote or substitution without an end, sub = an unquoted substitution,
// alt = a comment holds quote characters, so a shell without comments would pair them differently (read again with comments = false).
// flat = src comes from flatText(): its quotes are gone, so a `<<` opens no heredoc (S-31) and a `${` is not searched for its `}` (S-32).
// ext (with flat) = the same text read once more: `${...}` is one word and an `&` between two non-blank characters belongs to its word (S-33, S-34).
// A `((` (also `$((`) is decided by the `)` that pairs with its second `(` (S-43). Next character not `)`: nested subshells, only the
// first `(` is consumed and heredocs open. Next character `)`, or no pair: arithmetic, where a `<<` opens no heredoc (S-35; without a
// closing `))` the rest of the text counts as inside), and arith is set: bash and zsh disagree there, so the caller reads the text once
// more with docsOpen = true, which takes every `((` as nested subshells.
// The range is found by the reader itself (S-38): a `((` in a quote, a comment or a heredoc body opens none.
function shLex(src, comments, flat, ext, docsOpen) {
  let s = src; let i = 0; let bad = false; let alt = false; let sub = false; let arith = false; let zq = false; let ends = null; let endsZ = null; const docs = [];
  // S-63: zsh does not honour quotes when it looks for the `))`, so a second pairing reads quote characters as plain text;
  // when the two disagree (zq), the caller reads the text flat as well (heredocs closed).
  const isArith = (p) => {                                                               // p = the second `(`; src, because comments are not skipped here
    if (docsOpen) return false;
    if (!ends) { ends = closers(src); endsZ = closers(src.replace(/["'`]/g, " ")); }
    const e = ends[p + 1]; const yes = e >= src.length || src[e + 1] === ")";
    const z = endsZ[p + 1]; const yesZ = z >= src.length || src[z + 1] === ")";
    if (yes !== yesZ || (yes && e !== z)) zq = true;
    if (yes) arith = true;
    return yes;
  };
  let seg = null;                                                                        // the segment being read (inner lists save and restore it)
  const blanks = () => { for (;;) { if (s[i] === " " || s[i] === "\t" || s[i] === "\r") i++; else if (s[i] === "\\" && s[i + 1] === "\n") i += 2; else return; } };
  const toEnd = () => { bad = true; i = s.length; };
  const inner = (ar) => {                                                                // after `$(`, `<(` or `>(`; ar = it is `$((`
    const outer = seg; const from = i; const segs = list(true, ar); seg = outer;
    seg.subs.push({ segs, src: s.slice(from, Math.max(from, i - 1)) });
  };
  const tick = (w, dq) => {
    const from = i; let j = i + 1; while (j < s.length && s[j] !== "`") j += s[j] === "\\" ? 2 : 1;
    if (j >= s.length) return toEnd();
    const body = s.slice(i + 1, j).replace(dq ? /\\([`$\\"])/g : /\\([`$\\])/g, "$1");
    const r = shLex(body, comments, false, false, docsOpen); bad = bad || r.bad; alt = alt || r.alt; arith = arith || r.arith; zq = zq || r.zq;
    seg.subs.push({ segs: r.segs, src: body });
    i = j + 1; w.dyn = true; w.t += s.slice(from, i); if (!dq) { w.split = true; w.blank += s.slice(from, i); sub = true; }
  };
  const dollar = (w, dq) => {
    const from = i; const n = s[i + 1]; const rest = s.slice(i, i + 200);
    const take = () => { const raw = s.slice(from, i); w.dyn = true; w.t += raw; if (!dq) w.blank += raw; if (!dq || /@/.test(raw)) w.split = true; };
    if (n === "(") { const ar = s[i + 2] === "(" && isArith(i + 2); i += 2; inner(ar); if (!dq) sub = true; return take(); }
    if (n === "{" && flat && !ext) { i++; w.t += "$"; w.blank += "$"; w.dyn = true; w.split = true; return; }
    if (n === "{") {
      i += 2; const inn = { t: "", blank: "" }; let bd = 0;
      while (i < s.length && !(s[i] === "}" && bd === 0)) {
        const c = s[i];
        if (c === "\\") i += 2;
        else if (c === "'" && !dq) { const e = s.indexOf("'", i + 1); if (e < 0) toEnd(); else i = e + 1; }
        else if (c === '"') dquote(inn);
        else if (c === "$") dollar(inn, dq);
        else if (c === "`") tick(inn, dq);
        else if (c === "{" && ext) { bd++; i++; }
        else if (c === "}") { bd--; i++; }
        else i++;
      }
      if (i >= s.length) toEnd(); else i++;
      return take();
    }
    if (!dq && n === "'") {                                                              // $'...': a backslash escapes the quote
      let j = i + 2; while (j < s.length && s[j] !== "'") j += s[j] === "\\" ? 2 : 1;
      if (j >= s.length) return toEnd();
      w.t += s.slice(i + 2, j); w.blank += "''"; w.q = true; w.dyn = true; i = j + 1; return;
    }
    if (!dq && n === '"') { i++; w.dyn = true; return; }
    const m = /^\$(\w+|[@*#?$!=~^+[-])/.exec(rest);
    if (m) { i += /^\$[A-Za-z_]/.test(m[0]) ? m[0].length : 2; return take(); }
    i++; w.t += "$"; if (!dq) w.blank += "$";
  };
  const dquote = (w) => {
    i++; w.q = true; w.blank += '""';
    for (;;) {
      if (i >= s.length) return toEnd();
      const c = s[i];
      if (c === '"') { i++; return; }
      if (c === "\\") { const n = s[i + 1]; if (n === undefined) return toEnd(); if (n !== "\n") w.t += '$`"\\'.includes(n) ? n : c + n; i += 2; }
      else if (c === "$") dollar(w, true);
      else if (c === "`") tick(w, true);
      else { w.t += c; i++; }
    }
  };
  const word = () => {
    const w = { t: "", blank: "", q: false, dyn: false, split: false, glob: false, brace: false, tilde: s[i] === "~", mark: null };
    const from = i;
    while (i < s.length) {
      const c = s[i];
      if (c === "&" && ext && i > from && /\S/.test(s[i - 1]) && /[^\s&>]/.test(s[i + 1] || " ")) { w.t += c; w.blank += c; i++; continue; }   // S-34
      if (" \t\r\n;|&()".includes(c)) break;
      if (c === "<" || c === ">") {
        if (s[i + 1] !== "(") { if (/^\d+$/.test(w.t) && !w.q) w.fd = true; break; }    // `2>`: a descriptor, not a word
        const at = i; i += 2; inner(); w.dyn = true; w.t += s.slice(at, i); w.blank += s.slice(at, i); continue;
      }
      if (c === "\\") { const n = s[i + 1]; if (n === undefined) { toEnd(); break; } if (n !== "\n") { w.t += n; w.blank += c + n; w.q = true; } i += 2; }
      else if (c === "'") { const e = s.indexOf("'", i + 1); w.q = true; w.blank += "''"; if (e < 0) toEnd(); else { w.t += s.slice(i + 1, e); i = e + 1; } }
      else if (c === '"') dquote(w);
      else if (c === "$") dollar(w, false);
      else if (c === "`") tick(w, false);
      else { if ("*?[".includes(c)) w.glob = true; if ("{}".includes(c)) w.brace = true; w.t += c; w.blank += c; i++; }
    }
    return i > from && !w.fd ? w : null;
  };
  const list = (nested, ar0) => {
    const segs = []; let depth = 0; let cases = 0; let arBase = ar0 ? -1 : null; let cEnd = -1;  // arBase: paren depth below the open `((` (-1: the whole list)
    const open = () => { seg = { words: [], subs: [], bad: false }; };
    const flush = () => { if (seg.words.length || seg.subs.length) segs.push(seg); open(); };
    const mark = (k) => { seg.words.push({ t: "", blank: "", mark: k }); i++; };
    open();
    for (;;) {
      blanks();
      if (i >= s.length) { if (nested) bad = true; break; }
      const c = s[i]; const n = s[i + 1];
      if (c === "\n") {
        i++; flush();
        while (docs.length) {                                                            // heredoc bodies start after this line
          const d = docs.shift(); const body = i; let closed = false;
          while (i < s.length) {
            let e = s.indexOf("\n", i); if (e < 0) e = s.length;
            const at = i; const ln = s.slice(i, e).replace(/\r$/, ""); i = e + 1;
            if ((d.dash ? ln.replace(/^\t+/, "") : ln) === d.tag) { i = e; closed = true; (d.seg.bodies || (d.seg.bodies = [])).push(s.slice(body, at)); break; }
          }
          if (!closed) i = body;                                                         // no end line (a shift `1<<4`): the text is commands (S-30)
        }
      } else if (c === ";") { i++; flush(); }
      else if (c === "|") { i += n === "|" ? 2 : 1; flush(); }
      else if (c === "&" && n === "&") { i += 2; flush(); }
      else if (c === "&" && n !== ">") mark("end");
      else if (c === "(") { if (arBase === null && n === "(" && i >= cEnd && isArith(i + 1)) arBase = depth; depth++; mark("open"); }
      else if (c === ")") {
        if (nested && depth === 0 && cases === 0) { i++; break; }
        if (depth > 0) depth--; if (arBase !== null && arBase >= 0 && depth <= arBase) arBase = null; mark("end");
      } else if (c === "#") {
        let e = s.indexOf("\n", i); if (e < 0) e = s.length; cEnd = e;
        const body = s.slice(i, e);
        if (comments && /['"`\\$()<>]/.test(body)) { alt = true; s = s.slice(0, i) + body.replace(/['"`\\$()<>]/g, " ") + s.slice(e); }
        mark("end");
      } else if ((c === "<" || c === ">" || c === "&") && !(n === "(" && c !== "&")) {
        if (c === "<" && n === "<" && s[i + 2] !== "<") {
          const shift = arBase !== null;                                                   // S-35
          i += 2; const dash = s[i] === "-"; if (dash) i++;
          blanks(); const w = word(); if (w && !flat && !shift) docs.push({ tag: w.t, dash, seg });   // the body is recorded on its segment (spec 0034 §7.3)
        } else {
          const op = LEX_REDIR.exec(s.slice(i, i + 3))[0]; i += op.length;
          if (op.endsWith("!")) seg.bad = true;                                          // zsh: part of the redirect; bash: a file named "!"
          blanks(); const tw = word();                                                   // the target, if there is one; a `<<<` word is recorded
          if (op === "<<<" && tw) (seg.here || (seg.here = [])).push(tw.t);
        }
      } else {
        const w = word(); if (!w) continue;
        if (!w.q && (w.t === "case" || w.t === "esac") && atCommand(seg.words, seg.words.length)) cases = w.t === "case" ? cases + 1 : Math.max(0, cases - 1);
        seg.words.push(w);
      }
    }
    flush();
    return segs;
  };
  const segs = list(false);
  return { segs, bad, alt, sub, arith, zq };
}
// The quote-less view, for words hidden in the quotes of `bash -c`, `eval` and `xargs`.
const flatText = (s) => joinLines(s).replace(/\\+(["'`$()])?/g, (m, c) => c || m).replace(/[<>]\(/g, " ").replace(/["'`()]/g, " ").replace(/\$\s/g, " ");
const OPAQUE_RUN = /\b(?:bash|sh|zsh)\s+(?:-\w+\s+)*-\w*c\b|\beval\b|\bxargs\b/;
const runsText = (segs) => segs.some((g) => OPAQUE_RUN.test(g.words.map((w) => w.blank).join(" ")));

// Options and operands of an argument list. spec: flags / values = long names without / with a value, f / v = the same for short letters,
// eq = `-Xv` may be written `-X=v` and a flag may carry `=value` (gh). Anything else lands in `unknown`. raw = the option words.
const litWord = (w) => !w.dyn && !w.glob && !w.brace;
function readArgs(words, spec) {
  const r = { opts: [], ops: [], unknown: false, raw: [] }; let end = false;
  const part = (w, t) => Object.assign({}, w, { t });
  for (let k = 0; k < words.length; k++) {
    const w = words[k]; const t = w.t;
    if (!end && t === "--") { end = true; continue; }
    if (end || t.length < 2 || t[0] !== "-") { r.ops.push(w); continue; }
    r.raw.push(t);
    const next = () => { if (k + 1 < words.length) return words[++k]; r.unknown = true; return null; };
    if (t.startsWith("--")) {
      const eq = t.indexOf("="); const n = eq > 0 ? t.slice(0, eq) : t;
      if (spec.values.has(n)) r.opts.push({ n, v: eq > 0 ? part(w, t.slice(eq + 1)) : next() });
      else { r.opts.push({ n, v: null }); if (!spec.flags.has(n) || (eq > 0 && !spec.eq && n !== "--force-with-lease")) r.unknown = true; }
      continue;
    }
    for (let j = 1; j < t.length; j++) {
      const c = t[j]; const n = "-" + c;
      if (spec.v.includes(c)) { const rest = spec.eq ? t.slice(j + 1).replace(/^=/, "") : t.slice(j + 1); r.opts.push({ n, v: rest !== "" ? part(w, rest) : next() }); break; }
      r.opts.push({ n, v: null });
      if (!spec.f.includes(c)) { r.unknown = true; break; }
    }
  }
  return r;
}
const names = (s) => s.split(" ");
const PUSH_FREE = names("--verbose --quiet --dry-run --porcelain --progress --thin --atomic --set-upstream --force-if-includes --ipv4 --ipv6");
const PUSH_ASKS = names("--force --force-with-lease --delete --mirror --prune --all --branches --tags --follow-tags");                  // asked by their own rules
const PUSH_ARGS = { flags: new Set([...PUSH_FREE, ...PUSH_FREE.map((x) => "--no-" + x.slice(2)), ...PUSH_ASKS]), values: new Set(["--push-option", "--repo"]), f: "vqnu46fd", v: "o" };
const PUSH_KEYS = new Set(["user.name", "user.email", "http.postbuffer", "core.fsmonitor"]);
// Global git options without a value that change neither the folder nor the address of a push.
const GIT_FLAGS = new Set(names("-p --paginate -P --no-pager --no-replace-objects --no-lazy-fetch --no-optional-locks --no-advice --literal-pathspecs --glob-pathspecs --noglob-pathspecs --icase-pathspecs"));
const CONFIG_GET = names("--get --get-all --get-regexp --get-urlmatch --get-color --get-colorbool --list -l");
const CONFIG_SHOW = names("--global --system --local --worktree --includes --no-includes --show-origin --show-scope --show-names --name-only --null -z --bool --int --bool-or-int --bool-or-str --path --expiry-date --no-type --type -t --file -f --blob --default");
const CONFIG_WRITE = names("--add --replace-all --unset --unset-all --rename-section --remove-section --edit -e");
const CONFIG_VALUES = names("--file --blob --type --default --comment --value --url");
const CONFIG_ARGS = { flags: new Set([...CONFIG_GET, ...CONFIG_SHOW, ...CONFIG_WRITE, "--fixed-value", "--all", "--regexp"].filter((x) => !CONFIG_VALUES.includes(x))), values: new Set(CONFIG_VALUES), f: "lze", v: "ft" };
const REMOTE_ARGS = { flags: new Set(), values: new Set(), f: "", v: "" };
const GH_FIELDS = names("-f --raw-field -F --field");
const GH_API_ARGS = { flags: new Set(names("--include --paginate --silent --slurp --verbose --help")), values: new Set(names("--header --jq --template --preview --hostname --cache --method --field --raw-field --input")), f: "i", v: "HqtpXfF", eq: true };

// --- spec 0045: inline harness loads, fake terminals, fed shells (R-1..R-6, §7) ---------------------------------------------
// Text rules only (G-44): a shell lexer per view (whole command, `-c` payloads, `eval`, a shell's heredoc body, substitutions; depth
// 3), then the inline programs of interpreter commands are scanned for string literals and call tokens (§7.1). R-2 uses R-1's text.
const S45_WHY = { 1: "satır içi program harness modülü veya çalışma anında kurulan kod yükleyemez (spec 0045).", 3: "sahte terminal sürücüsü çalıştırılamaz (spec 0045).",
  4: "etkileşimli ya da borudan/dosyadan beslenen kabuk çalıştırılamaz (spec 0045).", 5: "satır içi program .agency yapılandırmasına dokunamaz (spec 0045).",
  6: "korunan betik xargs, find ya da boruyla yorumlayıcıya verilemez (spec 0045)." };
const S45_SHELLS = new Set(["sh", "bash", "zsh", "dash", "ksh", "mksh", "fish", "csh", "tcsh", "ash"]);
const S45_DRIVERS = new Set(["script", "expect", "expectk", "unbuffer", "tmux", "screen", "socat", "tclsh", "wish", "zpty"]);
const S45_RUNNERS = new Set([...WRAPPERS, "timeout", "stdbuf", "caffeinate", "coproc", "xargs", "parallel", "find", "arch", "doas", "watch", "flock", "sandbox-exec", "ionice", "taskset"]);
const S45_VAL = { sudo: "ugCDhpTrtRU", doas: "uC", env: "uSCP", nice: "n", timeout: "sk", xargs: "IndPLsEaJRS", parallel: "jSIaPnNLdE", ionice: "cnpPu", watch: "n", flock: "wE", "sandbox-exec": "fpDn", stdbuf: "ioe", caffeinate: "tw", exec: "a", npx: "p", bunx: "p", time: "fo" };
// long runner options known to take a separate value, and those known to take none; after any other one both readings count (run.maybe)
const S45_LONG = new Set(("--arg-file --delimiter --eof --max-args --max-chars --max-lines --max-procs --process-slot-var --jobs --colsep --joblog --results --timeout --delay --sshlogin --workdir --retries --load --memfree --nice "
  + "--user --group --host --prompt --close-from --chroot --chdir --role --type --command-timeout --other-user --unset --split-string --signal --kill-after --adjustment --class --classdata --pid --pgid --uid --input --output --error --interval --wait --conflict-exit-code --package --format -arch").split(" "));
const S45_FLAGS = new Set(("--null --no-run-if-empty --interactive --verbose --exit --open-tty --show-limits --askpass --background --preserve-env --edit --set-home --login --remove-timestamp --reset-timestamp --list --non-interactive --preserve-groups --stdin --shell --validate "
  + "--foreground --preserve-status --ignore-environment --debug --ignore --shared --exclusive --unlock --nonblock --nb --close --no-fork --all-tasks --cpu-list --yes --no --quiet --differences --no-title --beep --errexit --chgexit --color --exec --precise --append --portability").split(" "));
// an interpreter option that takes no value; after any other `--option`, or one of S45_SOFT, the next word may be its value (both readings)
const S45_BOOL = /^--(no-|trace-(?!event-)|experimental-(?!config-file|default-type|sea-config)|harmony|allow-|deny-|enable-|preserve-symlinks|inspect(-brk|-wait)?$|(test|watch|check|interactive|expose-gc|throw-deprecation|pending-deprecation|test-only|test-force-exit|hot|smol|bun|quiet|unstable|version|help|transpile-only|files|swc|esm|verbose|disable-gems|yjit|jit)$)/;
const S45_SOFT = { php: /^-[dztSfBFR]$/, js: /^-[POID]$/ };
const S45_POS = { timeout: 1, flock: 1, taskset: 1 };
const S45_STEMS = [...GUARDED_STEMS, "agency"];
const S45_PTY = ["pty", "openpty", "forkpty", "node-pty", "pexpect", "expect"];
// fold F-1: the text attached to a code or preload flag (`-c'…'`, `-e'…'`, `-rpty`), per language
const S45_ATTACHED = {
  py: { code: /^-[bBdEhiIOPqsSuvx]*c([\s\S]+)$/, pre: /^-[bBdEhiIOPqsSuvx]*m([\s\S]+)$/ },
  perl: { code: /^-[acnplswWtTX0-9]*[eE]([\s\S]+)$/, pre: /^-[mM]([\s\S]+)$/ },
  ruby: { code: /^-[acnplswWdv0-9]*e([\s\S]+)$/, pre: /^-r([\s\S]+)$/ },
  php: { code: /^-r([\s\S]+)$/ },
  js: { code: /^-(?:pe|e|p)([\s\S]+)$/, pre: /^-r([\s\S]+)$/ },
};
const s45b = (x) => path.basename(String(x)).toLowerCase();
const s45Words = (t) => (t.match(/[A-Za-z0-9_-]+/g) || []).map((x) => x.toLowerCase());
const s45Seg = (t, seg) => t.split(/[\/\s'"`=]/).some((x) => x.toLowerCase() === seg);
const s45Inside = (p) => p.split("/").some((x) => x.toLowerCase() === "harness");
// the command word after leading assignments and command runners (with their options); busybox <shell> is the shell
// run: launched = passed xargs, parallel or find -exec; further = a runner came after that (R-6); text = index of a shell string
// (`flock f -c`); watch = first word of the line `watch` hands to a shell; maybe = the other command words (both readings)
const S45_EXEC = /^-(exec|execdir|ok|okdir)$/;
function s45Cmd(ws, run = {}) {
  let i = 0;
  while (i < ws.length) {
    if (ws[i] === "case" && ws[i + 2] === "in") i += 3;
    while (i < ws.length && (/^[A-Za-z_]\w*\+?=/.test(ws[i]) || LEX_RESERVED.has(ws[i]) || /^[^()]*(\(\))?\)?$/.test(ws[i]) && ws[i].endsWith(")"))) { if (run.launched && ws[i] === "time") run.further = true; i++; }
    if (i >= ws.length) return -1;
    const b = s45b(ws[i]);
    if (b === "busybox" && S45_SHELLS.has(s45b(ws[i + 1] || ""))) return i + 1;
    if (!S45_RUNNERS.has(b)) return i;
    if (run.launched) run.further = true;
    if (b === "find") { let k = i + 1; while (k < ws.length && !S45_EXEC.test(ws[k])) k++; if (k >= ws.length) return -1; run.launched = true; i = k + 1; continue; }
    if (b === "xargs" || b === "parallel") run.launched = true;
    let j = i + 1; let pos = S45_POS[b] || 0; const val = S45_VAL[b] || "";
    while (j < ws.length) {
      const w = ws[j];
      if (w === "--") { j++; break; }
      if (b === "env" && /^[A-Za-z_]\w*=/.test(w)) { j++; continue; }
      if (/^-./.test(w)) {
        // `flock f -c <text>`, `npx -c <text>`: a shell string
        if ((b === "flock" || b === "npx") && /^(-c|--command|--call)$/.test(w)) { run.text = j + 1; return -1; }
        // the first value letter of a cluster ends it: last = separate value (`-nu bob`), else attached (`-n5`)
        const v = /^-\w/.test(w) && !S45_LONG.has(w) ? w.slice(1).search(new RegExp("[" + (val || "-") + "]")) : -1;
        if (S45_LONG.has(w) || v >= 0 && v === w.length - 2 && (b !== "xargs" || /^-[0optrx]*.$/.test(w))) j++;
        j++; continue;
      }
      // after an unlisted long option this word is noted as the command word and also skipped as its value
      if (run.maybe && /^--[^=]+$/.test(ws[j - 1]) && !S45_LONG.has(ws[j - 1]) && !S45_FLAGS.has(ws[j - 1])) {
        if (pos === 0) run.maybe.push(j);
        if (pos > 0 || !S45_RUNNERS.has(s45b(w))) { j++; continue; }
      }
      if (pos > 0) { pos--; j++; continue; }
      break;
    }
    if (b === "watch") run.watch = j;
    i = j;
  }
  return -1;
}
// where the text opened just before `from` ends: the index of `close`, or -1. One pass with a stack. kind: c = commands (comments,
// heredocs and `case` patterns count), w = word text or arithmetic, or the quote itself; dq = a `${…}` inside "…", where ' is text
const s45Paren = (src, j) => (src[j] === "(" ? "w" : "c");            // src[j - 1] is `(`: `((` is arithmetic
// a heredoc terminator without quote or backslash: the shell runs the substitutions of the body and joins its `\` + newline lines
const s45Exp = (raw) => !/['"\\]/.test(raw.replace(/\\\n/g, ""));
function s45Line(src, j, exp) {
  const n = src.length; const o = [];
  for (;;) {
    const e = src.indexOf("\n", j); const t = src.slice(j, e < 0 ? n : e); j = e < 0 ? n : e + 1;
    let b = t.length; while (b > 0 && t[b - 1] === "\\") b--;
    if (!exp || e < 0 || (t.length - b) % 2 === 0) return { line: o.join("") + t, next: j };
    o.push(t.slice(0, -1));
  }
}
function s45End(src, from, close, kind) {
  const n = src.length; const st = []; let j = from; let f;
  const push = (c, k, dq) => { f = { close: c, kind: k, dq: !!dq, start: j, cases: 0, pend: [] }; st.push(f); };
  const cmdPos = () => !/[\w-]/.test(src[j - 1] || "") && /(?:^|[;&|()\n{!`]|\b(?:do|then|else|elif|if|while|until|in))\s*$/.test(src.slice(Math.max(f.start, j - 16), j));
  push(close, kind);
  while (j < n) {
    const c = src[j]; const c2 = src[j + 1];
    if (c === "\\") { j += 2; continue; }
    let end = c === f.close;
    if (f.close === "]]") end = c === "]" && c2 === "]" && /\s/.test(src[j - 1]) && /^[\s;&|)]?$/.test(src[j + 2] || "");
    else if (end && f.kind === "c") end = c === ")" ? !f.cases : /[\s;&)]/.test(src[j - 1]);
    if (end) {
      const p = st.pop().pend; if (!st.length) return j;
      f = st[st.length - 1]; f.pend.push(...p); j++; continue;
    }
    if (f.kind === "`") { j++; continue; }
    if (c === "$" && (c2 === "(" || c2 === "{")) { const dq = f.kind === '"' || f.dq; j += 2; if (c2 === "(") push(")", s45Paren(src, j)); else push("}", "w", dq); continue; }
    if (c === "`") { j++; push("`", "`"); continue; }
    if (f.kind === '"') { j++; continue; }
    if (c === '"') { j++; push('"', '"'); continue; }
    if (c === "$" && c2 === "'" && !f.dq) { j += 2; while (j < n && src[j] !== "'") j += src[j] === "\\" ? 2 : 1; j++; continue; }
    if (c === "'" && !f.dq) { j = src.indexOf("'", j + 1); if (j < 0) return -1; j++; continue; }
    if (c === "(" && (f.kind === "c" || f.close === ")")) { j++; push(")", f.kind === "w" ? "w" : s45Paren(src, j)); continue; }
    if (f.kind === "w") { j++; continue; }
    if (c === "{" && f.close === "}" && /\s/.test(c2 || "") && cmdPos()) { j++; push("}", "c"); continue; }
    if (c === "#" && (j === f.start || /[\s;&|()]/.test(src[j - 1]))) { j = src.indexOf("\n", j); if (j < 0) return -1; continue; }
    if (c === "c" && /^case\s$/.test(src.slice(j, j + 5)) && cmdPos()) { f.cases++; j += 4; continue; }
    if (c === "e" && f.cases && /^esac(?![\w-])/.test(src.slice(j, j + 5)) && cmdPos()) { f.cases--; j += 4; continue; }
    if (c === "<" && c2 === "<") {
      if (src[j + 2] === "<") { j += 3; continue; }
      const re = /<<(-?)[ \t]*((?:\\[\s\S]|'[^']*'|"[^"]*"|[^\s;&|<>()'"\\])+)/y; re.lastIndex = j; const m = re.exec(src);
      if (m) f.pend.push({ dash: m[1] === "-", d: m[2].replace(/['"\\]/g, ""), exp: s45Exp(m[2]) });
      j = m ? re.lastIndex : j + 2; continue;
    }
    j++;
    if (c !== "\n") continue;
    for (const p of f.pend.splice(0)) for (;;) {                       // heredoc bodies; `E)` also ends one inside `$(…)`
      if (j >= n) return -1;
      if (p.dash) while (src[j] === "\t") j++;
      if (f.close === ")" && src.startsWith(p.d + ")", j)) { j += p.d.length; break; }
      const l = s45Line(src, j, p.exp); j = l.next;
      if (l.line === p.d) break;
    }
  }
  return -1;
}
// may a group, `[[`, `case` or function body start after these first k raw words?
function s45Lead(raws, k = raws.length) {
  let i = 0; const res = () => { while (i < k && LEX_RESERVED.has(raws[i])) i++; };
  res(); if (raws[i] === "function") i += 2; else if (raws[i + 1] === "()") i += 2; else if (/\(\)$/.test(raws[i] || "")) i++;
  res(); return i >= k;
}
// shell lexer: commands with unquoted words, pipe/stdin feed, heredoc body, here-string, substitutions, `>(…)`, groups. Where no end is
// found, the rest is also read as commands (a substitution of its own), so unbalanced text hides nothing and is no hit by itself
function s45Lex(src) {
  const cmds = []; const n = src.length; let cur = null; let w = null; let fedNext = false; let redir = null; const pend = []; let i = 0;
  let at = 0;                                                                            // where the current word starts in src
  const cases = []; let pat = false;                                                     // open `case` commands; a pattern list is next
  const newCmd = () => { cur = { ws: [], raws: [], redirs: [], skip: new Set(), fed: fedNext, inRedir: false, here: null, hstr: null, subs: [], procOut: [], group: null }; fedNext = false; cmds.push(cur); };
  const dead = new Set();                                                                // closers not found once are not searched again
  const seek = (j, close, kind, key = close + kind) => { const e = dead.has(key) ? -1 : s45End(src, j, close, kind); if (e < 0) dead.add(key); return e; };
  // the substitutions in word text go to cur.subs; returns the text, inside "…" without its escapes
  // here: a heredoc body, where `\"` in backticks is read both ways
  const flat = (t, dq, here) => {
    let o = "";
    for (let j = 0; j < t.length; j++) {
      const c = t[j];
      if (c === "\\") { const x = t[++j] || ""; o += dq && /["\\$`\n]/.test(x) ? (x === "\n" ? "" : x) : c + x; continue; }
      const p = t[j + 1] === "(" && (c === "$" || !dq && (c === "<" || c === ">"));
      if (!p && c !== "`") { o += c; continue; }
      const s = j + (p ? 2 : 1); const e = s45End(t, s, p ? ")" : "`", p ? s45Paren(t, s) : "`"); const x = t.slice(s, e < 0 ? t.length : e);
      sub(p ? x : x.replace(dq ? /\\([`\\$"])/g : /\\([`\\$])/g, "$1"));
      if (here && !p && x.includes('\\"')) sub(x.replace(/\\([`\\$])/g, "$1"));
      if (e < 0) return o + t.slice(j);
      o += t.slice(j, e + 1); j = e;
    }
    return o;
  };
  const patterns = () => {
    pat = false; const re = /(?:\s|#.*)*/y; re.lastIndex = i; re.test(src); const j = re.lastIndex;
    if (/^esac(?![\w-])/.test(src.slice(j, j + 5))) { i = j; return; }
    const s = src[j] === "(" ? j + 1 : j; const e = seek(s, ")", "w", "case");
    if (e < 0) { cases.length = 0; return; }
    cur = cases[cases.length - 1]; cur.redirs.push(src.slice(s, e)); flat(src.slice(s, e), false); cur = null; i = e + 1;
  };
  const endWord = () => {
    if (w === null) return;
    if (!cur) newCmd();
    if (redir) {
      if (redir === "in") cur.inRedir = true; else if (redir === "hstr") cur.hstr = w; else if (redir === "here" || redir === "here-") { pend.push({ c: cur, d: w, dash: redir === "here-", exp: s45Exp(src.slice(at, i)) }); cur.here = ""; }
      if (redir === "in" || redir === "out") cur.redirs.push(w, src.slice(at, i).replace(/["'`]/g, " "));
      redir = null;
    } else {
      const raw = src.slice(at, i); const r = cur.raws; cur.ws.push(w); r.push(raw);
      if (raw === "in" && r[r.length - 3] === "case" && s45Lead(r, r.length - 3)) { cases.push(cur); cur = null; pat = true; }
      else if (raw === "esac" && r.length === 1) cases.pop();
    }
    w = null;
  };
  const endCmd = (pipe) => { endWord(); cur = null; fedNext = pipe; };
  const add = (s) => { if (w === null) at = i; w = (w || "") + s; };
  const sub = (t) => { if (!cur) newCmd(); cur.subs.push(t); };
  while (i < n) {
    if (pat && !pend.length) { patterns(); continue; }
    const c = src[i];
    if (c === "\\") { if (src[i + 1] !== "\n") add(src[i + 1] || ""); i += 2; continue; }
    if (c === "$" && src[i + 1] === '"') { i++; continue; }
    if (c === "$" && src[i + 1] === "'") { let j = i + 2; while (j < n && src[j] !== "'") j += src[j] === "\\" ? 2 : 1; if (j >= n) sub(src.slice(i + 2)); add(src.slice(i + 2, j).replace(/\\n/g, "\n").replace(/\\(['"\\])/g, "$1")); i = j + 1; continue; }
    if (c === "'" || c === '"') {
      const e = c === "'" ? src.indexOf("'", i + 1) : seek(i + 1, c, c); const t = src.slice(i + 1, e < 0 ? n : e);
      if (e < 0) sub(t);
      add(c === "'" ? t : flat(t, true)); i = e < 0 ? n : e + 1; continue;
    }
    if (c === "`" || (c === "$" || c === "<" || c === ">") && src[i + 1] === "(") {
      const s = i + (c === "`" ? 1 : 2); const e = seek(s, c === "`" ? c : ")", c === "`" ? c : s45Paren(src, s)); const t = src.slice(s, e < 0 ? n : e);
      sub(c === "`" ? t.replace(/\\([`\\$])/g, "$1") : t); if (c === ">") cur.procOut.push(t);
      add(src.slice(i, e < 0 ? n : e + 1)); i = e < 0 ? n : e + 1; continue;
    }
    if (c === "$" && src[i + 1] === "{") {
      const e = seek(i + 2, "}", "w"); if (e < 0) { add(c); i++; continue; }
      flat(src.slice(i + 2, e), true); add(src.slice(i, e + 1)); i = e + 1; continue;
    }
    if (c === "(" && w !== null && w.endsWith("=") && /^[A-Za-z_]\w*(\[[^\]]*\])?\+?=$/.test(w)) {       // an array body: words, no commands
      const e = seek(i + 1, ")", "c"); const t = src.slice(i + 1, e < 0 ? n : e);
      if (e < 0) sub(t); else flat(t, false);
      add(src.slice(i, e < 0 ? n : e + 1)); i = e < 0 ? n : e + 1; continue;
    }
    if (c === "[" && w === null && /^\[\[\s$/.test(src.slice(i, i + 3)) && (!cur || s45Lead(cur.raws))) {   // `|`, `<`, `(` are operators in it
      const e = seek(i + 2, "]]", "w");
      if (e >= 0) { if (!cur) newCmd(); const t = src.slice(i + 2, e); flat(t, false); for (const x of ["[[", t, "]]"]) { cur.ws.push(x); cur.raws.push(x); } i = e + 2; continue; }
    }
    if (w === null && c === "#") { const e = src.indexOf("\n", i); i = e < 0 ? n : e; continue; }
    if (c === " " || c === "\t") { endWord(); i++; continue; }
    if (c === "\n") {
      endWord(); if (cur) endCmd(false);                               // after `|` no command has begun: the pipe goes on
      i++;
      for (const p of pend.splice(0)) {
        const body = []; const text = []; let found = false;                // as written, and with its lines joined
        while (i < n && !found) {
          const { line, next } = s45Line(src, i, p.exp);
          found = (p.dash ? line.replace(/^\t+/, "") : line) === p.d;
          if (!found) { body.push(src.slice(i, src[next - 1] === "\n" ? next - 1 : next)); text.push(line); }
          i = next;
        }
        p.c.here = body.join("\n");
        if (!found) p.c.subs.push(p.c.here);
        if (p.exp) { cur = p.c; flat(text.join("\n"), true, true); cur = null; }      // read like the text of "…"
      }
      continue;
    }
    if (c === ";" && cases.length) { const m = /^;(;&?|&|\|)/.exec(src.slice(i, i + 3)); if (m) { endCmd(false); i += m[0].length; pat = cases.length > 0; continue; } }
    if (c === "|") { if (src[i + 1] === "|") { endCmd(false); i += 2; } else { endCmd(true); i += src[i + 1] === "&" ? 2 : 1; } continue; }
    if (c === "&" && src[i + 1] === ">") { endWord(); redir = "out"; i += src[i + 2] === ">" ? 3 : 2; continue; }
    if (c === "&" || c === ";") { endCmd(false); i += src[i + 1] === c ? 2 : 1; continue; }
    if ((c === "(" || (c === "{" && /\s/.test(src[i + 1] || ""))) && w === null && (!cur || s45Lead(cur.raws))) {
      const e = c === "(" ? seek(i + 1, ")", s45Paren(src, i + 1)) : seek(i + 1, "}", "c");
      if (!cur) newCmd(); if (cur.group !== null) sub(cur.group);
      cur.group = src.slice(i + 1, e < 0 ? n : e); i = e < 0 ? n : e + 1; continue;
    }
    if (c === "<" || c === ">") {
      let fd = null; if (w !== null && /^\d+$/.test(w)) { fd = w; w = null; }
      endWord();
      const op = /^(<<<|<<-|<<|<&|<>|<|>>|>&|>\||>)/.exec(src.slice(i, i + 3))[1]; i += op.length;
      if (op === "<<<") redir = "hstr"; else if (op === "<<-") redir = "here-"; else if (op === "<<") redir = "here";
      else if (op[0] === "<" && (fd === null || fd === "0")) redir = "in"; else redir = "out";
      if (op.endsWith("&") && src[i] === "-") { redir = null; i++; }                    // a closed descriptor takes no target
      continue;
    }
    add(c); i++;
  }
  endWord();
  return cmds;
}
// string literals of an inline program (§7.1): code holds the rest with \x01<n>\x02 per literal; interpolation regions are code
// clean: the second reading, where comments, JS regex literals and Python """…""" are what the language says they are
function s45Scan(P, lang, clean) {
  const lits = []; let code = ""; let i = 0; let noRe = 0;             // no regex literal starts before noRe (none ends on that line)
  const word = new RegExp((lang === "js" || lang === "php" ? "\\/\\/.*|\\/\\*[\\s\\S]*?(?:\\*\\/|$)" : "#.*") + (lang === "php" ? "|#.*" : ""), "y");
  const comment = () => {
    if (!clean || P[i] !== "#" && P[i] !== "/") return 0;
    if (P[i] === "#" && lang === "perl" && /[\w$\\]/.test(P[i - 1] || "")) return 0;           // Perl `$#a`, `s#a#b#`
    word.lastIndex = i; if (word.test(P)) return word.lastIndex - i;
    if (lang !== "js" || P[i] !== "/" || i < noRe) return 0;
    if (!/(?:^|[(,=:[!&|?{};+\-*%<>~^\n]|\b(?:return|typeof|case|in|of|do|else|void|delete|throw|await|yield))\s*$/.test(P.slice(Math.max(0, i - 16), i))) return 0;
    const re = /\/(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^[\\\/\n])+\/\w*/y; re.lastIndex = i;
    if (re.test(P)) return re.lastIndex - i;
    const e = P.indexOf("\n", i); noRe = e < 0 ? P.length : e; return 0;
  };
  const region = (body, at) => { let d = 0; for (let k = at; k < body.length; k++) { if (body[k] === "{") d++; else if (body[k] === "}" && --d === 0) return k; } return body.length; };
  while (i < P.length) {
    const ch = P[i]; let q = null; let proc = false; let open = ch;
    const gap = comment(); if (gap) { code += " "; i += gap; continue; }
    const tri = clean && lang === "py" && (ch === "'" || ch === '"') && P[i + 1] === ch && P[i + 2] === ch;
    if (ch === "'" || ch === '"' || ch === "`") { q = ch; proc = ch === "`" && lang !== "js"; }
    else if ((lang === "perl" || lang === "ruby") && /^(qx|%x)[^\w\s]/.test(P.slice(i, i + 3)) && !/[\w$.]/.test(P[i - 1] || "")) {
      open = P[i + 2]; q = { "(": ")", "[": "]", "{": "}", "<": ">" }[open] || open; proc = true; i += 2;
    }
    if (q === null) { code += ch; i++; continue; }
    const at = i + (tri ? 3 : 1);
    let j = at; while (j < P.length && (P[j] !== q || tri && !(P[j + 1] === q && P[j + 2] === q))) { if (P[j] === "\\") j++; j++; }
    const body = P.slice(at, j); let interp = false;
    const fstr = lang === "py" && /(^|[^\w])([fF][rR]?|[rR][fF])$/.test(P.slice(Math.max(0, i - 3), i));
    const dq = open === '"' || proc;
    for (let k = 0; k < body.length; k++) {
      let s = -1;
      if (lang === "js" && q === "`" && body.startsWith("${", k)) s = k + 1;
      else if (fstr && body[k] === "{") { if (body[k + 1] === "{") { k++; continue; } s = k; }
      else if (lang === "ruby" && dq && body.startsWith("#{", k)) s = k + 1;
      else if ((lang === "perl" || lang === "php") && dq && (body.startsWith("${", k) || body.startsWith("@{", k))) s = k + 1;
      else if ((lang === "perl" || lang === "php") && dq && /^\$[A-Za-z_]/.test(body.slice(k, k + 2))) { interp = true; code += " " + /^\$\w+/.exec(body.slice(k))[0] + " "; continue; }
      if (s < 0) continue;
      const e = region(body, s); interp = true; code += " " + body.slice(s + 1, e) + " "; k = e;
    }
    lits.push({ q, t: body, proc, interp }); code += "\x01" + (lits.length - 1) + "\x02"; i = j + (tri ? 3 : 1);
  }
  return { code, lits };
}
const S45_L = "\\x01(\\d+)\\x02";
const s45Call = (code, tok) => new RegExp("(?<![A-Za-z0-9_.$])" + tok.replace(/\./g, "\\.") + "\\s*\\(").test(code);
// one inline program: R-1, R-2, R-3 (inline), R-5; both readings, union of hits
function s45Prog(text, lang, inside, fedOther, hits) {
  const P = text.replace(/[\x01\x02]/g, " "); const a = s45Scan(P, lang, false); const b = s45Scan(P, lang, true);
  s45Read(P, a, lang, inside, fedOther, hits);
  if (b.code !== a.code || b.lits.length !== a.lits.length) s45Read(P, b, lang, inside, fedOther, hits);
}
function s45Read(P, { code, lits }, lang, inside, fedOther, hits) {
  const lit = (n) => lits[+n];
  const toScript = (t) => /\.(m?js|cjs|ts|py|sh)$/i.test(t) || /(^|\/)harness\/bin\//i.test(t);
  for (const l of lits) {
    if (s45Seg(l.t, "harness") && toScript(l.t)) hits.add(1);
    if (s45Words(l.t).some((x) => S45_STEMS.includes(x))) hits.add(1);
    if (l.t.split("/").some((x) => x.toLowerCase() === ".agency")) hits.add(5);
  }
  if (/(^|[\/\s'"`])\.agency(?=$|[\/\s'"`])/i.test(P)) hits.add(5);
  if (s45Words(P).some((x) => S45_PTY.includes(x))) hits.add(3);
  if ([...code.matchAll(new RegExp("(?<![A-Za-z0-9_.$])(?:process|os)\\.chdir\\s*\\(\\s*" + S45_L, "g"))].some((m) => s45Seg(lit(m[1]).t, "harness"))) inside = true;
  // `import … from '<lit>'`: the search stops at the next `import`, so many of them on one line stay linear
  const FROM = "import(?![\\w(]|\\s*\\()(?:(?!(?<![\\w$])import(?![\\w$]))[^;\\n])*?\\bfrom\\s*" + S45_L;
  const loads = [...code.matchAll(new RegExp("(?:(?<![A-Za-z0-9_.$])(?:require|import)|(?<![A-Za-z0-9_$])createRequire)\\s*\\(\\s*" + S45_L + "|(?<![A-Za-z0-9_.$])import\\s*" + S45_L + "|(?<![A-Za-z0-9_.$])" + FROM, "g"))]
    .map((m) => lit(m[1] || m[2] || m[3]).t);
  for (const t of loads) { if (s45Seg(t, "harness")) hits.add(1); if (inside && /^\.\.?(\/|$)/.test(t)) hits.add(1); }
  if (lang === "js") {
    const ok = new RegExp("^(?:(?:require|import)\\s*\\(\\s*" + S45_L + "\\s*\\)|import\\s*" + S45_L + "|" + FROM + ")");
    for (const m of code.matchAll(/(?<![A-Za-z0-9_-])(require|module|import)(?![A-Za-z0-9_-])/g)) {
      const mm = m[1] === "module" ? null : ok.exec(code.slice(m.index));
      const l = mm && lit(mm[1] || mm[2] || mm[3] || mm[4]);
      if (!l || l.q === "`" || !/^[A-Za-z0-9@._\/:-]+$/.test(l.t)) hits.add(2);
    }
    if (new RegExp("(?<![A-Za-z0-9_$])createRequire\\s*\\((?!\\s*" + S45_L + "\\s*\\))").test(code)) hits.add(2);
    if (s45Call(code, "eval") || s45Call(code, "Function") || /(?<![A-Za-z0-9_$])(_load|_compile|mainModule)(?![A-Za-z0-9_$])/.test(code) || loads.some((t) => t === "vm" || t === "node:vm")) hits.add(2);
  }
  if (lang === "py" && (["exec", "eval", "compile", "importlib.import_module"].some((t) => s45Call(code, t)) || /(?<![A-Za-z0-9_])__import__|(?<![A-Za-z0-9_.$])importlib\.util\.spec_from_|(?<![A-Za-z0-9_-])runpy(?![A-Za-z0-9_-])/.test(code))) hits.add(2);
  // process calls (R-2): the command argument must be string literals only, and nothing else may point at a harness, shell or prompt
  const PROC = /(?<![A-Za-z0-9_$])(?:child_process|execSync|execFileSync|spawnSync|spawn|Worker|subprocess)(?![A-Za-z0-9_])|(?<![A-Za-z0-9_.$])(?:(?:fork|system|popen|passthru|proc_open|shell_exec|pcntl_exec)(?=\s*\()|os\.(?:system|popen|exec\w*|spawn\w*)|Deno\.(?:run|Command))(?![A-Za-z0-9_])/g;
  const calls = [...code.matchAll(PROC)];
  if (lang === "perl" || lang === "ruby") calls.push(...code.matchAll(/(?<![A-Za-z0-9_.$])(?:exec|system)(?=\s*\(|\s+\x01)/g));
  if (lang === "php") calls.push(...code.matchAll(/(?<![A-Za-z0-9_.$>:])exec(?=\s*\()/g));      // fold F-2
  const litCalls = lits.filter((l) => l.proc);
  const childLit = loads.filter((t) => /^(node:)?child_process$/.test(t));
  const childReq = [...code.matchAll(new RegExp("(?<![A-Za-z0-9_.$])require\\s*\\(\\s*" + S45_L + "\\s*\\)", "g"))].filter((m) => /^(node:)?child_process$/.test(lit(m[1]).t));
  if (!calls.length && !litCalls.length && !childLit.length) return;
  const named = s45Words(P).some((x) => x === "harness" || S45_STEMS.includes(x))
    || lits.some((l) => s45Words(l.t).some((x) => S45_SHELLS.has(x) || S45_DRIVERS.has(x) || S45_RUNNERS.has(x)));
  const argAt = (k) => {                                            // the first argument from index k (after `(`): only literals?
    let d = 0; let some = false;                                     // stops at the first other character: linear over all calls
    for (; k < code.length; k++) {
      const c = code[k];
      if (c === "\x01") { const e = code.indexOf("\x02", k); if (lit(code.slice(k + 1, e)).interp) return false; some = true; k = e; }
      else if (c === "[") { d++; some = true; }
      else if (c === "]" && d > 0) d--;
      else if (d === 0 && /[\]),;}\n]/.test(c)) break;
      else if (!/[\s,]/.test(c)) return false;
    }
    return some;
  };
  let bad = named || fedOther || litCalls.some((l) => l.interp);
  const after = (end) => {
    const rest = code.slice(end);
    let m = /^\s*\(/.exec(rest); if (m) return argAt(end + m[0].length);
    m = new RegExp("^\\s+" + S45_L).exec(rest); if (m) return !lit(m[1]).interp;
    m = new RegExp("^\\s*\\.\\s*\\w+\\s*\\(").exec(rest); if (m) return argAt(end + m[0].length);
    return false;
  };
  // a Python `import subprocess` line holds no command: the later `subprocess.<name>(` does; an alias or `from` import has none (fail closed)
  const plainAt = new Set();
  if (lang === "py") for (const m of code.matchAll(/(?:^|[;\n])[^\S\n]*import[^\S\n]+([\w., \t]+)(?=[;\n]|$)/g)) {
    let k = m.index + m[0].length - m[1].length;
    for (const x of m[1].split(",")) { if (!/^\s*[\w.]+\s*$/.test(x)) break; if (x.trim() === "subprocess") plainAt.add(k + x.indexOf("s")); k += x.length + 1; }
  }
  const plain = (m) => plainAt.has(m.index);
  if (calls.some((m) => !plain(m) && !after(m.index + m[0].length)) || (calls.length > 0 && calls.every(plain))) bad = true;
  if (childLit.length !== childReq.length || childReq.some((m) => !after(m.index + m[0].length))) bad = true;
  if (bad) hits.add(2);
}
// R-6 stem word: the path base name is a guarded stem, or could expand to one. One pass over the word, then a bit set over the
// short candidate, so the cost is linear in the word.
const S45_CANDS = S45_STEMS.flatMap((s) => [s, s + ".js"]);
const S45_ANY = 1; const S45_EXP = 2; const S45_ONE = 3;
function s45Glob(t) {
  const open = []; const close = new Map();
  for (let i = 0; i < t.length; i++) if (t[i] === "(") open.push(i); else if (t[i] === ")" && open.length) close.set(open.pop(), i);
  const lastBrace = t.lastIndexOf("}"); const lastBracket = t.lastIndexOf("]");
  let part = []; let last = [];
  for (let i = 0; i < t.length;) {
    const c = t[i];
    if (c === "\\") { if (i + 1 < t.length) part.push(t[i + 1]); i += 2; continue; }
    if (c === "(") { const e = close.get(i); if (e === undefined) { i++; continue; } if (e > i + 1) part.push(S45_ANY); i = e + 1; continue; }
    if (c === ")") { i++; continue; }
    if (c === "$") {
      let j = i + 1; while (t[j] === "(" && !close.has(j)) j++;
      if (close.has(j)) j = close.get(j) + 1;
      else if (t[j] === "{" && lastBrace > j) j = t.indexOf("}", j) + 1;
      else { const re = /\w+|[@*#?$!-]/y; re.lastIndex = j; if (re.test(t)) j = re.lastIndex; }
      part.push(j > i + 1 ? S45_EXP : "$"); i = j; continue;
    }
    if (c === "`") { const e = t.indexOf("`", i + 1); if (e > 0) { part.push(S45_EXP); i = e + 1; } else i++; continue; }
    if (c === "*") part.push(S45_ANY);
    else if (c === "?") part.push(S45_ONE);
    else if (c === "[" && lastBracket > i + 1) { const e = t.indexOf("]", i + 2); part.push(S45_ONE); i = e + 1; continue; }
    else if (c === "{") {
      let k = i + 1; while (k < t.length && t[k] !== "{" && t[k] !== "}") k++;
      if (t[k] === "}" && /,|\.\./.test(t.slice(i + 1, k))) { part.push(S45_ANY); i = k + 1; continue; }
      part.push(c);
    } else if (c === "/") { if (part.length) last = part; part = []; }
    else part.push(c);
    i++;
  }
  if (part.length) last = part;
  // §7.1: an expansion is any text only beside literal text; with wildcards or nothing beside it, it adds nothing
  if (!last.some((x) => typeof x === "string")) last = last.filter((x) => x !== S45_EXP);
  return S45_CANDS.some((cand) => {
    const full = (2 << cand.length) - 1; let reach = 1;
    for (const tok of last) {
      if (tok === S45_ANY || tok === S45_EXP) reach = full & ~((reach & -reach) - 1);
      else if (tok === S45_ONE) reach = (reach << 1) & full;
      else { let next = 0; for (let i = 0; i < cand.length; i++) if (reach >> i & 1 && cand[i] === tok) next |= 2 << i; reach = next; }
      if (!reach) return false;
    }
    return (reach >> cand.length & 1) === 1;
  });
}
const s45Bare = (x) => { let a = 0; let b = x.length; while (a < b && "\"'`".includes(x[a])) a++; while (b > a && "\"'`".includes(x[b - 1])) b--; return x.slice(a, b); };
const s45Stem = (text) => text.toLowerCase().split(/[\s|&;<>]+/).some((x) => {
  const t = s45Bare(s45Bare(x).replace(/^(--[\w-]+=|[a-z_]\w*\+?=)/, ""));
  return t !== "" && s45Glob(t);
});
// R-6 (a): is the word that xargs, parallel or find -exec starts an interpreter, a shell, the replace string or not plain text?
function s45Launch(ws, ci, run) {
  if (!run.launched) return false;
  const x = ci < 0 || ws[ci] === ";" || ws[ci] === "+" ? undefined : ws[ci];
  if (x === undefined) return !!run.further;                          // nothing left after a further runner: the replace string
  if (!run.repl) {
    run.repl = new Set();
    ws.forEach((w, j) => { const m = /^-[0optrx]*[IJ]([\s\S]*)$/.exec(w) || /^(?:-i|--replace=)([\s\S]+)$/.exec(w); if (m) run.repl.add(m[1] || ws[j + 1]); });
  }
  return run.repl.has(x) || INTERP.test(s45b(x)) || S45_SHELLS.has(s45b(x)) || !/^[A-Za-z0-9_.\/-]+$/.test(x);
}
// a pipe or `<` feed of while, until, for, select, if and case reaches the commands up to the closing word: c.body
function s45Bodies(cmds) {
  const open = []; const all = [];
  for (const c of cmds) {
    for (const x of c.raws) {
      if (/^(while|until|for|select|if|case)$/.test(x)) { const o = { fed: c.fed, up: open[open.length - 1] }; open.push(o); all.push(o); if (/^[fsc]/.test(x)) break; }
      else if (/^(done|fi|esac)$/.test(x)) { const o = open.pop(); if (o && c.inRedir) o.fed = true; } else if (!LEX_RESERVED.has(x)) break;
    }
    c.in = open[open.length - 1];
  }
  for (const o of all) if (o.up && o.up.fed) o.fed = true;               // outer ones come first
  for (const c of cmds) c.body = !!(c.in && c.in.fed);
}
// every `-exec` of one find is a command of its own
function s45Split(c) {
  const ci = s45Cmd(c.ws); const fi = c.ws.findIndex((x, j) => j < ci && s45b(x) === "find");
  const ex = []; if (fi >= 0) for (let j = fi + 1; j < c.ws.length; j++) if (S45_EXEC.test(c.ws[j])) ex.push(j);
  if (ex.length < 2) return [c];
  return ex.map((x, q) => Object.assign({}, c, q ? { ws: ["find", ...c.ws.slice(x, ex[q + 1])], subs: [], procOut: [], base: c, off: x - 1 } : { ws: c.ws.slice(0, ex[1]), base: c }));
}
// one view of a command line; ctx = { cwd, inside, fedAll, body }. fedAll: a pipe or `<` feeds the whole view; body: it feeds a loop, `if` or
// `case` around it, so only a shell or interpreter without a program of its own reads it (`while read f; do sh -n "$f"; done < list` does not)
function s45View(src, ctx, depth, hits) {
  if (depth > 3) return;
  const nest = (ctx.nest || 0) + 1; if (nest > 30) { hits.add(4); return; }
  // the rest of unbalanced text is reached on several ways: read it once
  const key = [depth, ctx.inside, !!ctx.fedAll, !!ctx.body, hits.preload.length, ctx.cwd, src].join("\0"); if (hits.seen.has(key)) return; hits.seen.add(key);
  const all = s45Lex(src); let cwd = ctx.cwd; let lost = ctx.inside && !s45Inside(cwd); let inside = ctx.inside;
  s45Bodies(all); const cmds = all.flatMap(s45Split);
  for (let k = 0; k < cmds.length; k++) {
    const c = cmds[k]; const fed = c.fed || c.inRedir || ctx.fedAll; const body = c.body || ctx.body; const base = c.base || c;
    for (const s of c.subs) s45View(s, { cwd, inside, fedAll: false, nest }, depth, hits);
    for (const s of c.procOut) { const pc = s45Lex(s).find((x) => x.ws.length); const pi = pc ? s45Cmd(pc.ws) : -1; if (pi >= 0 && S45_SHELLS.has(s45b(pc.ws[pi]))) hits.add(4); }
    if (c.group !== null) { s45View(c.group, { cwd, inside, fedAll: fed, body, nest }, depth, hits); continue; }
    const ws = c.ws; const run = {}; const one = s45Cmd(ws, run); if (s45Launch(ws, one, run)) hits.r6.feed = true;
    const two = { maybe: [] }; const c2 = s45Cmd(ws, two);              // the other reading of an unlisted long runner option
    const cands = new Set([one]); if (two.maybe.length) for (const j of [c2, ...two.maybe]) { cands.add(j); if (s45Launch(ws, j, two)) hits.r6.feed = true; }
    const sure = cands.size === 1; const skip = (j) => { if (sure) base.skip.add(j + (c.off || 0)); };      // a word judged elsewhere, or inline program text
    for (const r of [run, two]) {
      if (r.text !== undefined && ws[r.text] !== undefined) { if (depth < 3) skip(r.text); s45View(ws[r.text], { cwd, inside, fedAll: fed, body }, depth + 1, hits); }
      if (r.watch !== undefined) s45View(ws.slice(r.watch).join(" "), { cwd, inside, fedAll: false }, depth + 1, hits);
    }
    // NODE_OPTIONS set by an earlier command of the text is a preload of the next JS interpreter
    if (one < 0 || /^(export|declare|typeset|readonly|local)$/.test(ws[one])) for (const x of ws) { const m = /^NODE_OPTIONS\+?=([\s\S]*)$/.exec(x); if (m) hits.preload.push(m[1]); }
    for (const ci of cands) {                                           // body not indented again, to keep the diff readable
    if (ci < 0) continue;
    const b = s45b(ws[ci]); const args = ws.slice(ci + 1);
    if (b === "cd" || b === "pushd") {
      const t = args.find((x) => !/^-./.test(x));
      if (t === undefined || /[$`*?[~{]/.test(t) || t === "-") lost = true;
      else { cwd = path.resolve(cwd, t); if (t.startsWith("/")) lost = false; if (cwd.length > 4096) { cwd = "/"; lost = true; } }      // longer than PATH_MAX: cannot be resolved
      inside = lost || s45Inside(cwd);
      continue;
    }
    if (b === "eval") { if (depth < 3) args.forEach((_, j) => skip(ci + 1 + j)); s45View(args.join(" "), { cwd, inside, fedAll: fed }, depth + 1, hits); continue; }
    if (b === "zmodload" && args.some((x) => /zpty/i.test(x))) hits.add(3);
    if (S45_DRIVERS.has(b)) { hits.add(3); continue; }
    if (S45_SHELLS.has(b) || b === "source" || b === ".") {
      let j = 0; let payload = false;
      if (S45_SHELLS.has(b)) for (; j < args.length; j++) {
        const a = args[j];
        if (a === "--") { j++; break; }
        if (/^--/.test(a)) { if (a.slice(2).toLowerCase().replace(/_/g, "") === "interactive") hits.add(4); if (/^--(rcfile|init-file)$/.test(a)) j++; continue; }
        if (!/^[-+][A-Za-z]+$/.test(a)) break;
        if (a[0] === "-" && a.includes("i")) hits.add(4);
        if (a.includes("c")) payload = true;
        if (/[oO]$/.test(a)) { if (/o$/.test(a) && (args[j + 1] || "").toLowerCase().replace(/_/g, "") === "interactive") hits.add(4); j++; }
      }
      const op = args[j];
      const own = c.here !== null ? c.here : c.hstr;
      if (own !== null) { if (depth < 3 && sure) base.noHere = true; s45View(own, { cwd, inside, fedAll: false }, depth + 1, hits); }
      else if (fed || body && !payload && op === undefined) hits.add(4);
      if (payload) { if (op !== undefined) { if (depth < 3) skip(ci + 1 + j); s45View(op, { cwd, inside, fedAll: false }, depth + 1, hits); } continue; }
      if (c.here === null && op !== undefined && /^(-|\/dev\/stdin|\/dev\/fd\/\d+|\/proc\/[^/]+\/fd\/\d+|<\([\s\S]*)$/.test(op)) hits.add(4);
      continue;
    }
    if (!INTERP.test(b)) continue;
    const lang = /^(node(js)?|bun|deno|tsx|ts-node)$/.test(b) ? "js" : /^python/.test(b) ? "py" : b;
    const progs = []; const pre = lang === "js" ? hits.preload.splice(0) : []; let script = null; let own = false; let evalSub = false;
    for (const x of ws.slice(0, ci)) { const m = /^NODE_OPTIONS=([\s\S]*)$/.exec(x); if (m) pre.push(m[1]); }
    const prog = (text, j) => { progs.push(text); skip(ci + 1 + j); };
    for (let j = 0; j < args.length; j++) {
      const a = args[j];
      if (!a.startsWith("-") && b === "deno" && a === "eval" && !evalSub) { evalSub = true; continue; }
      // the word after an unlisted option: its value in one reading, the script (or the `deno eval` text) in the other
      if (evalSub && !a.startsWith("-")) prog(a, j);
      const opt = args[j - 1] || "";
      if (!a.startsWith("-") && (/^--[^=]+$/.test(opt) && !S45_BOOL.test(opt) || S45_SOFT[lang] && S45_SOFT[lang].test(opt))) continue;
      const eq = /^--(eval|print)=([\s\S]*)$/.exec(a); if (eq) { prog(eq[2], j); continue; }
      const peq = /^--(require|import|loader|experimental-loader)=([\s\S]*)$/.exec(a); if (peq) { pre.push(peq[2]); continue; }
      // fold F-1: the program or the preload name attached to its flag
      const at = S45_ATTACHED[lang];
      const load = at && at.pre && at.pre.exec(a); if (load) { pre.push(load[1]); if (lang === "py") { script = a; break; } continue; }
      const code = at && !(lang === "js" && /^-[a-zA-Z]+$/.test(a)) && at.code.exec(a); if (code) { prog(code[1], j); if (lang === "py") break; continue; }
      if ((CODE_FLAG.test(a) || /^-[a-zA-Z]*E$/.test(a) && lang !== "py" || (lang === "php" && a === "-r"))) { if (args[j + 1] !== undefined) { prog(args[j + 1], j + 1); j++; } if (lang === "py") break; continue; }
      if (lang === "py" && a === "-m") { if (args[j + 1] !== undefined) pre.push(args[j + 1]); script = a; break; }
      if ((lang === "py" ? /^-[WX]$/ : lang === "js" ? /^(-C|--conditions|--input-type|--title|--env-file)$/ : /^-[IC]$/).test(a)) { j++; continue; }
      if (MOD_FLAG.test(a)) { if (args[j + 1] !== undefined) pre.push(args[++j]); continue; }
      if (a.startsWith("-") && a !== "-") continue;
      script = a; break;
    }
    // R-6 (b): the program comes from a pipe or a redirect
    if ((fed || body) && !progs.length && (script === null || /^(-|\/dev\/stdin|\/dev\/fd\/\d+|\/proc\/[^/]+\/fd\/\d+)$/.test(script))) hits.r6.feed = true;
    if (!progs.length && (script === null || script === "-")) {
      const prev = cmds[k - 1];
      // behind xargs or parallel the text feeds the launcher, not the interpreter: its words stay stem words
      if (c.here !== null) { progs.push(c.here); own = true; if (!run.launched && sure) base.noHere = true; }
      else if (c.hstr !== null) { progs.push(c.hstr); own = true; if (!run.launched && sure) base.noHere = true; }
      else if (c.fed && prev && prev.group === null && ["echo", "printf"].includes(s45b(prev.ws[0] || "")) && !prev.ws.some((x) => /[$`]/.test(x))) {
        progs.push(prev.ws.slice(1).join(" ")); own = true;
        if (!run.launched && sure) prev.ws.forEach((_, j) => { if (j) (prev.base || prev).skip.add(j + (prev.off || 0)); });
      }
    }
    for (const v of pre) {
      if ((s45Seg(v, "harness") && /\.(m?js|cjs|ts|py|sh)(\s|$)|harness\/bin\//i.test(v)) || s45Words(v).some((x) => S45_STEMS.includes(x))) hits.add(1);
      if (s45Words(v).some((x) => S45_PTY.includes(x))) hits.add(3);                        // fold F-1: a preload is inline program text
      if (v.split("/").some((x) => x.toLowerCase() === ".agency")) hits.add(5);
    }
    for (const p of progs) s45Prog(p, lang, inside, (c.fed || c.inRedir || ctx.fedAll) && !own, hits);
    }
  }
  // R-6: every other shell word of this view, both readings; heredoc and here-string text that is no program; find -regex operands
  for (const c of all) {
    const find = c.ws.some((x) => s45b(x) === "find");
    c.ws.forEach((x, j) => {
      if (!c.skip.has(j)) hits.r6.words.push(x, c.raws[j].replace(/["'`]/g, " "));
      if (find && /^-i?regex$/.test(x) && j + 1 < c.ws.length) hits.r6.regex = true;
    });
    for (const x of c.redirs) hits.r6.words.push(x);
    if (!c.noHere) for (const x of [c.here, c.hstr]) if (x !== null) hits.r6.words.push(x);
  }
}
function s45Hits(full, cwd) {
  const hits = new Set(); hits.r6 = { feed: false, regex: false, words: [] }; hits.seen = new Set(); hits.preload = [];
  s45View(full, { cwd, inside: s45Inside(cwd), fedAll: false }, 0, hits);
  if (hits.r6.feed && (hits.r6.regex || hits.r6.words.some(s45Stem))) hits.add(6);
  return hits;
}

function bashBranch(ev) {
  if (REPAIR_SHAPE.test(String((ev.tool_input && ev.tool_input.command) || ""))) process.exit(0);
  const full = String((ev.tool_input && ev.tool_input.command) || "").replace(/[\x01\x02]/g, "\x03");
  const cwd = ev.cwd || process.cwd();
  const cleaned = strip(full);
  const noHeredoc = full.replace(HEREDOC, " ");

  // Decision collector (Ruling R-16): every rule records, one decision is emitted at the end (deny > ask > none).
  const found = [];
  const note = (d, why) => { if (!found.some((x) => x.d === d && x.why === why)) found.push({ d, why }); };
  const envelope = (why) => note("ask", why);                    // envelope and raw-view asks: every permission mode, as before
  const refuse = (why) => note("deny", why);
  // Permission-mode rule (§7.7), applied here without the policy module to the signing, key, installer and repair asks.
  const mode = ev.permission_mode;
  const modeAsks = mode === undefined || mode === null || ASK_MODES.includes(mode);
  const pathless = (why) => {
    if (modeAsks) return note("ask", why);
    const shown = String(mode).replace(/[^\x20-\x7e]/g, "?").slice(0, 40);
    refuse("this command needs the CEO's dialog, but permission mode '" + shown + "' is not proven to show it. Ask the CEO to switch to default mode or run the command in his own terminal (no hook runs there).");
  };

  if (!policy) pathless("yol politikası (policy.js) yüklenemedi (" + quote(policyError.message) + "): yazma hedefleri denetlenemiyor. Yalnız onarım komutuna izin verin.");

  const home = process.env.HOME || process.env.USERPROFILE || "";
  const expand = (o) => (o.quoted || !home ? o.text : o.text === "~" ? home : o.text.startsWith("~/") ? path.join(home, o.text.slice(2)) : o.text);
  const segs = parseSegments(full);

  // --- signing and key commands (§7.5) ---------------------------------------------------------
  const judged = new Set();
  for (const sg of segs) {
    if (sg.script !== "approve.sh") continue;
    const texts = sg.args.map((o) => o.text);
    const preview = texts.includes("--preview"); const ei = texts.indexOf("--expect");
    if (!preview && ei < 0) continue;                                            // the generic signing ask below (Ruling R-2)
    judged.add(sg);
    if (SIGNING_REST.test(sg.raw)) pathless(SIGNING_WHY);
    if (preview && ei >= 0) { refuse("use either --preview or --expect"); continue; }
    if (preview) continue;                                                       // reads no key: no opinion for this segment
    const want = sg.args[ei + 1];
    const wsArgs = sg.args.filter((o, j) => j !== ei && j !== ei + 1 && !o.text.startsWith("-"));
    let dialog = null;
    if (policy && want && want.literal && wsArgs.length === 1 && wsArgs[0].literal && wsArgs[0].text !== "") {
      try {
        const wsRoot = path.resolve(cwd, expand(wsArgs[0]));
        const dir = path.join(wsRoot, "specs", "active");
        const names = fs.readdirSync(dir).filter((f) => f.endsWith(".md") && !f.startsWith("."));
        if (names.length === 1) {
          const buf = fs.readFileSync(path.join(dir, names[0]));                 // one read: sha12 and header from the same bytes
          const sha12 = require("crypto").createHash("sha256").update(buf).digest("hex").slice(0, 12);
          const h = policy.parseHeader(buf.toString("utf8"));
          if (sha12 === want.text && !h.errors.length) {
            // Entry kinds from the policy (Ruling R-23), as the preview prints them: enforcement entries apart, a locked
            // entry denies like an unequal sha12 (§7.5). An entry never reaches the dialog outside printable ASCII (S-05).
            const kinds = policy.unlockKinds(h.unlocks, wsRoot, policy.context({ cwd: wsRoot }, { mode: "host", env: process.env, harnessDir: __dirname }));
            const entry = (s) => { const q = JSON.stringify(String(s)).replace(/[^\x20-\x7e]/g, (ch) => "\\u" + ch.charCodeAt(0).toString(16).padStart(4, "0")); return q.length > 200 ? q.slice(0, 199) + "…" : q; };
            if (!kinds.locked.length) {
              dialog = "CEO imzası: " + quote("specs/active/" + names[0]) + " · sha " + sha12 + " · Unlocks: " + (kinds.other.length ? kinds.other.map(entry).join(", ") : "yok")
                + (kinds.enforcement.length ? " · Zorlama dosyalarını açar: " + kinds.enforcement.map(entry).join(", ") : "") + ". Bu penceredeki onay, imzanın kendisidir.";
            }
          }
        }
      } catch { dialog = null; }
    }
    if (dialog) pathless(dialog); else refuse(PREVIEW_FIRST);
  }
  if (judged.size === 0) { if (SIGNING.test(noHeredoc)) pathless(SIGNING_WHY); }
  else if (SIGNING.test(segs.filter((sg) => !judged.has(sg)).map((sg) => sg.raw).join("\n"))) pathless(SIGNING_WHY);
  // spec 0043 REQ-8: a quoted `sign*` or `keygen` subcommand, a quoted script path, and the path `.../approval` without `.js` (slash required)
  // S-01: \xNN escapes decoded and quote, backslash and $ characters dropped first; `node approval` (no slash, no .js) counts too
  if (/(?:approval\.js|\/approval|\bnode\s+approval)\s+(?:sign|keygen)/.test(noHeredoc.replace(/\\x([0-9a-fA-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16))).replace(/["'\\$]/g, ""))) pathless(SIGNING_WHY);
  // heredoc bodies are data (a script or a message), not arguments: only the command line itself can carry the flag
  // spec 0011 REQ-3: the rest of a heredoc's own line is command text; git accepts --no-veri and --no-verif as --no-verify
  const envText = full.replace(HEREDOC_LINE, (_, w, rest) => " " + rest + " ");
  // spec 0032 (S-16): a command with a heredoc is read with the line ends joined before and after the body is dropped
  const heredocLine = (s) => s.replace(HEREDOC_LINE, (_, w, rest) => " " + rest + " ");
  const joinedTexts = [...new Set([heredocLine(joinLines(full)), joinLines(envText)])];
  if ([envText, ...joinedTexts].some((x) => /--no-veri(?:fy?)?\b/.test(x) && /\bgit\b/.test(x))) refuse("--no-verify yasak: kancaları ve CI'ı atlatmak anayasaya aykırı.");

  // --- installers (§7.4, REQ-22) ---------------------------------------------------------------
  for (const sg of segs) {
    const name = INSTALLERS.has(sg.cmd) ? sg.cmd : INSTALLERS.has(sg.script) ? sg.script : null;
    if (name) pathless("kurulum betiği (" + name + "): betik içinden <cfg> bağlantılarını veya başka bir projenin .claude/settings.json dosyasını yazar.");
  }

  // --- raw view (rows 1-2 only): writes to the enforcement files through the shell, today's test on the raw word text ---
  for (const seg of segments(noHeredoc.replace(/["'`]/g, " "))) {
    const t = tokens(seg); const cmd = baseCmd(t);
    const writes = FILE_WRITERS.has(cmd) || (cmd === "sed" && t.some((a) => /^(-[a-zA-Z]*i|--in-place)/.test(a))) || (cmd === "perl" && t.some((a) => /^-[a-zA-Z]*i/.test(a)));
    if (writes && t.slice(1).some((a) => ENFORCEMENT.test(a))) envelope("zorlama katmanı dosyasını değiştirme.");
    for (const m of seg.matchAll(/>>?\s*(\S+)/g)) if (ENFORCEMENT.test(m[1])) envelope("zorlama katmanı dosyasına yönlendirme.");
  }

  // --- strip view: writer targets go to the shared policy (§7.4, REQ-21, REQ-22) -------------------
  if (policy) {
    let ctx = null;
    const context = () => ctx || (ctx = policy.context(ev, { mode: "host", env: process.env, harnessDir: __dirname }));
    const record = (abs) => {
      const r = policy.decide({ kind: "bash", target: abs, event: ev }, context());
      if (r.decision === "ask") note("ask", r.reason);
      else if (r.decision === "deny") refuse(r.reason || "no decision for this path (fail closed)");
    };
    // A write target with a literal text gets the policy's decision. Any other operand of a writer, and a non-literal
    // target, counts only when its text taken as a literal path falls in rows 1-2 (Ruling R-7, REQ-23).
    const judge = (o, isTarget) => {
      if (o.text === "" || DEVICE.test(o.text)) return;
      const abs = path.resolve(cwd, expand(o));
      if (isTarget && o.literal) return record(abs);
      let c;
      // A path alias that names no location (EALIAS: volfs, /.nofollow, /.resolve) could be any file, rows 1-2 included: refused, as a target is.
      try { c = policy.classify(abs, context()); } catch (e) { if (e instanceof policy.ResolveError) return e.code === "EALIAS" ? record(abs) : undefined; throw e; }
      if (c.row === 1 || c.row === 2) record(abs);
    };
    for (const sg of segs) {
      for (const r of sg.redirects) judge(r, true);
      const wr = writerOperands(sg.cmd, sg.ops);
      if (!wr) continue;
      for (const o of wr.targets) judge(o, true);
      for (const o of wr.operands) if (!wr.targets.includes(o)) judge(o, false);
    }
  }

  // --- envelope rules -----------------------------------------------------------------------------
  // Commands that run other commands hide intent: scan the raw text too.
  // spec 0032 (S-24): tested on quotes paired left to right as well
  const lexed = shLex(full, true);
  const opaque = /\b(?:bash|sh|zsh)\s+(?:-\w+\s+)*-\w*c\b|\beval\b|\bxargs\b|\$\(|`/.test(cleaned) || lexed.sub || runsText(lexed.segs);
  // First view: strip() with a memory, so the value of a git directory option can be read back from its quotes.
  // The raw view drops quote and substitution characters so a command wrapped in quotes still splits into tokens.
  const map = stripMap(full, HEREDOC_LINE, true);                                 // spec 0011 R-1: the heredoc's own line stays
  const views = opaque ? [map.s, full.replace(/["'`()]/g, " ").replace(/\$\s/g, " ")] : [map.s];

  // spec 0042 fix round 5 (S-13): zsh reads `(`, `|` and `#` inside a word as pattern syntax (`agen(c)y.js`, `agen(cy|q).js`,
  // `agen(c|)y.js`, `lint.js(:s/lint/agenX/:s/X/cy/)`, `(#q...)`, `(e:...:)`), so such a word can turn into any file name. For every
  // agent and every command: an unquoted `(` glued to a word, a group glued to a word after it, or `(#` is refused, at every level a
  // shell reads the text again (quoted text in a pipeline that runs a shell, eval, trap...; command substitutions; heredoc bodies).
  // So are the commands and shell flags that widen globbing: setopt, unsetopt, emulate, set -o/+o <glob option>, options[...],
  // a shell with -o/+o/-O (or a zsh option letter outside c f i l x e v u n s) or a long option naming a glob option. Fail closed.
  const reread = [];                                                              // fix round 6 (S-15c): text a shell reads again
  {
    const RE_SHELLS = new Set(["sh", "bash", "zsh", "dash", "ksh", "mksh", "yash", "csh", "tcsh", "fish", "ash", "rbash", "pdksh", "oksh", "posh"]);
    const REPARSE = new Set([...RE_SHELLS, "eval", "source", ".", "trap", "alias", "fc", "sched", "watch", "su", "runuser", "parallel", "tmux", "screen", "expect"]);
    const OPT_CMDS = new Set(["setopt", "unsetopt", "emulate"]);
    const PREFIX = new Set(["builtin", "command", "exec", "noglob", "nocorrect", "sudo", "doas", "env", "time", "nice", "nohup", "eval",
      "then", "do", "else", "elif", "if", "while", "until", "!", "{", "xargs"]);
    const READERS = new Set(["grep", "egrep", "fgrep", "rg", "ag", "ack", "echo", "printf", "which", "type", "whereis", "man", "ls", "cat", "head", "tail", "wc", "git", "file", "stat"]);
    const GLOB_OPT = /glob|qual|subst|ksh|extended|magic|equals|brace|emul/i;
    // an unquoted `(` glued to the word before it, or a `)` glued to the word after it whose `(` (paired backwards, locally) does not
    // open a substitution (`$(`, `<(`, `>(`); a `(` after a space, an operator, `(`, `$`, `<`, `>` or `name=` opens a substitution,
    // subshell, arithmetic, array or group; `name()` followed by a space, `{`, an operator or the end is a function. Escaped
    // parentheses are literal here (a shell that reads the text again is checked on its unescaped form by the caller).
    const parenDyn = (s) => {
      if (/\(#/.test(s)) return true;
      const esc = (i) => { let n = 0; for (let j = i - 1; j >= 0 && s[j] === "\\"; j--) n++; return n % 2 === 1; };
      for (let i = 0; i < s.length; i++) {
        const c = s[i];
        if ((c !== "(" && c !== ")") || esc(i)) continue;
        if (c === "(") {
          const p = i === 0 ? " " : s[i - 1];
          if (s[i + 1] === ")" && /[\w.-]/.test(p) && (i + 2 >= s.length || /[\s{;&|]/.test(s[i + 2]))) { i++; continue; }
          if (/[\s(;&|`$<>]/.test(p)) continue;
          if (p === "=" && /^[A-Za-z_]\w*(\[[^\]]*\])?\+?=$/.test(/(\S*)$/.exec(s.slice(0, i))[1])) continue;   // fix round 6: a bare `=(` is zsh process substitution (QA-R4-02)
          return true;
        }
        if (i + 1 >= s.length || /[\s;&|)<>`]/.test(s[i + 1])) continue;
        let d = 1; let j = i - 1;
        for (; j >= 0; j--) {
          if ((s[j] !== "(" && s[j] !== ")") || esc(j)) continue;
          d += s[j] === ")" ? 1 : -1;
          if (d === 0) break;
        }
        if (j > 0 && /[$<>]/.test(s[j - 1])) continue;
        return true;
      }
      return false;
    };
    const wordText = (x, q) => x.replace(MARK, (_, n) => q[+n].text);
    const optHit = (seg, q) => {
      const ws = seg.split(/\s+/).filter(Boolean).map((x) => wordText(x, q).replace(/^[({!]+/, ""));
      if (ws.some((x) => /^options\[/.test(x))) return true;
      let i = 0;
      while (i < ws.length && (ws[i] === "" || /^[A-Za-z_]\w*\+?=/.test(ws[i]) || PREFIX.has(ws[i]) || ws[i].startsWith("-"))) i++;
      const cmd = i < ws.length ? path.basename(ws[i]) : "";
      if (OPT_CMDS.has(cmd)) return true;
      if (cmd === "set" && ws.slice(i + 1).some((x, j, a) => /^[-+][A-Za-z]*o$/.test(x) && GLOB_OPT.test(a[j + 1] || ""))) return true;
      if (READERS.has(cmd)) return false;
      for (let j = 0; j < ws.length; j++) {
        const b = path.basename(ws[j]);
        if (!RE_SHELLS.has(b)) continue;
        for (let k = j + 1; k < ws.length && /^[-+]/.test(ws[k]); k++) {
          const f = ws[k];
          if (/^--./.test(f)) { if (GLOB_OPT.test(f)) return true; continue; }
          if (/^[-+][A-Za-z]*o$/.test(f)) { if (GLOB_OPT.test(ws[k + 1] || "")) return true; k++; continue; }
          if (b === "zsh" && /^[-+][A-Za-z]*[^-+cfilxevunso]/.test(f)) return true;
        }
      }
      return false;
    };
    // `$(...)` and backquote bodies of a text (heredoc bodies kept whole), as the shell runs them
    const HD = /<<-?\s*(['"]?)(\w+)['"]?[^\n]*\n((?:[\s\S]*?\n)?)[ \t]*\2(?=\s|$)/g;
    const subsOf = (text) => {
      const hd = [];
      const t = text.replace(HD, (x) => { hd.push(x); return "\x04" + (hd.length - 1) + "\x05"; });
      const back = (x) => x.replace(/\x04(\d+)\x05/g, (_, n) => hd[+n]);
      const out = [];
      for (let i = 0; i < t.length; i++) {
        const c = t[i];
        if (c === "\\") { i++; continue; }
        if (c === "`") { const e = t.indexOf("`", i + 1); out.push(back(t.slice(i + 1, e < 0 ? t.length : e))); if (e < 0) break; i = e; continue; }
        if (c === "$" && t[i + 1] === "(") {
          let d = 0; let j = i + 1; let sq = false;
          for (; j < t.length; j++) {
            const x = t[j];
            if (sq) { if (x === "'") sq = false; continue; }
            if (x === "\\") { j++; continue; }
            if (x === "'") { sq = true; continue; }
            if (x === "(") d++; else if (x === ")" && --d === 0) break;
          }
          out.push(back(t.slice(i + 2, j))); i = j;
        }
      }
      return out;
    };
    // fix round 6 (QA-R4-01, S-16): a simple command re-reads text when its command word (after assignments, PREFIX words and
    // options; quotes removed, so `'zsh' -c`, `env -S 'zsh -c ..'` and `alias.x='!zsh ..'` count) is a shell, eval, `.`/`source`,
    // `script`, vi/vim/nvim/ex, or `env -S`/`--split-string`; or, unless the command is a pure reader, when a later word is a
    // shell or another re-reading command (`.` and `source` only in command position). Each `$(`, `(` and backquote starts a new
    // simple command.
    const TRIG_ANY = new Set([...REPARSE].filter((x) => x !== "." && x !== "source"));
    const EDITORS = new Set(["vi", "vim", "nvim", "ex", "view", "rvim", "gvim"]);
    const firstOf = (x) => path.basename((x.replace(/^[({!$"'`]+/, "").replace(/^[\w.-]+=!?/, "").split(/\s+/)[0] || "").replace(/^[({!$"'`]+/, ""));
    const cmdTrig = (sg, q) => {
      const raw = sg.split(/\s+/).filter(Boolean).map((x) => wordText(x, q).replace(/^[({!]+/, ""));
      let i = 0; let env = false;
      while (i < raw.length && (raw[i] === "" || /^[A-Za-z_]\w*\+?=/.test(raw[i]) || PREFIX.has(raw[i]) || raw[i].startsWith("-"))) {
        if (path.basename(raw[i]) === "env") env = true;
        if (REPARSE.has(raw[i])) return true;                                         // `eval` is a PREFIX word too
        if (env && /^(-[A-Za-z]*S|--split-string)/.test(raw[i])) return true;
        i++;
      }
      const cmd = i < raw.length ? firstOf(raw[i]) : "";
      if (REPARSE.has(cmd) || EDITORS.has(cmd) || cmd === "script") return true;
      if (cmd === "env" && raw.some((x) => /^(-[A-Za-z]*S|--split-string)/.test(x))) return true;
      if (READERS.has(cmd) && !(cmd === "git" && raw.includes("-c") && raw.some((x) => /alias\.|=!/.test(x)))) return false;
      return raw.slice(i + 1).some((x) => TRIG_ANY.has(firstOf(x)));
    };
    const segTrig = (sg, q) => sg.split(/\$\(|[<>]\(|[()`]/).some((x) => cmdTrig(x, q));
    const textTrig = (s) => { const mm = stripMap(s, HEREDOC_LINE, true); return mm.s.split(/&&|\|\||;|\n|\|/).some((x) => segTrig(x, mm.q)); };
    const zshScan = (text, depth) => {
      if (depth > 6) return true;
      const m = stripMap(text, HEREDOC_LINE, true);
      if (parenDyn(m.s)) return true;
      let anyTrig = false;
      for (const p of m.s.split(/&&|\|\||;|\n/)) {
        for (const sg of p.split("|")) if (optHit(sg, m.q)) return true;
        const trig = p.split("|").some((sg) => segTrig(sg, m.q));
        if (!trig) {
          for (const mm of p.matchAll(/\x01(\d+)\x02/g)) { const e = m.q[+mm[1]]; if (e.k === "d") for (const b of subsOf(e.text)) if (zshScan(b, depth + 1)) return true; }
          continue;
        }
        anyTrig = true;
        // the shell or eval reads the words again after quote removal: `eval node agen\(c\)y.js`, `zsh -c $'..\x28..'`
        if (parenDyn(p.replace(/\\(.)/g, "$1"))) return true;
        for (const mm of p.matchAll(/\x01(\d+)\x02/g)) {
          const e = m.q[+mm[1]];
          if (p[mm.index - 1] === "$" && e.text.includes("\\")) return true;
          reread.push(e.text);
          if (zshScan(e.text, depth + 1)) return true;
        }
      }
      // a heredoc body is read again only when its own command (the words before `<<` back to a separator, plus a pipe on the
      // rest of its line) re-reads text, or it sits in a substitution of a command that does (`eval "$(cat <<E ..)"`)
      for (const h of text.matchAll(HD)) {
        const before = text.slice(0, h.index);
        const st0 = Math.max(...["\n", ";", "&", "|", "(", "`"].map((c) => before.lastIndexOf(c)));
        const owner = before.slice(st0 + 1);
        const rest = h[0].split("\n")[0].replace(/^<<-?\s*(['"]?)\w+\1/, "");
        const inSub = st0 >= 0 && (before[st0] === "`" || (before[st0] === "(" && before[st0 - 1] === "$"));
        if (textTrig(owner) || (/\|/.test(rest) && textTrig(rest.slice(rest.indexOf("|") + 1))) || (anyTrig && inSub)) { reread.push(h[3]); if (zshScan(h[3], depth + 1)) return true; }
        else if (h[1] === "") for (const b of subsOf(h[3])) if (zshScan(b, depth + 1)) return true;
      }
      return false;
    };
    if (zshScan(full, 0)) refuse("zsh desen/niteleyici sözdizimi (kelimeye bitişik `(`, kelimeye yapışık grup, `(#`) veya glob seçeneğini genişleten komut (setopt, unsetopt, emulate, set -o, kabuk -o/+o/-O) reddedildi (S-13, fail closed).");
  }

  // Read-only git lookups: `git` from PATH, no hooks, no fsmonitor, 5 s each and one 10 s deadline per guard call (spec 0032 §7.4 Push 6).
  // `pre`: the -C / --git-dir / --work-tree options of the judged command (REQ-34). rc -1 = not run, killed or late. Output never reaches a reason.
  const asked = new Map(); let deadline = 0;
  const qgit = (pre, copts, args, dir) => {
    const key = JSON.stringify([pre, copts, args, dir || cwd]);
    if (asked.has(key)) return asked.get(key);
    if (!deadline) deadline = Date.now() + 10000;
    const left = deadline - Date.now(); let r = { rc: -1, out: "", late: true };
    if (left > 0) {
      try { r = { rc: 0, out: execFileSync("git", [...pre, ...copts, "-c", "core.fsmonitor=false", "-c", "core.hooksPath=/dev/null", ...args], { cwd: dir || cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: Math.min(5000, left), killSignal: "SIGKILL" }).trim() }; }
      catch (e) { r = { rc: typeof e.status === "number" ? e.status : -1, out: "", late: !!(e.killed || e.signal || e.code === "ETIMEDOUT") }; }
    }
    asked.set(key, r); return r;
  };
  const branchOf = (pre) => { const r = qgit(pre, [], ["symbolic-ref", "--short", "HEAD"]); return r.rc === 0 ? r.out : null; };

  // spec 0011: effective branch within one call (REQ-4, §7.2), destination lookups (REQ-5, §7.3)
  let st = { b: null, touched: false };
  let foreign = 0;                                                                    // > 0: inside `git submodule foreach`, a push goes to another repository (REQ-12)
  const SAME = {};
  const LIT_BRANCH = /^[\w.\/+-]+$/;
  const PUSH_DEST_KEY = /^(push\.|remote\.pushdefault$|remote\..+\.push$|branch\.)/i;
  const afterSwitch = (a) => {
    let T = a.map((x) => x.text);
    const lit = (x) => !!x && x.literal && LIT_BRANCH.test(x.text) && !x.text.startsWith("-");
    const di = T.indexOf("--");
    if (di >= 0 && di === T.length - 1) { a = a.slice(0, di); T = T.slice(0, di); }   // `--` with no path after it: a branch switch, not a path checkout
    else if (di >= 0) { const before = T.slice(0, di); return before.length <= 1 && before.every((x) => !x.startsWith("-")) ? SAME : null; }
    const OKOPT = new Set(["-f", "--force", "-q", "--quiet", "-m", "--merge"]);
    const rest = a.filter((x) => !OKOPT.has(x.text));
    if (rest.length && ["-b", "-c", "-B", "-C", "--orphan"].includes(rest[0].text)) return lit(rest[1]) ? rest[1].text : null;
    if (rest.length === 1 && lit(rest[0])) return rest[0].text;
    return null;
  };
  const real = (p) => { try { return fs.realpathSync(p); } catch { return path.resolve(p); } };
  const ADDRESS = "bu projenin origin'i dışında bir depoya push (dış mesaj).";
  const TESTWHY = "test dalına doğrudan push; yol dev -> test PR'ıdır.";
  const READWHY = "push komutu kesin okunamadı (seçenek, dizin ya da -c anahtarı).";
  const RUNWHY = "push hedefi çalışma anında oluşuyor, okunamadı (fail closed).";
  const onTest = (b) => b !== null && !PROTECTED.includes(refDst(b)) && PUSH_PROTECTED.includes(refDst(b));   // a destination only the push rules protect
  const FAIL = "push hedefi yapılandırmadan okunamadı (fail closed).";
  // A relative address names another place in another folder, so equal text proves nothing there.
  const FIXED_URL = /^(\/|~|[\w+.-]+:\/\/|[^\/]+:)/;

  // pre: the words before the git word; a: the words after it; g.bad: the reader met something it cannot judge for a push.
  const gitRules = (pre, a, g) => {
    // global options before the subcommand (REQ-34)
    const look = []; const keys = []; const copts = []; let dirUnknown = false; let odd = g.bad; let k = 0;
    while (k < a.length && a[k].t.startsWith("-")) {
      const t = a[k].t; const eq = t.indexOf("=");
      const name = t.startsWith("--") && eq > 0 ? t.slice(0, eq) : t;
      if (GIT_VALUE_OPTS.has(name)) {
        let val = null;
        if (name !== t) { const v = t.slice(eq + 1); val = { text: v, literal: litWord(a[k]), quoted: a[k].q || !v.startsWith("~"), split: a[k].split }; }
        else { k++; if (k < a.length) val = { text: a[k].t, literal: litWord(a[k]), quoted: !a[k].tilde, split: a[k].split }; }
        if (val && !val.quoted && !/^~(\/|$)/.test(val.text)) val.literal = false;                // ~user
        if (val && val.split || name === "--exec-path" || name === "--attr-source") odd = true;
        if (name === "-C" || name === "--git-dir" || name === "--work-tree") {
          if (!val || !val.literal || val.text === "") dirUnknown = true;
          else if (name === "-C") look.push("-C", expand(val)); else look.push(name + "=" + expand(val));
        } else if ((name === "-c" || name === "--config-env") && val) {
          keys.push(val.text.split("=")[0]);
          if (name === "-c") copts.push("-c", val.text); else copts.push("--config-env=" + val.text);
        }
      } else if (!GIT_FLAGS.has(t)) odd = true;
      k++;
    }
    const sub = a[k] && a[k].t; const args = a.slice(k + 1); const T = args.map((x) => x.t);
    if (pre.some((x) => GIT_ENV.test(x.t))) envelope("git ortam değişkeni geçersiz kılma.");
    if (keys.some((key) => GIT_CONFIG_KEY.test(key))) envelope(GIT_CONFIG_WHY);
    // the branch of the directory the options name; several -C combine as git combines them
    const br = sub === "merge" || sub === "commit" ? (dirUnknown ? null : branchOf(look)) : null;
    if (sub === "checkout" || sub === "switch") {
      const r = dirUnknown || look.length ? null : afterSwitch(args.map((x) => ({ text: x.t, literal: litWord(x) })));
      if (r !== SAME) { st.b = r; st.touched = true; }
    }
    if (sub === "push") {
      let hit = false; const pe = (why) => { hit = true; envelope(why); };
      const p = readArgs(args, PUSH_ARGS); const has = (...n) => p.opts.some((o) => n.includes(o.n));
      const refs = p.ops.slice(1); const specs = refs.map((x) => x.t);               // [remote, refspec...], without redirects and option values
      const cluster = (x) => /^-[A-Za-z]{2,}$/.test(x) && /[fd]/.test(x);            // -uf, -fu, -df (REQ-37)
      const force = has("-f", "--force", "--force-with-lease", "--delete", "-d", "--mirror", "--prune") || p.raw.some(cluster) || specs.some((r) => r.startsWith("+"));
      const emptySource = specs.some((r) => /^\+?:./.test(r));                       // `:x` deletes the remote branch
      const byHead = specs.some((r) => /^\+?(HEAD|@)$/.test(r));                     // judged by the current branch, as a bare push
      const toProtected = specs.some((r) => PROTECTED.includes(refDst(r)));
      const toTest = specs.some((r) => onTest(r));
      const bare = specs.length === 0;
      const toBranch = (b) => b === null || PUSH_PROTECTED.includes(refDst(b));
      const pbr = dirUnknown || (look.length && st.touched) ? null : look.length || !st.touched ? branchOf(look) : st.b;   // REQ-4: branch after an earlier switch
      const repo = p.opts.filter((o) => o.n === "--repo" && o.v).pop();
      const remote = p.ops[0] || (repo && repo.v) || null;                           // git: the operand wins over --repo
      if (foreign) pe(ADDRESS);                                                      // each submodule's own origin (spec 0034 §7.3)
      // spec 0016 AC-30: the desk branch is the CEO's to publish; ask in default, refused in auto
      if (refs.some((x) => deskRefspec(x.t, x.dyn)) || ((bare || byHead) && pbr === "agency/desk")) { hit = true; pathless("masa dalı agency/desk push'u (dış mesaj)."); }
      if (force || emptySource) pe("force/silme push'u geri alınamaz.");
      if (toProtected) pe("korumalı dala (main) push.");
      if (toTest) pe(TESTWHY);
      if (specs.some((r) => /^\+?:$/.test(r))) pe("eşleşen tüm dalların push'u (:): korumalı dal da güncellenebilir.");
      if (keys.some((key) => PUSH_DEST_KEY.test(key))) pe("korumalı dala (main) push.");          // REQ-6
      if (has("--all", "--branches")) pe("tüm dalların push'u: korumalı dal da güncellenebilir.");
      if (has("--tags", "--follow-tags")) pe("etiket yayını (sürüm).");
      if (bare && toBranch(pbr)) pe(onTest(pbr) ? TESTWHY : "hedef belirtilmemiş push ve geçerli dal main veya bilinmiyor.");
      if (byHead && toBranch(pbr)) pe(onTest(pbr) ? TESTWHY : "HEAD push'u ve geçerli dal main veya bilinmiyor.");
      // spec 0032 §7.4 Push 1, 2, 4, 5: what cannot be read asks
      if (refs.some((x) => !litWord(x))) pe(RUNWHY);
      if (p.unknown || odd || p.opts.some((o) => o.v && o.v.split) || pre.some((x) => path.basename(x.t) === "xargs")) pe(READWHY);
      if (dirUnknown) pe(READWHY);
      if (keys.some((key) => !PUSH_KEYS.has(key.toLowerCase()))) pe(READWHY);
      if (remote && !litWord(remote)) pe(RUNWHY);
      else if (remote && remote.t !== "origin") pe(ADDRESS);
      if (!hit && !remote) {                                                          // Push 2: git's own order for a push without a remote word
        let name = null;
        for (const key of ["branch." + pbr + ".pushRemote", "remote.pushDefault", "branch." + pbr + ".remote"]) {
          const r = qgit(look, copts, ["config", "--get", key]);
          if (r.rc === 0) { name = r.out; break; }
          if (r.rc !== 1) { pe(FAIL); break; }
        }
        if (!hit && name === null) {
          const r = qgit(look, copts, ["remote"]); const all = r.out.split("\n").filter(Boolean);
          if (r.rc !== 0) pe(FAIL); else name = all.length === 1 ? all[0] : "origin";
        }
        if (!hit && name !== "origin") pe(ADDRESS);
      }
      const root = process.env.CLAUDE_PROJECT_DIR || cwd;
      if (!hit && (look.length || real(root) !== real(cwd))) {                        // Push 3: the same push address as the project root
        const url = ["remote", "get-url", "--push", "--all", "origin"];
        const x = qgit(look, [], url); const y = x.rc === 0 || x.rc === 2 ? qgit([], [], url, root) : x;
        const read = (r) => r.rc === 0 || r.rc === 2;
        if (!read(x) || !read(y)) pe(FAIL);                                           // a lookup failed or was late, on either side
        else if (x.rc !== y.rc) pe(ADDRESS);                                          // origin on one side only
        else if (x.rc === 0) {
          if (x.out === "" || y.out === "") pe(FAIL);
          else if (x.out !== y.out) pe(ADDRESS);
          else if (!x.out.split("\n").every((u) => FIXED_URL.test(u))) pe(FAIL);      // equal but relative: names another place in another folder
        }
      }
      // REQ-5, §7.3: a push without a destination of its own is resolved from git configuration by read-only lookups
      if (!hit && specs.some((r) => !r.includes(":")) || !hit && bare) {
        const l2 = qgit(look, copts, ["config", "--get-regexp", "^remote\\..*\\.push$"]);
        if (l2.rc === 0) {
          for (const ln of l2.out.split("\n")) {
            const v = ln.slice(ln.indexOf(" ") + 1).trim();
            if (v.startsWith("+") || v.includes("*") || v === ":" || PROTECTED.includes(refDst(v))) pe("yapılandırılmış push hedefi korumalı dal, çoklu veya zorlamalı.");
            else if (onTest(v)) pe(TESTWHY);
          }
        } else if (l2.rc !== 1) pe(FAIL);
        if (!hit && bare) {
          const l1 = qgit(look, copts, ["config", "--get", "push.default"]);
          let pd = null;
          if (l1.rc === 0) pd = l1.out.toLowerCase(); else if (l1.rc !== 1) pe(FAIL);
          if (!hit && pd !== null && !["simple", "current", "upstream", "tracking", "nothing"].includes(pd)) pe("push.default=" + pd + ": birden çok dal veya bilinmeyen hedef.");
          if (!hit) {
            const l3 = qgit(look, copts, ["rev-parse", "--symbolic-full-name", pbr + "@{push}"]);
            if (l3.rc === -1) pe(FAIL);
            else if (l3.rc === 0 && l3.out) { if (PROTECTED.some((p) => l3.out === p || l3.out.endsWith("/" + p))) pe("push hedefi korumalı dal (@{push})."); else if (l3.out === "refs/remotes/origin/test") pe(TESTWHY); }
            else if (pd !== null && pd !== "simple" && pd !== "current") pe("push hedefi çözülemedi (push.default=" + pd + ").");
          }
        }
      }
      if (!hit && deadline && Date.now() > deadline) pe(FAIL);                        // Push 6: the shared deadline has passed
    }
    if (sub === "config") {
      // the key rule of spec 0004, also for reads; then: every call that is not a plain read writes, and asks (spec 0032 §7.4)
      if (args.some((x) => GIT_CONFIG_KEY.test(x.blank))) envelope(GIT_CONFIG_WHY);
      const c = readArgs(args, CONFIG_ARGS); const only = (set) => c.opts.every((o) => set.includes(o.n)); const op = c.ops;
      const split = op.some((x) => x.split);
      const action = c.opts.some((o) => CONFIG_GET.includes(o.n)) || (op.length > 0 && !op[0].dyn && ["get", "list"].includes(op[0].t));
      const reads = !c.unknown && !c.opts.some((o) => CONFIG_WRITE.includes(o.n) || (o.v && o.v.split))
        && (action || (op.length === 1 && !split && op[0].t.includes(".") && only(CONFIG_SHOW)));
      const key = op.length > 1 && ["set", "unset"].includes(op[0].t) ? op[1] : op[0];
      const harmless = !c.unknown && key && litWord(key) && !split && /^user\.(name|email)$/i.test(key.t) && only(["--global", "--local", "--worktree", "--replace-all"]);   // S-21
      if (!reads && !harmless) envelope("git yapılandırmasına yazma.");
    }
    if (sub === "remote") {
      const op = readArgs(args, REMOTE_ARGS).ops;
      const named = args.some((x) => x.t === "origin" || !litWord(x));
      if (op.length && (op[0].dyn || op[0].t === "set-url" || (["add", "rename", "remove", "rm"].includes(op[0].t) && named))) envelope(args.some((x) => x.t === "origin") ? "origin adresini değiştirme." : "git remote: uzak depo adresini değiştirme.");
    }
    if (sub === "merge" && (br === null || isProtected(br))) envelope("main dalına birleştirme.");
    if (sub === "commit" && br !== null && isProtected(br)) envelope("doğrudan main dalına commit.");
    if (sub === "commit" && (dirUnknown || (br === null && qgit(look, [], ["symbolic-ref", "--short", "HEAD"]).late))) envelope("commit: hedef dizin okunamadı, dal doğrulanamadı.");
    if (sub === "reset" && T.includes("--hard")) envelope("git reset --hard geri alınamaz.");
    if (sub === "clean" && T.some((x) => /^-[a-z]*f/.test(x))) envelope("git clean -f geri alınamaz.");
    if (sub === "rebase") envelope("geçmişi yeniden yazmak.");
    if (sub === "branch" && T.some((x) => x === "-D" || x === "--delete" && T.includes("--force"))) envelope("dal silme.");
    if (sub === "tag" || sub === "update-ref") envelope("etiket/ref değiştirme (sürüm yayını).");
  };
  // `gh api` (spec 0032 §7.4): a method other than GET or HEAD, fields without a method (an implicit POST) or an unknown option asks.
  // inText: the words come from `$(...)`, `bash -c` or `eval`, where a graphql call always asks.
  const apiAsk = (args, inText) => {
    const p = readArgs(args, GH_API_ARGS); const vals = (...n) => p.opts.filter((o) => n.includes(o.n)).map((o) => o.v);
    if (p.unknown) return true;
    const methods = vals("-X", "--method"); const fields = vals(...GH_FIELDS); const input = vals("--input").length > 0;
    const is = (m, re) => litWord(m) && re.test(m.t);
    if (inText && p.ops.some((x) => x.t === "graphql")) return true;
    if (!inText && p.ops.length && p.ops[0].t === "graphql" && fields.length && methods.every((m) => is(m, /^POST$/i))) {
      return input || fields.some((f) => !litWord(f) || /^[^=]*=@/.test(f.t) || /mutation/i.test(f.t));
    }
    if (methods.length) return !methods.every((m) => is(m, /^(GET|HEAD)$/i));
    return fields.length > 0 || input;
  };
  // 0 = no opinion, 1 = asks, 2 = asks and no method was named (the text adds the hint)
  const apiWrites = (args, inText) => apiAsk(args, inText) ? (readArgs(args, GH_API_ARGS).opts.some((o) => o.n === "-X" || o.n === "--method") ? 1 : 2) : 0;
  const merges = new Map();                                                           // one pair of `gh` lookups per PR and guard call
  const ghRules = (all, inText) => {
    // `-R`/`--repo` and its value stand wherever they like: the rules below read the words without them (REQ-15)
    // A short cluster is read letter by letter: `R` is the option (value: the rest of the word, without a leading `=`, else the next word);
    // a letter that takes a value (t b F A) ends the cluster, its rest is that value (S-40).
    const words = []; const prw = []; let repo = null;      // prw: the words as the PR argument sees them (a missing -R value stays in)
    for (let j = 0; j < all.length; j++) {
      const t = all[j].t; let k = -1;
      const drop = () => { const v = all[j + 1]; if (v && litWord(v) && v.t.startsWith("-")) prw.push(v); };
      if (/^-[A-Za-z]/.test(t)) { for (let x = 1; x < t.length && /[A-Za-z]/.test(t[x]); x++) { if (t[x] === "R") { k = x; break; } if ("tbFA".includes(t[x])) break; } }
      if (t === "--repo") { repo = { w: all[j + 1] || null }; drop(); j++; }
      else if (t.startsWith("--repo=")) repo = { w: Object.assign({}, all[j], { t: t.slice(7) }) };
      else if (k > 0 && k === t.length - 1) { repo = { w: all[j + 1] || null }; drop(); j++; }
      else if (k > 0) repo = { w: Object.assign({}, all[j], { t: t.slice(k + 1).replace(/^=/, "") }) };
      else { words.push(all[j]); prw.push(all[j]); }
    }
    const apiAt = all.length && all[0].t.startsWith("-") ? all.findIndex((x) => x.t === "api") : all.length && all[0].t === "api" ? 0 : -1;
    const api = apiAt >= 0 ? apiWrites(all.filter((_, j) => j !== apiAt), inText) : 0;
    if (api) envelope("GitHub API yazma/silme çağrısı." + (api === 2 ? " Okuma ise -X GET ekleyin." : ""));
    // Subcommand (spec 0034 §7.2, REQ-6): a word that starts with `-` is skipped; a word right after an option without `=` is tried and,
    // unless it is a guarded subcommand, skipped; the first word that follows no such option is the subcommand. `a` is then group + subcommand + rest.
    const ghSub = (w, names) => {
      let opt = false;
      for (let j = 1; j < w.length; j++) {
        if (w[j].startsWith("-")) { opt = !w[j].includes("="); continue; }
        if (names.includes(w[j])) return j;
        if (!opt) return -1;
        opt = false;
      }
      return -1;
    };
    const GH_GUARDED = new Map([["pr", ["merge"]], ["repo", ["delete", "archive", "rename", "edit", "transfer", "create", "fork"]], ["issue", ["delete"]], ["workflow", ["run"]]]);
    const a0 = words.map((x) => x.t); const si = GH_GUARDED.has(a0[0]) ? ghSub(a0, GH_GUARDED.get(a0[0])) : -1;
    const a = si > 1 ? [a0[0]].concat(a0.slice(si)) : a0;
    if (a[0] === "pr" && a[1] === "merge") {
      // PR argument (spec 0034 §7.2): the first operand after `merge`, never the value of an option that takes one (S-47, S-59)
      let target; const pa = prw.map((x) => x.t); const pg = pa.indexOf("pr"); const ps = ghSub(pa.slice(pg), ["merge"]); const rest = pa.slice(pg + (ps > 0 ? ps : 1) + 1);
      for (let j = 0; j < rest.length; j++) {
        const x = rest[j];
        if (x.startsWith("--")) { if (/^--(subject|body|body-file|author-email|match-head-commit)$/.test(x)) j++; continue; }
        if (x.startsWith("-")) {
          let v = -1; for (let y = 1; y < x.length && /[A-Za-z]/.test(x[y]); y++) if ("tbFA".includes(x[y])) { v = y; break; }
          if (v === x.length - 1 && v > 0) j++;
          continue;
        }
        target = x; break;
      }
      // GH_REPO= is read as -R <value> (an option wins); GH_HOST= asks and is looked up only as `github.com`; a bare earlier assignment only asks (REQ-9)
      const env = ghEnv || { repo: null, host: null, bare: false };
      if (!repo && env.repo) repo = { w: Object.assign({}, env.repo, { t: env.repo.t.slice(env.repo.t.indexOf("=") + 1) }) };
      const hostOdd = !!env.host && !(litWord(env.host) && env.host.t.slice(env.host.t.indexOf("=") + 1) === "github.com");
      const empty = repo && repo.w && litWord(repo.w) && repo.w.t === "";                    // an empty value: the lookup runs without the option (S-39)
      const missing = repo && (!repo.w || (litWord(repo.w) && repo.w.t.startsWith("-")));    // no value, or the next option: the lookup runs without it (REQ-3)
      const rv = repo && repo.w && litWord(repo.w) && !empty && !missing ? repo.w.t : null;      // a run-time value: no lookup, ask
      const urlArg = target !== undefined && target.includes("://");                          // a PR URL names its repository (REQ-4)
      // S-65: inside `git submodule foreach` the merge runs in each submodule's own repository: ask, no lookup
      if (repo || urlArg || env.host || env.bare || foreign) envelope("-R ile adı verilen depoda PR birleştirme.");
      if (foreign || (repo && rv === null && !empty && !missing)) return;
      const key = target + "\0" + (rv || "") + (hostOdd ? "\0h" : "");
      if (merges.has(key)) return; merges.set(key, true);
      // Only a repository or a PR URL of a known form is looked up (REQ-4); the COMPANY_PR_* overrides are read before the form.
      const odd = hostOdd || (rv !== null && !/^(github\.com\/)?[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(rv))
        || (target !== undefined && target.includes("://") && !/^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/pull\/[0-9]+\/?$/.test(target));
      // The guard is a merge gate of its own, whatever branch protection the base has: no merge unless CI is green.
      const checks = odd && process.env.COMPANY_PR_CI === undefined ? null : prChecks(target, cwd, rv);
      // A repo with CI workflows but no reported checks yet (PR just opened) is NOT green: wait for the first run.
      if (checks && checks.length === 0 && fs.existsSync(path.join(cwd, ".github", "workflows"))) refuse("CI henüz sonuç bildirmedi (kontrol listesi boş): ilk koşu bitmeden birleştirilmez.");
      if (checks && checks.length && checks.some((c) => !GOOD_CHECK.has(c.toUpperCase()))) refuse("CI yeşil değil (" + [...new Set(checks)].map(quote).join(", ") + "): kırmızı veya sürmekte olan PR birleştirilmez.");
      const base = odd && !process.env.COMPANY_PR_BASE ? null : prBase(target, cwd, rv);
      if (base === null || ghLate) envelope("PR'ın taban dalı doğrulanamadı (fail closed).");
      else if (isProtected(base)) envelope("main'e giden PR birleştirme.");
      if (checks === null && base !== null && !ghLate) envelope("PR'ın CI durumu okunamadı (fail closed): gh pr checks ile bak, başka yoldan birleştirme.");
    }
    if (a[0] === "release") envelope("sürüm yayını.");
    if (a[0] === "repo" && ["delete", "archive", "rename", "edit", "transfer", "create", "fork"].includes(a[1])) envelope("depo yönetimi.");
    if (a[0] === "issue" && a[1] === "delete") envelope("issue silme.");
    if (a[0] === "workflow" && a[1] === "run") envelope("iş akışı tetikleme.");
    if (a[0] === "secret" || a[0] === "auth" || a[0] === "ssh-key" || a[0] === "gpg-key") envelope("kimlik/sır yönetimi.");
  };

  // The git and gh rules are tried at every word whose basename is `git` or `gh` (REQ-37); an option or an assignment is never one, a
  // quoted word only where a command name stands. An end mark (`&`, `)`, `#`) ends the command: judged with and without the words after it.
  // Environment (spec 0034 §7.2, REQ-9): `GH_REPO=` and `GH_HOST=` words before `gh` in the same segment (`env` too) or exported in an earlier segment;
  // of two the last wins. An earlier assignment without `export` is bare: the PR merge only asks. ghEnv is set before each `gh` rule run.
  let ghAsg = []; let ghEnv = null;
  const asgOf = (ws, exp) => ws.filter((x) => !x.mark && /^GH_(REPO|HOST)=/.test(x.t)).map((x) => ({ n: x.t.slice(0, x.t.indexOf("=")), w: x, exp }));
  const ghEnvOf = (pre) => {
    const all = ghAsg.filter((x) => x.exp).concat(asgOf(pre, true));
    const rep = all.filter((x) => x.n === "GH_REPO").pop(); const host = all.filter((x) => x.n === "GH_HOST").pop();
    return { repo: rep ? rep.w : null, host: host ? host.w : null, bare: ghAsg.some((x) => !x.exp) };
  };
  // spec 0034 §7.3: `git [global options] submodule [options] foreach` at word i: the index of `foreach`, else -1
  const foreachAt = (ws, i) => {
    const n = (k) => (ws[k] && !ws[k].mark ? ws[k].t : null); let j = i + 1;
    while (n(j) !== null && n(j).startsWith("-")) { if (GIT_VALUE_OPTS.has(n(j))) j++; j++; }
    if (n(j) !== "submodule") return -1;
    j++; while (n(j) !== null && n(j).startsWith("-")) j++;
    return n(j) === "foreach" ? j : -1;
  };
  const gitWord = (ws, i) => { const w = ws[i]; return !w.mark && path.basename(w.t) === "git" && !isAssign(w) && (!w.q || atCommand(ws, i)); };
  const judgeWords = (sg, inText) => {
    const ws = sg.words;
    const fe = ws.map((x, k) => (gitWord(ws, k) ? foreachAt(ws, k) : -1)).filter((f) => f >= 0);
    for (let i = 0; i < ws.length; i++) {
      const w = ws[i]; const b = w.mark ? "" : path.basename(w.t);
      if ((b !== "git" && b !== "gh") || w.t.startsWith("-") || isAssign(w) || (w.q && path.basename(w.blank) !== b && !atCommand(ws, i))) continue;
      const pre = ws.slice(0, i).filter((x) => !x.mark); const after = ws.slice(i + 1); const end = after.findIndex((x) => x.mark === "end");
      const own = end < 0 ? after : after.slice(0, end);
      const run = (list) => {
        const a = list.filter((x) => !x.mark);
        if (b === "gh") { ghEnv = ghEnvOf(pre); ghRules(a, inText); } else gitRules(pre, a, { bad: sg.bad || own.some((x) => x.mark === "open") });
      };
      // a word of an unquoted `foreach` command: its push goes to another repository, its branch switch ends with it
      const inFe = fe.some((f) => f < i && !ws.slice(f, i).some((x) => x.mark === "end"));
      const keep = Object.assign({}, st); if (inFe) foreign++;
      if (end >= 0) { const before = Object.assign({}, st); run(after); st = before; }
      run(own);
      if (inFe) { foreign--; st = keep; }
    }
  };
  // spec 0034 §7.3: the script texts of a segment, as the shell gets them: after `-c` (options before it), `eval`, `foreach`,
  // or a heredoc body or `<<<` word given to a shell with no operand.
  const SHELL_WORDS = new Set(["sh", "bash", "zsh", "dash", "ksh"]);
  const scriptsOf = (sg) => {
    const ws = sg.words; const out = [];
    const upto = (k) => { let e = ws.findIndex((x, j) => j >= k && x.mark === "end"); if (e < 0) e = ws.length; return ws.slice(k, e).filter((x) => !x.mark); };
    const feText = (f) => { const r = upto(f + 1); let k = 0; while (k < r.length && r[k].t.startsWith("-")) k++; if (k < r.length) out.push({ text: r.slice(k).map((x) => x.t).join(" "), foreign: true }); };
    // S-62: only the first `eval` or `foreach` of a command is read (the later ones are inside its text), and a chain of them
    // (`eval eval ...`, `git submodule foreach git submodule foreach ...`) once more from its last link.
    let taken = false;
    for (let i = 0; i < ws.length; i++) {
      const w = ws[i]; if (w.mark === "end") taken = false;
      if (w.mark || isAssign(w) || w.t.startsWith("-")) continue;
      const b = path.basename(w.t);
      if (b === "eval" && !w.q) {
        if (taken) continue; taken = true;
        const r = upto(i + 1); if (r.length) out.push({ text: r.map((x) => x.t).join(" "), foreign: false });
        let j = i; while (ws[j + 1] && !ws[j + 1].mark && !ws[j + 1].q && path.basename(ws[j + 1].t) === "eval") j++;
        if (j > i) { const r2 = upto(j + 1); if (r2.length) out.push({ text: r2.map((x) => x.t).join(" "), foreign: false }); }
        continue;
      }
      if (b === "git" && gitWord(ws, i)) {
        const f = foreachAt(ws, i); if (f < 0 || taken) continue;
        taken = true; feText(f);
        let last = f;
        for (;;) {
          let m = last + 1; while (ws[m] && !ws[m].mark && ws[m].t.startsWith("-")) m++;
          const f2 = ws[m] && path.basename(ws[m].t) === "git" && gitWord(ws, m) ? foreachAt(ws, m) : -1;
          if (f2 < 0) break; last = f2;
        }
        if (last !== f) feText(last);
        continue;
      }
      if (!SHELL_WORDS.has(b) || (w.q && !atCommand(ws, i))) continue;
      const r = upto(i + 1); let c = false; let k = 0;
      for (; k < r.length; k++) {
        const t = r[k].t;
        if (!litWord(r[k])) break;
        if (t === "--rcfile" || t === "--init-file") { k++; continue; }
        if (t === "--") { k++; break; }
        if (t.startsWith("--")) continue;
        if (/^[-+][A-Za-z]+$/.test(t)) { if (t[0] === "-" && t.includes("c")) c = true; if (/[oO]$/.test(t)) k++; continue; }
        break;
      }
      if (c) { if (k < r.length) out.push({ text: r[k].t, foreign: false }); continue; }
      if ((r[k] && r[k].t !== "-" && r[k].t !== "/dev/stdin") || !atCommand(ws, i)) continue;   // an operand: the body is data
      for (const x of (sg.bodies || []).concat(sg.here || [])) out.push({ text: x, foreign: false });
    }
    return out;
  };
  const scripts = new Set(); let flatRead = 0; let level = 0;
  // S-62: a script text read once at a level, with the same state, is not read again (its GH_* assignments are applied again);
  // at most SCRIPT_CAP script reads per call, past that the call asks.
  const readDone = new Map(); let reads = 0; const SCRIPT_CAP = 32;
  // The content of a substitution is judged at that point of the call, before the command it belongs to; a branch switch in it carries on.
  const judgeList = (segs, inText) => {
    for (const sg of segs) {
      for (const sb of sg.subs) {
        judgeList(sb.segs, true);
        if (runsText(sb.segs)) {
          flatRead++;
          judgeList(shLex(flatText(sb.src), true, true).segs, true);
          if (/[&{]/.test(sb.src)) judgeList(shLex(flatText(sb.src), true, true, true).segs, true);
          flatRead--;
        }
      }
      // spec 0034 §7.3: each script text is judged where it stands, with its quotes, at most 3 levels deep; its branch switch ends with it
      if (!flatRead && level < 3) {
        for (const sc of scriptsOf(sg)) {
          scripts.add(sc.text);
          const key = JSON.stringify([level, foreign > 0 || sc.foreign, st, ghAsg, sc.text]);
          if (readDone.has(key)) { ghAsg = ghAsg.concat(readDone.get(key)); continue; }
          if (reads >= SCRIPT_CAP) { envelope(READWHY); continue; }
          reads++;
          const keep = Object.assign({}, st); const g0 = ghAsg.length; level++; if (sc.foreign) foreign++;
          judgeList(shLex(sc.text, true).segs, true);
          level--; if (sc.foreign) foreign--; st = keep;
          readDone.set(key, ghAsg.slice(g0));
        }
      }
      judgeWords(sg, inText);
      const first = sg.words.find((x) => !x.mark); ghAsg = ghAsg.concat(asgOf(sg.words, !!first && path.basename(first.t) === "export"));
    }
  };
  const judgeText = (lx, inText) => { st = { b: null, touched: false }; ghAsg = []; judgeList(lx.segs, inText); };
  judgeText(lexed, false);
  const opened = lexed.arith ? shLex(full, true, false, false, true) : null;              // S-43: arithmetic is read once more with heredocs open
  if (opened) judgeText(opened, false);
  if (lexed.alt) judgeText(shLex(full, false), false);
  if (full.includes("<<")) for (const x of joinedTexts) judgeText(shLex(x, true), false);                     // spec §7.4: a heredoc is read twice more
  if (opaque || lexed.bad || lexed.zq || (opened && runsText(opened.segs))) {
    flatRead++;
    judgeText(shLex(flatText(full), true, true), true);
    if (/[&{]/.test(full)) judgeText(shLex(flatText(full), true, true, true), true);                          // S-33, S-34: read again, only adds asks
    flatRead--;
  }

  // --- spec 0016 T-10 (AC-29 guard part, AC-30): desk port, desk hook files, project config ---------------------------
  // Quote-aware segments: a `;` or `&&` inside a quoted string does not split a command; the text of a quoted string stays in its segment.
  {
    const dsegs = segments(map.s).map((x) => map.back(x));
    const agent = typeof ev.agent_type === "string" ? ev.agent_type : null;
    // Two readings of every segment, both checked (appsec S-01): quotes as separators (a quoted command inside sh -c stays
    // visible word by word), and the shell's own join (adjacent quoted parts glued, backslashes unescaped: t"t".js is tt.js).
    const wordsSplit = (x) => x.replace(/["'`]/g, " ").split(/\s+/).filter(Boolean);
    const joined = (x) => x.replace(/\\([\s\S])/g, "$1").replace(/["'`]/g, "");
    const wordsJoined = (x) => joined(x).split(/\s+/).filter(Boolean);
    const envText0 = full.replace(HEREDOC_LINE, (_, w, rest) => " " + rest + " ");
    // desk hook entry points, whole port state: no Bash command names them (any word, any wrapper, any flag, any agent)
    if (DESK_HOOK_FILES.test(envText0) || DESK_HOOK_FILES.test(joined(envText0))) refuse("masaüstü kanca dosyaları (desk-hook, desk-floor, session-start) bir Bash komutuyla çalıştırılamaz, yüklenemez veya adlandırılamaz.");
    if (DESK_STATE_DIRS.test(envText0) || DESK_STATE_DIRS.test(joined(envText0))) refuse("masa belirteç, yapılandırma ve önbellek klasörleri (.config/tabtab, .config/agency, .cache/agency) bir Bash komutunda geçemez.");
    // item 4: `for v in a b; do node "$v"; done` names its script words in the list; a loop variable that is also assigned or
    // read elsewhere stays fully dynamic (fail closed)
    const forVars = new Map();
    for (const m of envText0.matchAll(/\bfor\s+([A-Za-z_]\w*)\s+in\s+([^;\n]*)[;\n]/g)) forVars.set(m[1], m[2].split(/\s+/).filter(Boolean).map((x) => x.replace(/["']/g, "")));
    const scriptDyn = (w) => {
      const m = /^\$\{?([A-Za-z_]\w*)\}?$/.exec(w);
      if (m && forVars.has(m[1]) && !new RegExp("(^|[^\\w])" + m[1] + "\\+?=|\\bread\\b").test(envText0)) {
        return forVars.get(m[1]).some((it) => dynModule(it) || GUARDED_STEMS.some((n) => isMod(it, n)));
      }
      return dynModule(w);
    };
    const INTERP_NAMES = ["node", "nodejs", "bun", "deno", "python", "python3", "perl", "ruby", "php", "tsx", "ts-node"];
    const BRACE = /\{[^{}]*(,|\.\.)[^{}]*\}/;
    const dynInterp = (x) => {
      const w = x.replace(/^[({;!]+/, "");
      if (/^=[^\s=(]/.test(w)) return true;                                          // zsh equals expansion: `=node` is node's path
      if (!BRACE.test(w)) return false;
      const { re } = shellRe(w.split("/").pop() || w, false);
      let rx; try { rx = new RegExp("^" + re + "$", "i"); } catch { return true; }
      return INTERP_NAMES.some((n) => rx.test(n));
    };
    // fix round 6 (S-15c): the text a shell reads again (zsh block above) is judged as its own segments too
    const rsegs = reread.flatMap((t) => { const mm = stripMap(t, HEREDOC_LINE, true); return segments(mm.s.replace(/\$\(|[<>]\(|`/g, "\n")).map((x) => mm.back(x)); });
    for (const seg of dsegs.concat(rsegs)) for (const words of [wordsSplit(seg), wordsJoined(seg)]) {
      // S-01b-2 (item 4: the script word and preload values only): in an interpreter command, a word the shell rewrites that
      // could name a harness file or a guarded stem. Checked before the state-folder glob check so the message fits.
      // fix round 6 (S-15): a command word the shell rewrites (`=node`, `n{o..o}de`, `{node,x}`, `$X`, a glob) may be the interpreter
      const f0 = words.findIndex((x) => !/^[A-Za-z_]\w*\+?=/.test(x));
      const cands = [words.findIndex((x) => INTERP.test(path.basename(x))), words.findIndex(dynInterp),
        f0 >= 0 && (DYN.test(words[f0]) || /^=/.test(words[f0])) ? f0 : -1].filter((x) => x >= 0);
      const ii = cands.length ? Math.min(...cands) : -1;
      const iw = ii >= 0 ? interpWords(words, ii) : null;
      if (iw && ((iw.script !== null && scriptDyn(iw.script)) || iw.mods.some(dynModule))) refuse("yorumlayıcı komutunda harness dosyasına veya korunan bir modüle çözülebilecek değişkenli/glob kelime reddedildi (fail closed).");
      // item 2 (S-02c-3): the interpreter reads its program from stdin or a heredoc and the command mentions a guarded stem
      if (iw && iw.stdin && (GUARDED_STEM_ANY.test(full) || GUARDED_STEM_ANY.test(joined(full)))) refuse("programını stdin'den veya heredoc'tan okuyan yorumlayıcı, korunan bir modülün (tt, agency-config, desk-hook, session-start) geçtiği komutta reddedildi.");
      // S-01b-3: a glob word that could expand into a desk state folder (or a parent of one)
      if (words.some(globState)) refuse("masa belirteç, yapılandırma ve önbellek klasörlerine (.config/tabtab, .config/agency, .cache/agency) genişleyebilecek bir glob kelimesi reddedildi.");
      const afterInterp = (i) => ii >= 0 && ii < i;
      // node with an eval or preload flag (or NODE_OPTIONS) and a desk module or tt.js in the same command
      const flat = " " + words.join(" ") + " ";
      if (/\sNODE_OPTIONS=|[\s\/]node(js)?\s/i.test(flat) && /\s(-[a-zA-Z]*[epr]|--eval|--print|--require|--import)(=|\s)|\sNODE_OPTIONS=/.test(flat)
          && (/desk[-\/][a-z]/i.test(flat) || /[\/\s=]tt(\.js)?(?![\w.-])/i.test(flat))) refuse("node -e/-p/-r/--import ile masa modülü veya tt.js yüklenemez.");
      const wrapper = words.some((x) => ["script", "expect", "unbuffer"].includes(path.basename(x)));
      // the port: tt.js <op> (S-01b-1: also the stem `tt` after an interpreter, which node resolves to tt.js; item 1: any case)
      const k = words.findIndex((x, i) => path.basename(x).toLowerCase() === "tt.js" || (isMod(x, "tt") && afterInterp(i)));
      if (k >= 0) {
        const after = words.slice(k + 1);
        const op = after.find((x) => !x.startsWith("-")) || "";
        // item 2 (S-02c-2): run with no op word (`xargs node harness/bin/tt.js` takes it from stdin): refused
        if (!op && (afterInterp(k) || k === 0)) refuse("tt.js işlem adı olmadan çalıştırılamaz (işlem adı stdin'den veya xargs'tan gelemez).");
        const ceo = after.some((x) => /^ceo-/.test(x));
        if (ceo) pathless("ceo-* işlemleri yalnız CEO'nun kendi terminalinde çalışır (tt.js " + quote(op) + ").");
        else if (wrapper && op === "init") refuse("script/expect/unbuffer ile sarılmış tt.js init reddedildi.");
        else if (op && !DESK_READ_OPS.has(op)) {
          if (agent !== "ops-steward") refuse("tt.js yazma işlemi (" + quote(op) + ") yalnız ops-steward birimi içindir.");
          else if (DESK_GATE_OPS.includes(op)) refuse("kapı işlemi (" + quote(op) + ") ops-steward'a kapalıdır; kapı sonuçlarını kanca yazar.");
        }
      }
      // agency-config.js: `apply` is the CEO's; ops-steward gets a closed list of subcommands
      const ac = words.findIndex((x, i) => path.basename(x).toLowerCase() === "agency-config.js" || (isMod(x, "agency-config") && afterInterp(i)));
      if (ac >= 0) {
        const sub = words.slice(ac + 1).find((x) => !x.startsWith("-")) || "";
        if (!sub && (afterInterp(ac) || ac === 0)) refuse("agency-config.js alt komut olmadan çalıştırılamaz (alt komut stdin'den veya xargs'tan gelemez).");
        if (sub === "apply") pathless("agency-config.js apply yalnız CEO'nun kendi terminalinde çalışır.");
        if (agent === "ops-steward" && !AGENCY_STEWARD_SUBS.includes(sub)) refuse("ops-steward agency-config.js için yalnız " + AGENCY_STEWARD_SUBS.join(", ") + " alt komutlarını çalıştırabilir.");
      }
    }
    // spec 0042 REQ-5 (7.3), fix round 4 (S-09, S-10): agency.js and its wrapper `agency` by ALLOWLIST, judged once on the whole
    // command. A command names agency when any word (every segment, heredoc bodies too, both word readings, quotes stripped) has the
    // basename `agency.js` or `agency` (a word ending in `/` does not count; `harness/agency/`, `.agency/`, `agency.sh` and
    // `agency-config.js` do not either), a glob word in command or script position could match one of them, or the bare token
    // appears anywhere. Such a command passes only as (1) exactly one `[node|/path/node] <path>/agency.js|<path>/bin/agency models
    // [--lane 1|2|3] [--all]` (or the bare wrapper `agency models ...`), optionally inside one pair of parentheses, with no
    // assignment, wrapper, interpreter option or redirect; (2) the narrow reader exemption; (3) print-only segments. Belt and braces:
    // NODE_OPTIONS, NODE_PATH, --env-file and the preload flags are refused in such a command whatever else holds.
    // Reader exemption (fix round 3): one segment, no separator, redirect, substitution, bracket, quote escape or heredoc; the first
    // word a pure reader (bare or from a system bin dir), or `git diff|show|blame` with no option that runs a program or writes a
    // file. `git log` stays refused (round-2 gate probe AGR3 line `git log -- harness/bin/agency.js`).
    const AG_READERS = new Set(["cat", "head", "tail", "wc", "ls", "stat", "grep", "diff", "cmp", "shasum", "file"]);
    const agReader = (() => {
      const c = full.trim();
      if (c === "" || /[;&|<>$`()[\]{}\\\n\r\x03]/.test(c)) return false;
      const ws = c.split(/[ \t]+/).map((x) => x.replace(/^(["'])(.*)\1$/, "$2"));
      if (ws.some((x) => /["']/.test(x))) return false;
      const f = ws[0];
      if (f.includes("/") && !/^\/(usr\/(local\/)?bin|bin|opt\/homebrew\/bin)\/[^/]+$/.test(f)) return false;
      const b = path.basename(f);
      if (AG_READERS.has(b)) return true;
      if (b !== "git" || !["diff", "show", "blame"].includes(ws[1])) return false;
      return !ws.slice(2).some((y) => /^-c/.test(y) || y === "-p" || /^--(ext-diff|textconv|output|paginate|config-env|exec-path|git-dir|work-tree)/.test(y));
    })();
    {
      const AG_SHELLS = new Set(["sh", "bash", "zsh", "dash", "ksh", "mksh", "yash", "csh", "tcsh", "fish", "ash", "rbash", "pdksh", "oksh", "posh"]);
      const AG_PURE = new Set(["grep", "egrep", "fgrep", "rg", "echo", "printf", "ls", "cat", "wc", "head", "tail"]);
      const st = (x) => x.replace(/^[({"'`]+/, "").replace(/[)};"'`]+$/, "");
      const bn = (x) => path.basename(st(x)).toLowerCase();
      const readings = (t) => [wordsSplit(t), wordsJoined(t)].map((ws) => ws.map(st).filter(Boolean));
      // A: the name as a word (its basename, also after `X=`), a glob that could match it, or the bare token in the text
      const agName = (x) => { const s = st(x); if (s === "" || /\/$/.test(s)) return false; const b = path.basename(s).toLowerCase(); return b === "agency.js" || b === "agency"; };
      const agGlob = (x) => {
        const b = path.basename(st(x)); if (!/[*?[]/.test(b) && !BRACE.test(b)) return false;
        let re = "";
        for (let i = 0; i < b.length; i++) {
          const ch = b[i];
          const bm = ch === "{" ? /^\{[^{}]*(,|\.\.)[^{}]*\}/.exec(b.slice(i)) : null;   // fix round 6 (S-15): brace expansion
          if (bm) { re += ".*"; i += bm[0].length - 1; }
          else if (ch === "*") re += ".*";
          else if (ch === "?") re += ".";
          else if (ch === "[" && b.indexOf("]", i + 2) > 0) { re += "."; i = b.indexOf("]", i + 2); }
          else re += ch.replace(/[.*+?^${}()|[\]\\\/]/g, "\\$&");
        }
        const r = new RegExp("^" + re + "$", "i");
        return r.test("agency.js") || r.test("agency");
      };
      const tok = (t) => AGENCY_TOKEN_ANY.test(t) || AGENCY_TOKEN_ANY.test(joined(t)) || AGENCY_PATH_ANY.test(t) || AGENCY_PATH_ANY.test(joined(t));
      // quote-aware segments (with the separator after each) plus a plain split of the raw text, so heredoc bodies are read too
      const parts = map.s.split(/(&&|\|\||;|\||\n)/);
      const qsegs = [];
      for (let i = 0; i < parts.length; i += 2) { const t = parts[i].trim(); if (t) qsegs.push({ text: map.back(t), pipeOut: parts[i + 1] === "|" }); }
      const allSegs = qsegs.map((x) => x.text).concat(full.split(/&&|\|\||;|\||\n/).map((x) => x.trim()).filter(Boolean), rsegs);
      const views = [];
      for (const t of allSegs) for (const ws of readings(t)) views.push({ ws });
      // a glob counts as the command word, or after an interpreter, shell or wrapper when it has a literal character
      const globAt = (ws, i) => {
        if (!agGlob(ws[i])) return false;
        const first = ws.findIndex((x) => !/^[A-Za-z_]\w*=/.test(x));
        if (i === first) return true;
        return /[^*?[\]]/.test(path.basename(st(ws[i]))) && first >= 0
          && ws.slice(first, i).some((w) => { const b = bn(w); return INTERP.test(b) || AG_SHELLS.has(b) || AGENCY_WRAPPERS.has(b) || dynInterp(st(w)); });
      };
      // fix round 5 (S-13): a command word, or an interpreter's script word, that holds pattern or escape syntax after the shell's
      // own join (`(`, `)`, `|`, `^`, a backslash, a `#` or `~` inside the word) could become the tool's name; it counts as naming
      // the tool (fail closed). Not a name: a comment (`#...`), an arithmetic start (`((`, `$((`), pure operator punctuation, a
      // function definition `name()`. `$` and glob forms stay with scriptDyn and agGlob above. Read on the quote-aware segments,
      // shell join only (the plain split also holds heredoc bodies and the inside of quoted text).
      const nonLitW = (x) => !/^#/.test(x) && !/^\$?\(\(/.test(x) && !/^[<>&|;()!{}[\]:]+$/.test(x)
        && (/[()|^\\]/.test(x) || /.#/.test(x) || /.~|^~(?!\/|$)/.test(x));
      // fix round 6 (S-15a): a command word (the first non-assignment word, and the word after a wrapper, shell, `!`, `{`, `if`...)
      // that is not plain `[A-Za-z0-9_./-]` text names the tool: equals expansion `=node`, brace expansion, `$X`, a glob, quotes
      // or escapes. Not a name: shell punctuation, `[`/`[[`, a comment, an arithmetic start, an `a<b`/`i++` arithmetic piece, a
      // case pattern (`x)`), a function definition `name()`.
      const CMD_PASS = new Set([...AGENCY_WRAPPERS, ...AG_SHELLS, "!", "{", "(", "if", "then", "do", "else", "elif", "while", "until", "noglob", "nocorrect", "-exec", "-execdir", "-ok", "-okdir"]);
      const nonLitCmd = (x) => x !== "" && !/^[A-Za-z0-9_./-]+$/.test(x) && !/^#/.test(x) && !/^\$?\(\(/.test(x)
        && !/^[<>&|;()!{}[\]:]+$/.test(x) && !/^[^=$`{}()|^\\#~*?[\]'",:%@!][\w./+<>=&@:,%-]*$/.test(x);
      const cmdIdx = (ws) => {
        const out = []; let i = ws.findIndex((x) => !/^[A-Za-z_]\w*\+?=/.test(x));
        while (i >= 0 && i < ws.length) {
          out.push(i);
          if (!CMD_PASS.has(bn(ws[i]))) break;
          let j = i + 1;
          while (j < ws.length && (/^-/.test(ws[j]) || /^[A-Za-z_]\w*\+?=/.test(ws[j]) || /^\d+(\.\d+)?[smhd]?$/.test(ws[j]))) j++;
          i = j;
        }
        return out;
      };
      const nonLit = (ws, raw) => {
        const f = ws.findIndex((x) => !/^[A-Za-z_]\w*\+?=/.test(x));
        if (f < 0) return false;
        const cw = ws[f].replace(/^([A-Za-z_][\w.-]*)\(\)?\{?$/, "$1");             // `name()` / `name(` (st cut its `)`): a function
        if (nonLitW(cw)) return true;
        for (const i of cmdIdx(ws)) {
          const w = ws[i].replace(/^\$'/, "").replace(/^([A-Za-z_][\w.-]*)\(\)?\{?$/, "$1");
          if (i === f && raw && /^[^(]*\)$/.test(raw[f] || "")) continue;            // a case pattern `x)` / `*)`
          if (i !== f && /^(\$\(|`)cat$/.test(ws[i]) && (ws[i + 1] === undefined || /^<</.test(ws[i + 1]))) continue;   // `sh -c "$(cat <<E": the body is re-read text, judged
          if (nonLitCmd(w)) return true;
        }
        const ii = ws.findIndex((x) => INTERP.test(path.basename(x)) || dynInterp(x));
        const s = ii >= 0 ? interpWords(ws, ii).script : null;
        return s !== null && (nonLitW(s) || BRACE.test(s) || /^=/.test(s));
      };
      const joinedNonLit = (t0) => { const t = t0.replace(/\$'([^'\\]*)'/g, "'$1'"); return nonLit(readings(t)[1], wordsJoined(t).filter((x) => st(x))); };
      const wsNames = (ws) => ws.some((x, i) => agName(x) || globAt(ws, i));
      const segNames = (t) => tok(t) || readings(t).some(wsNames) || joinedNonLit(t);
      const named = tok(full) || views.some((v) => wsNames(v.ws)) || qsegs.some((sg) => joinedNonLit(sg.text)) || rsegs.some(joinedNonLit);
      if (named) {
        // C: preload and environment routes that rewrite the process before agency.js runs (S-09)
        const preload = (x) => /^(-r|--require|--import|--loader|--experimental-loader)(=|$)/.test(x);
        if (/NODE_OPTIONS|NODE_PATH|--env-file/i.test(full) || /NODE_OPTIONS|NODE_PATH|--env-file/i.test(joined(full)) || views.some((v) => v.ws.some(preload)))
          refuse("agency adının geçtiği komutta NODE_OPTIONS, NODE_PATH, --env-file veya ön yükleme bayrağı (-r, --require, --import, --loader) reddedildi.");
        // B1: the one run that passes; `sub` is the parsed shape ([node] <agency path> <words...>) or null
        const shapeOf = (cmd, parens) => {
          let c = cmd.trim();
          const pm = parens ? /^\(\s*([^()]*?)\s*\)$/.exec(c) : null;
          if (pm) c = pm[1];
          if (!/^[A-Za-z0-9_.\/ \t-]+$/.test(c)) return null;
          const ws = c.split(/[ \t]+/);
          const node = /^(node|\/[A-Za-z0-9_.\/-]*\/node)$/.test(ws[0]);
          const s = ws[node ? 1 : 0] || "";
          if (s.startsWith("-") || !(/(^|\/)agency\.js$/.test(s) || /(^|\/)bin\/agency$/.test(s) || (!node && s === "agency"))) return null;
          return ws.slice(node ? 2 : 1);
        };
        const modelsShape = (sh) => sh !== null && sh[0] === "models" && (() => {
          let lane = false; let all = false;
          for (let k = 1; k < sh.length; k++) {
            if (sh[k] === "--all" && !all) { all = true; continue; }
            if (sh[k] === "--lane" && !lane && /^[123]$/.test(sh[k + 1] || "")) { lane = true; k++; continue; }
            return false;
          }
          return true;
        })();
        const shape = shapeOf(full, true);
        // B1 shell form (fix round 4 ruling): exactly `sh|bash|zsh -c '<S>'` (shell by basename, `-c` its only option, nothing
        // before it, nothing after the one single-quoted argument) passes iff the literal S, parsed alone, is itself the B1 form
        const shWrap = /^(?:\/[A-Za-z0-9_.\/-]*\/)?(?:sh|bash|zsh)[ \t]+-c[ \t]+'([^']*)'$/.exec(full.trim());
        const agModels = modelsShape(shape) || (shWrap !== null && modelsShape(shapeOf(shWrap[1], false)));
        // B3: every segment that names agency only prints to the terminal (a plain reader, no pipe out, no redirect, substitution,
        // background, leading assignment or `--pre` program) and the command has no heredoc or here-string
        const pure = (sg) => {
          if (sg.pipeOut || /[&<>$`(){}\\]/.test(sg.text)) return false;
          const ws = wordsSplit(sg.text);
          return ws.length > 0 && AG_PURE.has(ws[0].toLowerCase()) && !ws.some((x) => /^--pre/.test(x));
        };
        // a segment that can change what a later word means in this shell (alias, function, hash, PATH, cd, source, set...)
        const AG_STATE = new Set(["alias", "unalias", "function", "hash", "enable", "disable", "source", ".", "eval", "builtin", "command",
          "setopt", "unsetopt", "set", "shopt", "export", "typeset", "declare", "readonly", "local", "cd", "pushd", "popd", "trap", "exec",
          "emulate", "autoload", "zmodload", "rehash", "unhash"]);
        const stateSeg = (t) => {
          const ws = wordsSplit(t);
          return /[(){}]/.test(t) || (ws.length > 0 && ws.every((x) => /^[A-Za-z_]\w*\+?=/.test(x))) || (ws.length > 0 && AG_STATE.has(ws[0].toLowerCase()));
        };
        const printOnly = !full.includes("<<") && qsegs.every((sg) => (segNames(sg.text) ? pure(sg) : !stateSeg(sg.text)));
        if (!(agModels || agReader || printOnly)) {
          if (shape !== null) pathless("agency.js onboard, mode, plan veya alt komutsuz yalnız CEO'nun kendi terminalinde çalışır (yalnız models serbest).");
          // spec 0045 S-19: only a non-literal command or script word fired the rule, so say that (the verdict is unchanged)
          else if (!tok(full) && !views.some((v) => wsNames(v.ws))) refuse("komut ya da betik sözcüğü düz metin değil (fail closed).");
          else refuse("agency adının geçtiği komut izin listesinde değil: yalnız tek başına `[node] <yol>/agency.js models [--lane 1-3] [--all]`, salt okuyucu veya yalnız ekrana yazan komut geçer (fail closed).");
        }
      }
    }
    // the project config file: no agent deletes, moves, truncates, overwrites or redirects into it (AC-29)
    const isProj = (o) => {
      const text = o.text;
      if (text === "") return false;
      if (/\.agency(\/|$)/i.test(text) && !o.literal) return true;                                   // a glob or substitution naming the folder
      if (!o.literal) return false;
      const abs = path.resolve(cwd, expand(o));
      const hit = (p) => /(^|\/)\.agency\/project\.yml$/i.test(p) || path.basename(p).toLowerCase() === ".agency";
      if (hit(abs)) return true;
      try { const real = path.join(fs.realpathSync(path.dirname(abs)), path.basename(abs)); if (hit(real)) return true; } catch { /* the path does not exist yet */ }
      return false;
    };
    const projHit = (segList, text, depth) => {
      for (const sg of segList) {
        const wr = writerOperands(sg.cmd, sg.ops);
        if (sg.redirects.some(isProj)) return true;
        if (wr && wr.operands.some(isProj)) return true;
        if (sg.cmd === "git") { const gi = sg.ops.findIndex((o) => o.text === "rm" || o.text === "mv"); if (gi >= 0 && sg.ops.slice(gi + 1).some(isProj)) return true; }
        // `cd .agency && rm project.yml`: a writer naming project.yml with a bare name after a cd into .agency
        if (wr && /(^|[;&|\s])cd\s+\S*\.agency\b/.test(text) && wr.operands.some((o) => /^(\.\/)?project\.yml$/i.test(o.text))) return true;
        // a shell wrapper (`sh -c '...'`, `bash -lc "..."`): the payload is judged as a command line of its own
        if (depth < 3 && SHELLS.has(sg.cmd)) {
          const ci = sg.ops.findIndex((o) => /^-\w*c$/.test(o.text));
          if (ci >= 0 && sg.ops[ci + 1] && projHit(parseSegments(sg.ops[ci + 1].text), sg.ops[ci + 1].text, depth + 1)) return true;
        }
      }
      return false;
    };
    if (projHit(segs, full, 0)) refuse("proje yapılandırması .agency/project.yml bir Bash komutuyla silinemez, taşınamaz, kırpılamaz veya yönlendirmeyle yazılamaz.");
  }

  // spec 0034 §7.3: each script text is one more view, prepared like the whole command
  const scriptViews = [...scripts].map((x) => { const m = stripMap(x, HEREDOC_LINE, true); return [m.s, m]; });
  for (const [view, vm] of views.map((x) => [x, map]).concat(scriptViews)) {
    const v = vm.clean(view);
    for (const segm of segments(view)) {
      const seg = vm.clean(segm);
      const w = seg.split(/\s+/).filter(Boolean);                   // the words as strip() shows them
      const t = w.filter((x) => !/^\w+=/.test(x));                  // = tokens(seg)
      const bin = baseCmd(t); const rest = t.slice(t.findIndex((x) => path.basename(x) === bin) + 1);
      if (REMOTE_BIN.has(bin)) envelope("canlıya/uzak sisteme erişim veya dağıtım aracı (" + bin + ").");
      for (const p of PUBLISH) if (bin === p[0] && p.slice(1).every((x, i) => rest[i] === x)) envelope("paket/imaj yayını veya kayıt oturumu (" + p.join(" ") + ").");
      if (bin === "curl" || bin === "wget") {
        const writeCall = rest.some((a, i) => (/^(-X|--request)$/.test(a) && /^(POST|PUT|PATCH|DELETE)$/i.test(rest[i + 1] || "")) || /^(-d|--data(-\w+)?|-F|--form|-T|--upload-file|--json|--post-data|--post-file)(=|$)/.test(a));
        const urls = rest.filter((a) => /^(https?:\/\/|[\w.-]+\.\w{2,}(\/|$))/.test(a) || LOCAL_HOST.test(a));
        if (writeCall && urls.some((u) => !LOCAL_HOST.test(u))) envelope("dış adrese veri gönderen/yazan HTTP çağrısı.");
      }
      if (bin === "rm" && rest.some((x) => /^-[a-zA-Z]*[rR]/.test(x) || x === "--recursive")) envelope("özyinelemeli silme.");
      if (/\b(curl|wget)\b/.test(seg) && /\|\s*(sh|bash|zsh)\b/.test(v)) envelope("indirilen betiği doğrudan çalıştırma.");
    }
  }

  // --- spec 0010: store, signing, secret-name and hook-rollback rules (REQ-1..4, REQ-7); the mode rule applies ---------------
  {
    const shown = String(mode).replace(/[^\x20-\x7e]/g, "?").slice(0, 40);
    const rootOf = () => policy.context(ev, { mode: "host", env: process.env, harnessDir: __dirname }).root;
    const RULE = { store: "store upload or release signing", signing: "signing material", secret: "secret file name", rollback: "hook source rollback" };
    const ASK = { store: "mağaza yükleme veya sürüm imzası", signing: "imza malzemesi", secret: "gizli dosya adı", rollback: "kanca kaynağını geri alma" };
    const HINT = { secret: " To list names use ls, stat or the Glob tool.", rollback: ' Only "git restore --source=HEAD -- harness/<name>.js" stays open.' };
    for (const h of d2Scan(full, cwd, rootOf)) {
      const label = h.kind === "rollback" ? "git " + h.tool : h.tool;
      if (modeAsks) {
        if (h.kind === "store" && found.some((x) => x.d === "ask" && x.why.includes("(" + h.tool + ")"))) continue;   // the remote rule already asks (R-3)
        note("ask", ASK[h.kind] + " (" + label + "): bu komutu yalnız CEO çalıştırır.");
      } else {
        refuse(RULE[h.kind] + " (" + label + ") is the CEO's alone, and permission mode '" + shown + "' is not proven to show his dialog. The CEO runs this command in his own terminal (no hook runs there); no spec opens it. Do not rewrite the command to get around this refusal." + (HINT[h.kind] || ""));
      }
    }
  }

  // --- spec 0045 R-1..R-6: `pathless` (ask in ask modes, refused elsewhere) ---------------------------------------------
  for (const r of s45Hits(full, cwd)) pathless(S45_WHY[r === 2 ? 1 : r]);

  // --- one decision: deny > ask > none; the reason names every rule that produced it (REQ-33) -----
  const whys = (d) => found.filter((x) => x.d === d).map((x) => x.why);
  if (whys("deny").length) deny(whys("deny").join(" · "));
  if (whys("ask").length) ask(whys("ask").join(" · "));
  process.exit(0);
}

let raw = "";
process.stdin.on("data", (d) => (raw += d));
process.stdin.on("end", () => {
  let ev;
  try { ev = JSON.parse(raw); } catch { deny("unreadable hook input (fail closed)"); }
  if (FILE_TOOLS.has(ev.tool_name)) {
    const ti = ev.tool_input || {}; const p = String(ti.file_path || ti.notebook_path || "");
    if (p && ENFORCEMENT.test(path.resolve(ev.cwd || process.cwd(), p))) ask("zorlama katmanı dosyası (" + path.basename(p) + "): bunu değiştirmek kendi sınırlarını değiştirmektir.");
    process.exit(0);
  }
  if (ev.tool_name !== "Bash") process.exit(0);
  bashBranch(ev);
});

