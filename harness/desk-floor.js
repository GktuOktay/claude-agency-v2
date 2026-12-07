'use strict';
// harness/desk-floor.js: the desk port floor (spec 0016, AC-19, Ruling R-8). An enforcement file.
// Secret scan, envelope floor, terminal confirmation for ceo-* operations, CEO-signature check for the fold,
// gate-identity choice and role table live here and nowhere else. tt.js and the adapters call these functions
// and keep no copy of any list below.
// Never prints or returns a secret value: scanSecrets returns pattern names only.

const fs = require('fs');
const path = require('path');
const os = require('os');
const cp = require('child_process');
const AP = require('./approval.js');

// ---- identities and roles ------------------------------------------------------------------------------
const GATE_UNITS = ['spec-critic', 'appsec', 'architecture-board', 'qa-engineer', 'internal-auditor', 'quality-office'];
const GATE_OPS = ['record_gate_result', 'close_finding'];
// Non-gate, non-CEO write operations the steward and the CLI may run.
const STEWARD_OPS = ['answer_pin', 'ask_question', 'attach_penpot_link', 'claim_issue', 'comment', 'create_delivery', 'create_document',
  'create_expectation', 'create_issue', 'create_project', 'create_report', 'create_requirement', 'create_risk', 'create_spec_from_decision',
  'move_issue', 'propose_diagram_change', 'propose_document_change', 'release_claim', 'renew_claim', 'reply_to_question',
  'report_change_from_answer', 'request_approval', 'request_git_action', 'revise_spec', 'save_work_summary', 'submit_spec',
  'update_delivery', 'update_issue', 'update_requirement', 'update_risk', 'withdraw_question'];
const CEO_OPS = ['ceo-answer', 'ceo-clarify', 'ceo-accept', 'ceo-approve', 'ceo-reject', 'ceo-done', 'ceo-apply'];
const FORBIDDEN_FLAGS = ['--agent-type', '--role', '--as'];
const HOOK_ROLE = 'hook' + ':';

// hookUnit is set only by the hook entry point of the harness, never by a CLI flag.
function chooseIdentity(o) {
  const unit = o && o.hookUnit ? String(o.hookUnit) : null;
  const op = o && o.op;
  const role = unit ? HOOK_ROLE + unit : 'steward';
  const tokenRole = unit && GATE_UNITS.includes(unit) && GATE_OPS.includes(op) ? 'agency-gate' : 'claude-code';
  return { role, tokenRole, unit };
}

function roleAllowed(role, op) {
  if (typeof role !== 'string' || typeof op !== 'string') return false;
  if (role === 'steward') return STEWARD_OPS.includes(op);
  if (role.startsWith(HOOK_ROLE)) {
    const unit = role.slice(HOOK_ROLE.length);
    if (!unit) return false;
    if (GATE_OPS.includes(op)) return GATE_UNITS.includes(unit);
    return STEWARD_OPS.includes(op);
  }
  return false;
}

// ---- secret scan ---------------------------------------------------------------------------------------
const B = '(?<![A-Za-z0-9])';
const AGENT_PREFIX = 'tt_' + 'agent_';
const PATTERNS = [
  ['anthropic_key', B + 'sk-ant-[A-Za-z0-9_-]{16,}'],
  ['openai_key', B + 'sk-[A-Za-z0-9_-]{20,}'],
  ['github_token', B + 'gh[pousr]_[A-Za-z0-9]{20,}'],
  ['github_pat', B + 'github_pat_[A-Za-z0-9_]{20,}'],
  ['slack_token', B + 'xox[abprs]-[A-Za-z0-9-]{10,}'],
  ['aws_key', B + '(?:AKIA|ASIA)[0-9A-Z]{16}'],
  ['google_key', B + 'AIza[0-9A-Za-z_-]{30,}'],
  ['private_key', '-----BEGIN [A-Z ]*PRIVATE KEY'],
  ['agent_token', B + AGENT_PREFIX + '[A-Za-z0-9_-]{16,}'],
  ['jwt', B + 'eyJ[A-Za-z0-9_-]{8,}\\.[A-Za-z0-9_-]{8,}\\.[A-Za-z0-9_-]{8,}'],
  ['bearer', 'Bearer\\s+[A-Za-z0-9._~+/=-]{20,}', 'i'],
  ['assignment', '(?:password|passwd|secret|api[_-]?key|token)\\s*=\\s*[^\\s&]{6,}', 'i'],
  ['json_assignment', '"(?:password|passwd|secret|token|api_?key)"\\s*:\\s*"[^"]{6,}"', 'i'],
];
const COMPILED = PATTERNS.map(([n, s, f]) => [n, new RegExp(s, f || ''), new RegExp(s.split(B).join(''), f || '')]);

function plainHits(text, noBoundary) {
  const hits = [];
  for (const [n, re, loose] of COMPILED) if ((noBoundary ? loose : re).test(text)) hits.push(n);
  return hits;
}

