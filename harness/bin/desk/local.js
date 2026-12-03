'use strict';
// harness/bin/desk/local.js: the local desk adapter (spec 0016, AC-9..13). Events are files on the orphan branch
// agency/desk, written through a worktree outside the repository, one commit per write, under an mkdir lock.
// Trust in a CEO event is decided by the floor (desk-floor.js); nothing here keeps a pattern list or an identity name.

const fs = require('fs');
const path = require('path');
const cp = require('child_process');
const crypto = require('crypto');
const C = require('./common.js');
const FL = require('../../desk-floor.js');

const BRANCH = 'agency/desk';
const AUTHOR = { GIT_AUTHOR_NAME: 'agency-desk', GIT_AUTHOR_EMAIL: 'desk@agency.invalid', GIT_COMMITTER_NAME: 'agency-desk', GIT_COMMITTER_EMAIL: 'desk@agency.invalid' };
const G = ['-c', 'core.hooksPath=/dev/null', '-c', 'commit.gpgsign=false'];
const git = (cwd, args, input) => C.git(cwd, G.concat(args), { input, env: AUTHOR });
const wtOf = (ctx) => path.join(ctx.cache, 'desk');

const CREATE_TYPES = {
  create_issue: 'issue', create_expectation: 'expectation', create_report: 'report', create_requirement: 'requirement', create_risk: 'risk',
  create_document: 'document', create_delivery: 'delivery', ask_question: 'question', request_approval: 'approval', request_git_action: 'approval', save_work_summary: 'report',
};
const UPDATE_TYPES = { update_issue: 'issue', update_requirement: 'requirement', update_risk: 'risk', update_delivery: 'delivery', move_issue: 'issue' };
const OTHER_WRITES = ['comment', 'withdraw_question', 'reply_to_question', 'claim_issue', 'release_claim', 'renew_claim'];
const CEO_STATE = { 'ceo-answer': 'answered', 'ceo-clarify': 'clarifying', 'ceo-accept': 'accepted', 'ceo-approve': 'approved', 'ceo-reject': 'rejected', 'ceo-done': 'done', 'ceo-apply': 'applied' };
const CEO_TYPES = { 'ceo-answer': ['question'], 'ceo-clarify': ['question'], 'ceo-approve': ['approval'], 'ceo-reject': ['approval'], 'ceo-done': ['expectation', 'issue'] };
const LIST_TYPES = { list_issues: 'issue', list_expectations: 'expectation', list_reports: 'report', list_requirements: 'requirement', list_risks: 'risk', list_documents: 'document', list_deliveries: 'delivery' };
const GET_TYPES = { get_issue: 'issue', get_question: 'question', get_approval: 'approval' };
const FREE = new Set(['title', 'body', 'answer', 'clarification', 'reply', 'heading']);

const str = (v) => (typeof v === 'string' ? v : '');
const oneLine = (s, n) => String(s).replace(/\r?\n/g, '⏎').slice(0, n);
const keyParts = (k) => { const m = /^(.*?)-?(\d+)$/.exec(k); return m ? [m[1], parseInt(m[2], 10)] : [k, 0]; };
const byKey = (a, b) => { const x = keyParts(a.key); const y = keyParts(b.key); return x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : x[1] - y[1]; };
const isCeoOp = (ev) => ev.actor === 'ceo' || /^ceo-/.test(ev.op || '');

const READ_OPS = ['get_spec', 'list_decisions', 'get_decision', 'list_available_work', 'search_records'].concat(Object.keys(LIST_TYPES), Object.keys(GET_TYPES));
const supports = (op) => Boolean(CREATE_TYPES[op] || UPDATE_TYPES[op] || OTHER_WRITES.includes(op));