// Returns the pattern names found in text, also inside base64 / base64url runs at every alignment. Never the values.
function scanSecrets(text) {
  const s = String(text === undefined || text === null ? '' : text);
  const hits = new Set(plainHits(s, false));
  const runs = s.match(/[A-Za-z0-9+/_-]{24,}={0,2}/g) || [];
  for (const run of runs.slice(0, 200)) {
    for (let off = 0; off < 4; off++) {
      let part = run.slice(off).replace(/-/g, '+').replace(/_/g, '/').replace(/=+$/, '');
      if (part.length < 16) break;
      while (part.length % 4) part += '=';
      let dec;
      try { dec = Buffer.from(part, 'base64').toString('latin1'); } catch (e) { continue; }
      for (const h of plainHits(dec, true)) hits.add('base64:' + h);
    }
  }
  return Array.from(hits);
}

// ---- path scan (spec 0017 §7.2, AC-14) ------------------------------------------------------------------
const POSIX_ROOTS = ['Users', 'home', 'root', 'private', 'tmp', 'var', 'Volumes', 'mnt', 'opt', 'etc', 'usr', 'Library', 'System', 'srv', 'run', 'proc', 'nix', 'snap'];
const WEAK_USERS = ['root', 'admin', 'dev', 'runner', 'user', 'ubuntu', 'ec2-user', 'vagrant', 'guest', 'test', 'node', 'app'];
const PATH_START = '(?<![A-Za-z0-9._~%+-])';

function pctDecode(s) {
  return s.replace(/(?:%[0-9A-Fa-f]{2})+/g, (m) => {
    const bytes = Buffer.from(m.replace(/%/g, ''), 'hex');
    const d = bytes.toString('utf8');
    return d.includes('�') ? bytes.toString('latin1') : d;
  });
}

function escRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

// One normalised form of the text; returns the names found (never the matched text).
function plainPathHits(s, users) {
  const hits = new Set();
  const noUrl = s.replace(/https?:\/\/\S*/gi, ' ');
  const re = new RegExp(PATH_START + '\\/[^\\s"\'`<>|;,()\\[\\]{}]*', 'g');
  let m;
  while ((m = re.exec(noUrl)) !== null) {
    const segs = m[0].split('/').filter(Boolean);
    if (segs.length >= 2 || (segs.length === 1 && POSIX_ROOTS.includes(segs[0]))) { hits.add('posix_path'); break; }
  }
  if (/(?<![A-Za-z])file:[\\/]/i.test(s)) hits.add('file_url');
  if (new RegExp(PATH_START + '~[A-Za-z0-9_.-]*\\/').test(s)) hits.add('home_tilde');
  if (/\$HOME(?![A-Za-z0-9_])|\$\{HOME\}|%USERPROFILE%/i.test(s)) hits.add('home_var');
  if (/(?<![A-Za-z])[A-Za-z]:[\\/]/.test(s)) hits.add('windows_path');
  if (/(?<!\\)\\\\[A-Za-z0-9_.$-]+/.test(s)) hits.add('unc_path');
  for (const u of users) {
    if (new RegExp('(?<![A-Za-z0-9_.-])' + escRe(u) + '(?![A-Za-z0-9_.-])', 'i').test(s)) { hits.add('username'); break; }
  }
  return hits;
}

// Returns names only: posix_path, file_url, home_tilde, home_var, windows_path, unc_path, username, base64:<name>.
function scanPaths(text, opts) {
  let raw = String(text === undefined || text === null ? '' : text);
  const o = opts || {};
  let user; let home;
  try { user = o.user !== undefined ? o.user : os.userInfo().username; } catch (e) { user = ''; }
  try { home = o.home !== undefined ? o.home : os.homedir(); } catch (e) { home = ''; }
  const users = [];
  for (const u of [user, home ? path.basename(String(home)) : '']) {
    const n = String(u || '').toLowerCase();
    if (n.length >= 3 && !WEAK_USERS.includes(n) && !users.includes(n)) users.push(n);
  }
  // appsec S-01: no `@` exemption here; a caller exempts only a whole `name=@<file>` value that it expands (and then scans the content)
  const forms = new Set();
  for (const base of [raw, raw.replace(/\\/g, '')]) {
    let cur = base;
    for (let k = 0; k < 3; k++) {
      forms.add(cur.normalize('NFKC'));
      cur = pctDecode(cur);
    }
  }
  const out = new Set();
  for (const f of forms) {
    for (const h of plainPathHits(f, users)) out.add(h);
    const runs = f.match(/[A-Za-z0-9+/_-]{12,}={0,2}/g) || [];
    for (const run of runs.slice(0, 200)) {
      for (let off = 0; off < 4; off++) {
        let part = run.slice(off).replace(/-/g, '+').replace(/_/g, '/').replace(/=+$/, '');
        if (part.length < 8) break;
        while (part.length % 4) part += '=';
        let dec;
        try { dec = Buffer.from(part, 'base64').toString('latin1'); } catch (e) { continue; }
        for (const seg of dec.match(/[\x20-\x7e]{4,}/g) || []) {
          for (const h of plainPathHits(seg, users)) out.add('base64:' + h);
        }
      }
    }
  }
  return Array.from(out);
}