// ---- branch, nonce, worktree -----------------------------------------------------------------------------
// ref reads come from files first (no git spawn, AC-40 warm path); git decides when the files cannot
const branchHead = (ctx) => { const g = C.gitDirOf(ctx.root); return g ? C.resolveRef(g.common, 'refs/heads/' + BRANCH) : null; };
const branchExists = (ctx) => Boolean(branchHead(ctx)) || git(ctx.root, ['rev-parse', '--verify', '-q', 'refs/heads/' + BRANCH]).status === 0;
// desk.json of the branch root commit, cached per branch head (the root of a given head cannot change)
function deskJsonCached(ctx) {
  const bh = branchHead(ctx);
  const f = bh ? path.join(ctx.cache, 'desk-dj-' + bh + '.json') : null;
  if (f) { try { const j = JSON.parse(fs.readFileSync(f, 'utf8')); if (deskJsonOk(j, ctx)) return j; } catch (e) { /* recompute */ } }
  const dj = deskJson(ctx);
  if (f && deskJsonOk(dj, ctx)) {
    try {
      for (const o of fs.readdirSync(ctx.cache)) if (o.startsWith('desk-dj-')) fs.rmSync(path.join(ctx.cache, o), { force: true });
      C.writeAtomic(f, JSON.stringify(dj), 0o600);
    } catch (e) { /* cache is best effort */ }
  }
  return dj;
}
function deskJson(ctx) {
  const r = git(ctx.root, ['rev-list', '--max-parents=0', BRANCH]);
  const root = r.stdout.split('\n')[0].trim();
  if (r.status !== 0 || !root) return null;
  const s = git(ctx.root, ['show', root + ':desk.json']);
  if (s.status !== 0) return null;
  try { return JSON.parse(s.stdout); } catch (e) { return null; }
}
const deskJsonOk = (dj, ctx) => dj && dj.v === 1 && dj.code === ctx.code && dj.repoId === ctx.repoId && /^[0-9a-f]{32}$/.test(dj.nonce || '');

function ensureWorktree(ctx) {
  const wt = wtOf(ctx);
  if (fs.existsSync(path.join(wt, 'desk.json'))) return;
  C.withLock(ctx.cache, () => {
    if (fs.existsSync(path.join(wt, 'desk.json'))) return;
    git(ctx.root, ['worktree', 'prune']);
    fs.rmSync(wt, { recursive: true, force: true });
    const r = git(ctx.root, ['worktree', 'add', wt, BRANCH]);
    if (r.status !== 0) throw new C.DeskError('maintenance', 'worktree');
    fs.mkdirSync(path.join(wt, 'events'), { recursive: true });
  });
}

function init(ctx) {
  C.ensureDir(ctx.cache);
  C.withLock(ctx.cache, () => {
    const reg = C.readRegistry();
    if (branchExists(ctx)) {
      const dj = deskJson(ctx);
      if (!deskJsonOk(dj, ctx)) throw new C.DeskError('config_invalid', 'foreign-desk-branch');
      const e = reg[ctx.code];
      if (!e) { reg[ctx.code] = { repoId: ctx.repoId, nonce: dj.nonce }; C.writeRegistry(reg); } else if (e.nonce !== dj.nonce || e.repoId !== ctx.repoId) throw new C.DeskError('config_invalid', 'desk-nonce');
    } else {
      const e = reg[ctx.code];
      if (e && e.repoId !== ctx.repoId) throw new C.DeskError('config_invalid', 'code-taken');
      const nonce = crypto.randomBytes(16).toString('hex');
      const blob = git(ctx.root, ['hash-object', '-w', '--stdin'], JSON.stringify({ v: 1, code: ctx.code, repoId: ctx.repoId, nonce }) + '\n').stdout.trim();
      const tree = git(ctx.root, ['mktree'], '100644 blob ' + blob + '\tdesk.json\n').stdout.trim();
      const commit = git(ctx.root, ['commit-tree', tree, '-m', 'desk: init']).stdout.trim();
      if (!blob || !tree || !commit || git(ctx.root, ['update-ref', 'refs/heads/' + BRANCH, commit]).status !== 0) throw new C.DeskError('maintenance', 'init-failed');
      reg[ctx.code] = { repoId: ctx.repoId, nonce };
      C.writeRegistry(reg);
    }
    ensureWorktree(ctx);
  });
}

// Every use of the branch: two nonces must match; a missing branch is created only when `create` is set.
function ensureDesk(ctx, create) {
  if (!branchExists(ctx)) {
    if (!create) throw new C.DeskError('config_invalid', 'desk-missing');
    init(ctx);
  }
  const dj = deskJsonCached(ctx);
  if (!deskJsonOk(dj, ctx)) throw new C.DeskError('config_invalid', 'foreign-desk-branch');
  const e = C.readRegistry()[ctx.code];
  if (!e || e.nonce !== dj.nonce || e.repoId !== ctx.repoId) throw new C.DeskError('config_invalid', 'desk-nonce');
  ensureWorktree(ctx);
}

// ---- events and fold ----------------------------------------------------------------------------------------
function loadEvents(ctx) {
  const wt = wtOf(ctx);
  const head = C.headSha(wt) || git(wt, ['rev-parse', 'HEAD']).stdout.trim();
  const cdir = path.join(ctx.cache, 'desk-cache');
  const cfile = path.join(cdir, head + '.json');
  try {
    const j = JSON.parse(fs.readFileSync(cfile, 'utf8'));
    if (j && j.head === head && Array.isArray(j.events)) return j.events;
  } catch (e) { /* rebuild */ }
  let names = [];
  try { names = fs.readdirSync(path.join(wt, 'events')).filter((f) => f.endsWith('.json')); } catch (e) { /* none */ }
  const events = [];
  for (const f of names) {
    try {
      const ev = JSON.parse(fs.readFileSync(path.join(wt, 'events', f), 'utf8'));
      if (ev && typeof ev.id === 'string' && typeof ev.op === 'string' && typeof ev.key === 'string') events.push(ev);
    } catch (e) { /* unreadable event is ignored */ }
  }
  events.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  if (head) {
    try {
      C.ensureDir(cdir);
      for (const o of fs.readdirSync(cdir)) fs.rmSync(path.join(cdir, o), { force: true });
      C.writeAtomic(cfile, JSON.stringify({ head, events }), 0o600);
    } catch (e) { /* cache is best effort */ }
  }
  return events;
}