// Files an @path argument may never read.
function fileForbidden(p) {
  const s = String(p);
  return /(^|\/)\.(ssh|aws|gnupg|company|kube|docker|netrc|npmrc)(\/|$)/.test(s) || /(^|\/)\.env(\.|$)/.test(s)
    || /\.(pem|key|p12|pfx|keystore)$/i.test(s) || /(^|\/)id_(rsa|dsa|ecdsa|ed25519)/.test(s) || /\/\.config\/(agency|tabtab)\//.test(s);
}

// ---- envelope floor ------------------------------------------------------------------------------------
// An approval request for an action in the project's envelope is always a request to the CEO, whatever a policy says.
function envelopeFloor(op, args, envelope) {
  if (op !== 'request_approval' && op !== 'request_git_action') return args;
  const env = Array.isArray(envelope) ? envelope : [];
  const out = Object.assign({}, args);
  const names = [out.action, out.git_action, out.kind].filter((x) => typeof x === 'string');
  const branch = String(out.branch || out.ref || '');
  const git = String(out.action || '');
  if (op === 'request_git_action' && /^(push|merge)/.test(git) && /(^|\/)(main|master)$/.test(branch)) names.push(git.startsWith('push') ? 'push_main' : 'merge_main');
  if (names.some((n) => env.includes(n)) || (op === 'request_git_action' && names.some((n) => ['push_main', 'merge_main'].includes(n)))) {
    out.auto = false;
    out.requires_ceo = true;
  }
  return out;
}

// ---- terminal confirmation for ceo-* ---------------------------------------------------------------------
// No environment variable changes where the answer is read (appsec S-01). Tests inject `opener` as a module
// argument (tt.js run option ttyOpen); a command line never can.
function openTerminal(opener) {
  try {
    if (typeof opener === 'function') return opener();
    const fd = fs.openSync('/dev/tty', 'r+');
    return { r: fd, w: fd };
  } catch (e) { return null; }
}
function readLine(fd) {
  const b = Buffer.alloc(1); let s = '';
  while (s.length < 64) {
    let n = 0;
    try { n = fs.readSync(fd, b, 0, 1, null); } catch (e) { break; }
    if (n === 0 || b[0] === 10) break;
    s += String.fromCharCode(b[0]);
  }
  return s;
}
// 'yes' | 'no' | 'noterm'
function confirmTty(prompt, opener) {
  const t = openTerminal(opener);
  if (!t) return 'noterm';
  try {
    try { fs.writeSync(t.w, String(prompt) + ' [y/N] '); } catch (e) { /* prompt is best effort */ }
    const line = readLine(t.r).trim();
    return /^y(es)?$/i.test(line) ? 'yes' : 'no';
  } finally { try { fs.closeSync(t.r); } catch (e) { /* ignore */ } }
}

// ---- CEO signature check for the fold ---------------------------------------------------------------------
// The public key is the one in the main worktree of this harness. No environment variable, no argument overrides it.
let PUB = null;
function ceoPubPath() {
  if (PUB) return PUB;
  const own = path.join(__dirname, 'keys', 'ceo.pub.pem');
  let found = own;
  try {
    const r = cp.spawnSync('git', ['-C', __dirname, 'rev-parse', '--git-common-dir'], { encoding: 'utf8' });
    if (r.status === 0) {
      const common = path.resolve(__dirname, r.stdout.trim());
      const main = path.join(path.dirname(common), 'harness', 'keys', 'ceo.pub.pem');
      if (path.basename(common) === '.git' && fs.existsSync(main)) found = main;
    }
  } catch (e) { /* fall back to the own copy */ }
  PUB = found;
  return PUB;
}

// c = {code, repoId, targetId, targetSha}: what the fold knows about the target. Returns {ok, why}.
function verifyCeoEvent(ev, c) {
  if (!ev || ev.actor !== 'ceo' || typeof ev.op !== 'string' || !/^ceo-/.test(ev.op)) return { ok: false, why: 'actor' };
  if (typeof ev.sig !== 'string' || !ev.sig || !ev.bind || typeof ev.bind !== 'object') return { ok: false, why: 'unsigned' };
  const b = ev.bind;
  if (!c || !c.targetId || !c.targetSha) return { ok: false, why: 'no-target' };
  if (b.code !== c.code || b.repoId !== c.repoId || b.target !== ev.key || b.targetId !== c.targetId || b.targetSha !== c.targetSha) return { ok: false, why: 'binding' };
  if (!AP.verifyEvent(ev, ceoPubPath())) return { ok: false, why: 'signature' };
  return { ok: true, why: 'valid' };
}

module.exports = {
  GATE_UNITS, GATE_OPS, STEWARD_OPS, CEO_OPS, FORBIDDEN_FLAGS,
  chooseIdentity, roleAllowed, scanSecrets, scanPaths, fileForbidden, envelopeFloor, confirmTty, ceoPubPath, verifyCeoEvent,
};