// Decisions of docs/KARARLAR.md on the default branch ref (not the working tree).
function readDecisions(ctx) {
  let ref = 'main';
  if (git(ctx.root, ['rev-parse', '--verify', '-q', 'refs/remotes/origin/HEAD']).status === 0) ref = 'origin/HEAD';
  const r = git(ctx.root, ['show', ref + ':docs/KARARLAR.md']);
  const out = { decisions: new Map(), legacy: [] };
  if (r.status !== 0) return out;
  const lines = r.stdout.split('\n');
  const heads = [];
  lines.forEach((l, i) => { if (/^## /.test(l)) heads.push(i); });
  heads.forEach((start, n) => {
    const end = n + 1 < heads.length ? heads[n + 1] : lines.length;
    const text = lines.slice(start, end).join('\n').replace(/\n+$/, '');
    const m = /^## D-(\d+) — (\d{4}-\d{2}-\d{2}) — (.+)$/.exec(lines[start]);
    if (!m) { out.legacy.push({ line: start + 1, heading: lines[start].slice(3) }); return; }
    const key = 'D-' + m[1];
    const sup = /^Supersedes:\s*D-(\d+)/m.exec(text);
    out.decisions.set(key, { key, type: 'decision', date: m[2], title: m[3], sha: C.sha256(text), supersedes: sup ? 'D-' + sup[1] : null });
  });
  for (const d of out.decisions.values()) if (d.supersedes && out.decisions.has(d.supersedes)) out.decisions.get(d.supersedes).superseded_by = d.key;
  return out;
}

function applyEvent(S, ev) {
  const a = ev.args || {}; const pos = Array.isArray(a._) ? a._ : [];
  const T = CREATE_TYPES[ev.op];
  if (T) {
    if (!S.recs.has(ev.key)) S.recs.set(ev.key, { key: ev.key, type: T, state: T === 'approval' ? 'pending' : 'open', title: str(a.title !== undefined ? a.title : pos[0]), body: str(a.body !== undefined ? a.body : pos[1]), at: ev.at });
    return;
  }
  const r = S.recs.get(ev.key);
  if (!r) return;
  const st = a.state !== undefined ? a.state : (ev.op === 'move_issue' ? pos[1] : undefined);
  if (UPDATE_TYPES[ev.op]) {
    if (typeof st === 'string' && /^[a-z_]+$/.test(st)) r.state = st;
    if (a.title !== undefined) r.title = str(a.title);
    if (a.body !== undefined) r.body = str(a.body);
  } else if (ev.op === 'withdraw_question') r.state = 'withdrawn';
  else if (ev.op === 'reply_to_question') { r.state = 'replied'; r.reply = str(a.body !== undefined ? a.body : pos[1]); } else if (ev.op === 'comment') r.comments = (r.comments || 0) + 1;
  else if (ev.op === 'claim_issue' || ev.op === 'renew_claim') r.claimed = 'yes';
  else if (ev.op === 'release_claim') r.claimed = '-';
}

function targetOf(S, key) {
  if (/^D-\d+$/.test(key)) {
    const d = S.decisions().decisions.get(key);
    return d ? { id: key, sha: d.sha, type: 'decision' } : null;
  }
  const cre = S.create.get(key); const rec = S.recs.get(key);
  return cre && rec ? { id: cre.id, sha: C.sha256(C.canonicalJson(cre)), type: rec.type } : null;
}

function fold(ctx, events) {
  let dec = null;
  const S = { recs: new Map(), create: new Map(), accepted: new Set(), unsigned: 0, ceoSeen: new Set(), decisions: () => dec || (dec = readDecisions(ctx)) };
  for (const ev of events) if (!isCeoOp(ev) && CREATE_TYPES[ev.op] && !S.create.has(ev.key)) S.create.set(ev.key, ev);
  for (const ev of events) {
    if (isCeoOp(ev)) {
      const t = targetOf(S, ev.key);
      const v = FL.verifyCeoEvent(ev, { code: ctx.code, repoId: ctx.repoId, targetId: t && t.id, targetSha: t && t.sha });
      const dup = S.ceoSeen.has(ev.key + '|' + ev.op);
      if (!v.ok || dup || !CEO_STATE[ev.op]) { S.unsigned++; continue; }
      S.ceoSeen.add(ev.key + '|' + ev.op);
      const text = str(Array.isArray(ev.args && ev.args._) ? ev.args._[1] : '');
      if (ev.op === 'ceo-accept') { S.accepted.add(ev.key); continue; }
      const r = S.recs.get(ev.key);
      if (!r) continue;
      r.state = CEO_STATE[ev.op];
      if (ev.op === 'ceo-answer') r.answer = text;
      if (ev.op === 'ceo-clarify') r.clarification = text;
    } else applyEvent(S, ev);
  }
  return S;
}

const load = (ctx) => { const events = loadEvents(ctx); return { events, S: fold(ctx, events) }; };

function nextKey(ctx, events) {
  let max = 0;
  const re = new RegExp('^' + ctx.code + '-(\\d+)$');
  for (const ev of events) { const m = re.exec(ev.key); if (m) max = Math.max(max, parseInt(m[1], 10)); }
  return ctx.code + '-' + (max + 1);
}

// ---- view and commit ------------------------------------------------------------------------------------------
function renderView(ctx, S) {
  const recs = Array.from(S.recs.values()).sort(byKey);
  const sec = (title, pred) => {
    const rows = recs.filter(pred).map((r) => '- ' + r.key + ' · ' + oneLine(r.title, 120));
    return ['## ' + title, ''].concat(rows.length ? rows : ['(none)'], ['']);
  };
  return ['# DESK ' + ctx.code, '', 'Generated from the events on ' + BRANCH + '. Do not edit.', ''].concat(
    sec('Open questions', (r) => r.type === 'question' && r.state === 'open'),
    sec('Pending approvals', (r) => r.type === 'approval' && r.state === 'pending'),
    sec('Open expectations', (r) => r.type === 'expectation' && r.state === 'open'),
  ).join('\n');
}

function writeView(ctx, S) {
  const dir = path.join(wtOf(ctx), 'view');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'DESK.md'), renderView(ctx, S));
}

function commitAll(ctx, subject) {
  const wt = wtOf(ctx);
  git(wt, ['add', '-A']);
  if (git(wt, ['status', '--porcelain']).stdout.trim() === '') return true;
  return git(wt, ['commit', '-q', '-m', subject]).status === 0;
}

function appendEvent(ctx, ev, events) {
  const wt = wtOf(ctx);
  const file = path.join(wt, 'events', ev.id + '.json');
  fs.mkdirSync(path.join(wt, 'events'), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(ev, null, 2) + '\n');
  const all = events.concat([ev]).sort((a, b) => (a.id < b.id ? -1 : 1));
  const S = fold(ctx, all);
  writeView(ctx, S);
  if (!commitAll(ctx, 'desk: ' + ev.op + ' ' + ev.key)) { fs.rmSync(file, { force: true }); throw new C.DeskError('maintenance', 'commit-failed'); }
  return S;
}

function notifyQuestion(ctx, key, title) {
  if (process.env.COMPANY_NOTIFY === 'off') return;
  const n = path.join(ctx.harness, 'notify.js');
  if (!fs.existsSync(n)) return;
  try { cp.spawnSync(process.execPath, [n, 'DESK: question ' + key, oneLine(title, 100)], { stdio: 'ignore', timeout: 5000 }); } catch (e) { /* a missed notification never blocks a write */ }
}

// ---- writes -----------------------------------------------------------------------------------------------------
function write(ctx, op, req) {
  if (!supports(op)) throw new C.DeskError('not_supported', op);
  const a = req.args || { _: [] }; const pos = a._ || [];
  let created = null;
  const res = C.withLock(ctx.cache, () => {
    ensureDesk(ctx, true);
    const { events, S } = load(ctx);
    const dup = events.find((e) => e.idem === req.idem && !isCeoOp(e));
    if (dup) { const r = S.recs.get(dup.key); return { key: dup.key, state: r ? r.state : 'open' }; }
    let key;
    if (CREATE_TYPES[op]) {
      if (!str(a.title !== undefined ? a.title : pos[0]).trim()) throw new C.DeskError('validation_failed');
      key = nextKey(ctx, events);
    } else {
      key = pos[0];
      if (!key) throw new C.DeskError('validation_failed');
      const r = S.recs.get(key);
      if (!r) throw new C.DeskError('not_found', key);
      if (UPDATE_TYPES[op] && r.type !== UPDATE_TYPES[op]) throw new C.DeskError('validation_failed', key);
      const st = a.state !== undefined ? a.state : (op === 'move_issue' ? pos[1] : undefined);
      if (st !== undefined && !/^[a-z_]+$/.test(String(st))) throw new C.DeskError('validation_failed', key);
      if (op === 'move_issue' && st === undefined) throw new C.DeskError('validation_failed', key);
    }
    const ev = { v: 1, id: C.ulid(), key, op, args: a, actor: 'agent', agent_type: req.agentType || null, session: req.session || 'cli', at: new Date().toISOString(), idem: req.idem };
    const S2 = appendEvent(ctx, ev, events);
    if (op === 'ask_question') created = { key, title: str(a.title !== undefined ? a.title : pos[0]) };
    return { key, state: S2.recs.get(key).state };
  });
  if (created) notifyQuestion(ctx, created.key, created.title);
  return res;
}

// CEO events: prepare (read only), the caller confirms and signs, then append under the lock.
function ceo(ctx, op, args, hooks) {
  const pos = args._ || [];
  const key = pos[0];
  if (!key || !CEO_STATE[op]) throw new C.DeskError('validation_failed');
  const text = pos.slice(1).join(' ');
  if ((op === 'ceo-answer' || op === 'ceo-clarify') && !text.trim()) throw new C.DeskError('validation_failed', key);
  ensureDesk(ctx, false);
  const first = load(ctx);
  const t = targetOf(first.S, key);
  if (!t) throw new C.DeskError('not_found', key);
  if (CEO_TYPES[op] && !CEO_TYPES[op].includes(t.type)) throw new C.DeskError('validation_failed', key);
  if (op === 'ceo-accept' && t.type !== 'decision') throw new C.DeskError('validation_failed', key);
  const ev = {
    v: 1, id: C.ulid(), key, op, args: { _: [key].concat(text ? [text] : []) }, actor: 'ceo', agent_type: null, session: hooks.session || 'cli',
    at: new Date().toISOString(), idem: C.idemKey(ctx.code, op, { _: [key].concat(text ? [text] : []) }, 'ceo-' + C.ulid()),
    bind: { code: ctx.code, repoId: ctx.repoId, target: key, targetId: t.id, targetSha: t.sha },
  };
  const rec = first.S.recs.get(key);
  if (!hooks.confirm('CEO ' + op + ' ' + key + (rec ? ' (' + oneLine(rec.title, 60) + ')' : '') + (text ? ': ' + oneLine(text, 120) : ''))) throw new C.DeskError('agent_not_allowed');
  const sig = hooks.sign(ev);
  if (!sig) throw new C.DeskError('agent_not_allowed');
  ev.sig = sig;
  return C.withLock(ctx.cache, () => {
    ensureDesk(ctx, false);
    const { events, S } = load(ctx);
    const t2 = targetOf(S, key);
    if (!t2 || t2.id !== t.id || t2.sha !== t.sha) throw new C.DeskError('version_conflict', key);
    const S2 = appendEvent(ctx, ev, events);
    const r = S2.recs.get(key);
    return { key, state: S2.accepted.has(key) ? 'accepted' : (r ? r.state : CEO_STATE[op]) };
  });
}

// ---- reads --------------------------------------------------------------------------------------------------------
const val = (f, v) => {
  if (v === undefined || v === null || v === '') return '-';
  if (FREE.has(f)) return '"untrusted:' + oneLine(v, 120).replace(/"/g, "'") + '"';
  return String(v).replace(/\s+/g, '_');
};
const line = (rec, fields) => rec.key + ' ' + fields.map((f) => f + '=' + val(f, rec[f])).join(' ');

function read(ctx, op, req) {
  if (!READ_OPS.includes(op)) throw new C.DeskError('not_supported', op);
  const fields = req.fields || ['state', 'title'];
  const limit = req.limit || 20;
  const pos = (req.args && req.args._) || [];
  const fl = fields.filter((f) => f !== 'key');
  if (op === 'get_spec') return getSpec(ctx, pos[0]);
  if (op === 'list_decisions' || op === 'get_decision') {
    const d = readDecisions(ctx);
    const acc = ctx.accepted || new Set();
    const rows = Array.from(d.decisions.values()).sort(byKey).map((x) => Object.assign({}, x, { state: acc.has(x.key) ? 'accepted' : 'recorded' }));
    if (op === 'get_decision') {
      const r = rows.find((x) => x.key === pos[0]);
      if (!r) throw new C.DeskError('not_found', pos[0] || '-');
      return line(r, fl);
    }
    return rows.map((r) => line(r, fl)).concat(d.legacy.map((l) => 'legacy line=' + l.line + ' heading=' + val('heading', l.heading))).slice(0, limit).join('\n');
  }
  ensureDesk(ctx, false);
  const { S } = load(ctx);
  const recs = Array.from(S.recs.values()).sort(byKey);
  if (LIST_TYPES[op]) return recs.filter((r) => r.type === LIST_TYPES[op]).slice(0, limit).map((r) => line(r, fl)).join('\n');
  if (GET_TYPES[op]) {
    const r = S.recs.get(pos[0]);
    if (!r || r.type !== GET_TYPES[op]) throw new C.DeskError('not_found', pos[0] || '-');
    return line(r, fl);
  }
  if (op === 'list_available_work') return recs.filter((r) => r.type === 'issue' && r.state === 'open' && !r.claimed).slice(0, limit).map((r) => line(r, fl)).join('\n');
  if (op === 'search_records') {
    const q = String(pos[0] || '').toLowerCase();
    if (!q) throw new C.DeskError('validation_failed');
    return recs.filter((r) => (r.title + ' ' + r.body).toLowerCase().includes(q)).slice(0, limit).map((r) => line(r, fl)).join('\n');
  }
  throw new C.DeskError('not_supported', op);
}

// Decision state needs the fold (accepted set); computed on demand for the read above.
function decisionsWithState(ctx) {
  if (!branchExists(ctx)) { ctx.accepted = new Set(); return; }
  ensureDesk(ctx, false);
  ctx.accepted = load(ctx).S.accepted;
}

function getSpec(ctx, id) {
  const m = /^spec-(\d{4})$/.exec(id || '');
  if (!m) throw new C.DeskError('validation_failed');
  for (const sub of ['active', 'draft']) {
    const dir = path.join(ctx.root, 'specs', sub);
    let names = [];
    try { names = fs.readdirSync(dir).filter((f) => f.startsWith(m[1] + '-') && f.endsWith('.md')); } catch (e) { continue; }
    if (!names.length) continue;
    const rel = path.join('specs', sub, names[0]);
    const buf = fs.readFileSync(path.join(ctx.root, rel));
    const AP = require('../../approval.js');
    const [ok] = AP.verifyBuffer(rel, buf, path.join(ctx.root, 'approvals'), FL.ceoPubPath());
    return id + ' sha12=' + C.sha12(buf) + ' approved=' + (ok ? 'APPROVED' : 'NOT_APPROVED') + ' state=' + sub;
  }
  throw new C.DeskError('not_found', id);
}

// ---- maintenance commands ----------------------------------------------------------------------------------------
function view(ctx) {
  return C.withLock(ctx.cache, () => {
    ensureDesk(ctx, false);
    const { S } = load(ctx);
    writeView(ctx, S);
    commitAll(ctx, 'desk: view');
    return 'view ok';
  });
}

function summary(ctx) {
  if (!branchExists(ctx)) return null;
  ensureDesk(ctx, false);
  const { events, S } = load(ctx);
  const recs = Array.from(S.recs.values()).sort(byKey);
  const open = (type) => recs.filter((r) => r.type === type && r.state === 'open').map((r) => r.key);
  return { events: events.length, unsigned: S.unsigned, answered: recs.filter((r) => r.type === 'question' && r.state === 'answered').map((r) => r.key), openS: open('question'), openB: open('expectation') };
}

function doctor(ctx) {
  const lines = [];
  const s = summary(ctx);
  if (!s) return ['desk: backend=local code=' + ctx.code + ' not initialised (run: tt init)'];
  lines.push('desk: backend=local code=' + ctx.code + ' events=' + s.events);
  if (s.unsigned) lines.push('warn: unsigned_ceo_event ' + s.unsigned);
  return lines;
}

function exportAll(ctx) {
  ensureDesk(ctx, false);
  return load(ctx).events.map((e) => JSON.stringify(e)).join('\n');
}

module.exports = { name: 'local', formatsReads: true, init, write, ceo, read: (ctx, op, req) => { if (op === 'list_decisions' || op === 'get_decision') decisionsWithState(ctx); return read(ctx, op, req); }, view, summary, doctor, exportAll, supports, registry: () => ({ writes: Object.keys(CREATE_TYPES).concat(Object.keys(UPDATE_TYPES), OTHER_WRITES), reads: READ_OPS.slice() }) };
