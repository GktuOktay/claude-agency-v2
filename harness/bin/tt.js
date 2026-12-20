#!/usr/bin/env node
'use strict';
// harness/bin/tt.js: the desk port CLI (spec 0016, appendix 7.2).
//   node harness/bin/tt.js <op> [positional...] [--name value...] [--fields a,b] [--limit n] [--json-args file]
// Exit: 0 ok, 1 backend or validation error, 2 usage / unknown op / forbidden flag, 3 queued, 4 refused locally.
// The checks that matter (secret scan, envelope floor, terminal confirmation, identity, CEO signature) are called
// from harness/desk-floor.js; this file holds no copy of them.

const fs = require('fs');
const os = require('os');
const path = require('path');
const C = require('./desk/common.js');
const FL = require('../desk-floor.js');
const CFG = require('./agency-config.js');

const HARNESS = path.resolve(__dirname, '..');
const ROOT = path.resolve(HARNESS, '..');
const LOCAL_CMDS = ['init', 'doctor', 'digest', 'flush', 'export', 'view'];
// `prune` is handled before op lookup (exec): it is not a port op, so it is not listed by `ops` (AC-1 count)

function snapshot() {
  try { return JSON.parse(fs.readFileSync(path.join(HARNESS, 'desk', 'tabtab-tools.snapshot.json'), 'utf8')).tools; } catch (e) { return []; }
}
const opNames = () => snapshot().map((t) => t.name).concat(LOCAL_CMDS, FL.CEO_OPS);
const err = (code, key) => ({ code: C.exitOf(code), out: 'ERR ' + code + ' ' + (key || '-') });

function buildCtx(cwd, opts) {
  const top = C.repoTop(cwd);
  if (!top) throw new C.DeskError('config_invalid');
  const file = path.join(top, '.agency', 'project.yml');
  if (!fs.existsSync(file)) throw new C.DeskError('config_invalid');
  let eff;
  try { eff = CFG.effectiveOf(file, 'project', ROOT); } catch (e) { throw new C.DeskError('config_invalid'); }
  const code = eff.project && eff.project.code;
  if (!code) throw new C.DeskError('config_invalid');
  const main = C.mainWorktree(top);
  const repoId = C.sha12(main);
  return {
    cwd, root: top, main, repoId, code, backend: (eff.desk && eff.desk.backend) || 'local', envelope: eff.envelope || [], harness: HARNESS,
    cache: path.join(C.cacheRoot(), repoId), session: process.env.CLAUDE_SESSION_ID || 'cli', opts,
  };
}

function pickAdapter(ctx, opts) {
  if (opts.adapter) return opts.adapter;
  if (ctx.backend === 'local') return require('./desk/local.js');
  try { return require('./desk/tabtab.js'); } catch (e) { throw new C.DeskError('not_supported'); }
}

function secretCheck(args) {
  const text = C.strings(args).join('\n');
  if (FL.scanSecrets(text).length) throw new C.DeskError('secret_in_payload');
}

function loadJsonArgs(file, args) {
  let j;
  try { j = JSON.parse(C.readAtFile('@' + file, FL.fileForbidden)); } catch (e) { throw new C.DeskError('validation_failed'); }
  if (!j || typeof j !== 'object' || Array.isArray(j)) throw new C.DeskError('validation_failed');
  const out = Object.assign({ _: args._.slice() }, args);
  for (const k of Object.keys(j)) out[k] = k === '_' && Array.isArray(j[k]) ? j[k].map(String) : (typeof j[k] === 'string' ? j[k] : JSON.stringify(j[k]));
  return out;
}

// An entry is invalid when its MAC, role, secret scan or path scan fails (spec 0017 §7.2 Drain).
function entryInvalid(key, e) {
  if (!e || !key || !C.macValid(key, e) || !FL.roleAllowed(e.role, e.op)) return 'queue_invalid';
  const text = C.strings(e.args).join('\n');
  if (FL.scanSecrets(text).length) return 'queue_invalid';
  if (C.pathKind(text)) return 'path_in_payload';
  return null;
}

function flush(ctx, adapter) {
  const rows = C.queueList(ctx.cache);
  const key = C.queueKey(false);
  let sent = 0; let rejected = 0;
  for (const row of rows) {
    const e = row.entry;
    if (entryInvalid(key, e)) { rejected++; continue; }
    // one lock per entry, so a queueAdd waits for one send at most; unlink only after write returned
    try {
      C.withLock(ctx.cache, () => {
        adapter.write(ctx, e.op, { args: e.args, idem: e.idem, role: e.role, tokenRole: e.tokenRole, session: ctx.session, agentType: null });
        fs.unlinkSync(row.file);
      });
      sent++;
    } catch (x) { if (x instanceof C.Unreachable) break; throw x; }
  }
  const lines = ['flush sent=' + sent + ' kept=' + (rows.length - sent)];
  if (rejected) lines.push('warn: queue_rejected ' + rejected);
  return lines.join('\n');
}

const STALE_MS = 7 * 86400000;
const OVER_CAP = 200;
const listFiles = (dir, re) => { try { return fs.readdirSync(dir).filter((f) => re.test(f)); } catch (e) { return []; } };

const CODE_NAME = /^[a-z_]{1,40}$/;
const CODES_SHOWN = 3;

// spec 0035 CB-8: the closed code names of the stored rejected records, most frequent first (ties by name), at most 3, then
// `+<k>` for the k further names. A record that cannot be read, or whose code is not a closed name, counts as `unreadable`.
function rejectedCodes(cache, extraInvalid) {
  const dir = path.join(cache, 'rejected');
  const n = {};
  const add = (c) => { n[c] = (n[c] || 0) + 1; };
  for (const f of listFiles(dir, /\.json$/)) {
    let c = null;
    try { const r = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); c = r && typeof r.code === 'string' ? r.code : null; } catch (e) { c = null; }
    add(c !== null && CODE_NAME.test(c) ? c : 'unreadable');
  }
  for (let i = 0; i < extraInvalid; i++) add('queue_invalid');
  const names = Object.keys(n).sort((a, b) => n[b] - n[a] || (a < b ? -1 : a > b ? 1 : 0));
  if (!names.length) return null;
  const shown = names.slice(0, CODES_SHOWN).map((c) => c + '=' + n[c]);
  if (names.length > CODES_SHOWN) shown.push('+' + (names.length - CODES_SHOWN));
  return 'warn: rejected_codes ' + shown.join(',');
}

function digest(ctx, adapter, now) {
  // spec 0035 CB-7: on tabtab the server-side figures are not read; they print as `?`, never 0
  const remote = ctx.backend === 'tabtab';
  const s = !remote && adapter.summary ? adapter.summary(ctx) : null;
  const rows = C.queueList(ctx.cache);
  const key = C.queueKey(false);
  let invalid = 0; let stale = 0;
  for (const r of rows) {
    if (entryInvalid(key, r.entry)) { invalid++; continue; }
    const at = Date.parse(r.entry.at);
    if (Number.isFinite(at) && now - at >= STALE_MS) stale++;
  }
  const rej = listFiles(path.join(ctx.cache, 'rejected'), /\.json$/).length;
  const quar = listFiles(path.join(ctx.cache, 'quarantine'), /\.json$/).length;
  const list = (a) => (a.length ? ' (' + a.slice(0, 5).join(',') + (a.length > 5 ? ',+' + (a.length - 5) : '') + ')' : '');
  const q = (v) => (remote ? '?' : v);
  const lines = ['desk: answers ' + q(s ? s.answered.length : 0) + (s ? list(s.answered) : '') + ' · open S ' + q(s ? s.openS.length : 0) + ' · open B ' + q(s ? s.openB.length : 0) + ' · queue ' + rows.length + ' · rejected ' + (rej + invalid)];
  if (remote && rej + invalid > 0) { const rc = rejectedCodes(ctx.cache, invalid); if (rc) lines.push(rc); }
  if (s && s.unsigned) lines.push('warn: unsigned_ceo_event ' + s.unsigned);
  if (rej > OVER_CAP) lines.push('warn: rejected_over_cap');
  if (stale) lines.push('warn: queue_stale ' + stale);
  if (quar) lines.push('warn: queue_quarantined ' + quar);
  if (rows.length >= C.QUEUE_CAP) lines.push('warn: queue_full');
  return lines.slice(0, 6).join('\n');
}

// ---- prune (spec 0017 §7.2): the only deletion primitive; closed names, lstat, no file-selecting argument ------------
const SUMMARY_MAX = 1000;
const LOG_MAX = 2000;
const DAY = 86400000;
const iso = (ms) => new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z');
const safeToken = (v, re) => (typeof v === 'string' && re.test(v) ? v : '?');

function prune(ctx, o, clear) {
  const now = (o.now || Date.now)();
  const opKnown = new Set(opNames());
  const dirs = { rejected: path.join(ctx.cache, 'rejected'), queue: path.join(ctx.cache, 'queue'), quarantine: path.join(ctx.cache, 'quarantine') };
  const summaryFile = path.join(ctx.cache, 'rejected-summary.log');
  const step = (name, fn) => { try { return fn(); } catch (e) { if (e instanceof C.DeskError) throw e; throw new C.DeskError('prune_io', name); } };
  // closed names, regular files only (lstat): symlinks, directories and other names are never listed
  const names = (dir, re) => {
    let all = []; try { all = fs.readdirSync(dir); } catch (e) { return []; }
    return all.filter((n) => { if (!re.test(n)) return false; try { return fs.lstatSync(path.join(dir, n)).isFile(); } catch (e) { return false; } });
  };
  const ageOf = (n) => { const t = C.ulidMs(n); return t === null ? 0 : Math.max(0, now - t); };
  const timeOf = (n) => { const t = C.ulidMs(n); return t === null || t > now ? now : t; };
  const byAge = (a, b) => timeOf(a) - timeOf(b) || (a < b ? -1 : a > b ? 1 : 0);
  const sumLine = (n, op, key, code, kind) => fs.appendFileSync(summaryFile, iso(timeOf(n)) + ' ' + op + ' ' + key + ' ' + code + ' ' + kind + '\n', { mode: 0o600 });
  const out = { rejected: 0, quarantined: 0, expired: 0, sanitized: 0 };

  // (1) list names once
  const rej = step('list', () => names(dirs.rejected, C.ULID_FILE).sort(byAge));
  const que = step('list', () => names(dirs.queue, C.QUEUE_FILE).sort());
  const qua = step('list', () => names(dirs.quarantine, C.ULID_FILE).sort(byAge));

  // (2) invalid queue entries -> quarantine, with a rejected record
  step('quarantine', () => {
    const key = C.queueKey(false);
    if (!key) return;
    for (const n of que) {
      const file = path.join(dirs.queue, n);
      let e = null; try { e = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (x) { e = null; }
      const bad = entryInvalid(key, e);
      if (!bad) continue;
      const id = C.ulid(now) + '.json';
      const op = e && typeof e.op === 'string' && opKnown.has(e.op) ? e.op : '?';
      const first = e && e.args && Array.isArray(e.args._) ? e.args._[0] : '-';
      const k = C.keyLabel(first);
      const code = bad === 'path_in_payload' ? 'path_in_payload' : 'queue_invalid';
      C.ensureDir(dirs.quarantine); C.ensureDir(dirs.rejected);
      sumLine(id, op, k, code, 'quarantine');
      fs.renameSync(file, path.join(dirs.quarantine, id));
      const rid = C.ulid(now) + '.json';
      fs.writeFileSync(path.join(dirs.rejected, rid), JSON.stringify({ op, key: k, code }), { mode: 0o600 });
      rej.push(rid); qua.push(id);
      out.quarantined++;
    }
  });

  // (3) quarantine at 30 days or more (all of it with --quarantine-clear)
  step('quarantine_expire', () => {
    for (const n of qua) {
      if (!clear && ageOf(n) < 30 * DAY) continue;
      sumLine(n, '?', '-', 'queue_invalid', 'quarantine');
      fs.unlinkSync(path.join(dirs.quarantine, n));
      out.expired++;
    }
  });

  // (4) rejected records: 30 days or more, then the oldest down to 200
  const keep = [];
  step('rejected_expire', () => {
    const left = [];
    for (const n of rej.slice().sort(byAge)) { if (ageOf(n) >= 30 * DAY) { removeRejected(n); } else left.push(n); }
    while (left.length > OVER_CAP) removeRejected(left.shift());
    keep.push.apply(keep, left);
  });
  function removeRejected(n) {
    const file = path.join(dirs.rejected, n);
    let r = null; try { r = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { r = null; }
    const op = r && typeof r.op === 'string' && opKnown.has(r.op) ? r.op : '?';
    const key = r ? C.keyLabel(r.key) : '?';
    sumLine(n, op, key, safeToken(r && r.code, /^[a-z_]{1,40}$/), 'rejected');
    fs.unlinkSync(file);
    out.rejected++;
  }

  // (5) records that hit the path scan lose `line` and their key
  step('sanitize', () => {
    for (const n of keep) {
      const file = path.join(dirs.rejected, n);
      const text = fs.readFileSync(file, 'utf8');
      if (!C.pathKind(text)) continue;
      let r = null; try { r = JSON.parse(text); } catch (e) { r = null; }
      const op = r && typeof r.op === 'string' && opKnown.has(r.op) ? r.op : '?';
      fs.writeFileSync(file, JSON.stringify({ op, key: '?', code: safeToken(r && r.code, /^[a-z_]{1,40}$/) }), { mode: 0o600 });
      out.sanitized++;
    }
  });

  // (6) trim the summary and hook.log to their newest lines
  step('trim', () => {
    for (const [f, max] of [[summaryFile, SUMMARY_MAX], [path.join(ctx.cache, 'hook.log'), LOG_MAX]]) {
      let t; try { if (!fs.lstatSync(f).isFile()) continue; t = fs.readFileSync(f, 'utf8'); } catch (e) { continue; }
      const ls = t.split('\n'); if (ls[ls.length - 1] === '') ls.pop();
      if (ls.length > max) fs.writeFileSync(f, ls.slice(ls.length - max).join('\n') + '\n', { mode: 0o600 });
    }
  });
  return 'prune rejected=' + out.rejected + ' quarantined=' + out.quarantined + ' expired=' + out.expired + ' sanitized=' + out.sanitized;
}

// the shared scan of a write's arguments before send and queueAdd: secrets exit 4, a path or username exit 1
function scanArgs(args) {
  const text = C.strings(args).join('\n');
  if (FL.scanSecrets(text).length) throw new C.DeskError('secret_in_payload');
  const k = C.pathKind(text);
  if (k) throw new C.DeskError(k === 'path' ? 'path_in_payload' : 'username_in_payload');
}

// hookUnit is a parameter, never read from opts: only the hook's claimed runner passes it (final guard round, item 3).
function exec(argv, opts, hookUnit) {
  if (argv[0] === 'prune') {
    // closed argument list: nothing selects a file; the hook never reaches it (DENY) and a hook identity is refused here too
    const rest = argv.slice(1).map(String);
    if (rest.length > 1 || (rest.length === 1 && rest[0] !== '--quarantine-clear')) return { code: 2, out: 'usage: prune [--quarantine-clear]' };
    if (hookUnit) return err('agent_not_allowed');
    const clear = rest.length === 1;
    if (clear && FL.confirmTty('Remove every file in quarantine/?', opts.ttyOpen) !== 'yes') return err('tty_required');
    const pctx = buildCtx(opts.cwd || process.cwd(), opts);
    return { code: 0, out: C.withLock(pctx.cache, () => prune(pctx, opts, clear)) };
  }
  const p = C.parseArgv(argv);
  if (p.forbidden) return { code: 2, out: 'usage: ' + p.forbidden + ' is not accepted; identity comes from the harness' };
  if (!p.op) return { code: 2, out: 'ERR unknown_op -' };
  if (p.op === 'ops') return { code: 0, out: opNames().join('\n') };
  const snap = snapshot();
  const names = new Set(opNames());
  if (!names.has(p.op)) return { code: 2, out: 'ERR unknown_op -' };
  const op = p.op;
  const isCeo = FL.CEO_OPS.includes(op);
  const isWrite = snap.some((t) => t.name === op && t.write);
  if (isCeo && (p.jsonArgs || C.anyAtRef(p.args))) return { code: 2, out: 'usage: ' + op + ' takes inline arguments only' };

  const ctx = buildCtx(opts.cwd || process.cwd(), opts);
  const adapter = pickAdapter(ctx, opts);
  const id = FL.chooseIdentity({ hookUnit: hookUnit || null, op });

  if (isWrite && !FL.roleAllowed(id.role, op)) return err('agent_not_allowed');

  if (op === 'init') { if (!adapter.init) throw new C.DeskError('not_supported'); adapter.init(ctx); return { code: 0, out: 'init ok ' + ctx.code }; }
  if (op === 'doctor') {
    const lines = adapter.doctor ? adapter.doctor(ctx) : ['desk: backend=' + ctx.backend + ' code=' + ctx.code];
    const dk = C.queueKey(false);
    const rj = C.queueList(ctx.cache).filter((r) => entryInvalid(dk, r.entry)).length;
    if (rj) lines.push('warn: queue_rejected ' + rj);
    return { code: 0, out: lines.join('\n') };
  }
  if (op === 'digest') return { code: 0, out: digest(ctx, adapter, (opts.now || Date.now)()) };
  if (op === 'flush') return { code: 0, out: flush(ctx, adapter) };
  if (op === 'view') { if (!adapter.view) throw new C.DeskError('not_supported'); return { code: 0, out: adapter.view(ctx) }; }
  // export: raw event text is untrusted data (appsec I-1): every line carries the prefix
  if (op === 'export') { if (!adapter.exportAll) throw new C.DeskError('not_supported'); return { code: 0, out: String(adapter.exportAll(ctx)).split('\n').filter((l) => l !== '').map((l) => 'untrusted:' + l).join('\n') }; }

  let args = p.args;
  if (p.jsonArgs) args = loadJsonArgs(p.jsonArgs, args);
  args = C.expandArgs(args, FL.fileForbidden);
  if (isWrite || isCeo) scanArgs(args); else secretCheck(args);

  if (isCeo) {
    if (!adapter.ceo) throw new C.DeskError('not_supported');
    const keyPath = path.join(os.homedir(), '.company', 'keys', 'ceo.key.pem');
    const hooks = {
      session: ctx.session,
      confirm: (prompt) => FL.confirmTty(prompt, opts.ttyOpen) === 'yes',
      sign: (ev) => C.signViaApproval(HARNESS, ev, keyPath),
    };
    const r = adapter.ceo(ctx, op, args, hooks);
    return { code: 0, out: r.key + ' ' + r.state };
  }

  if (!isWrite) {
    try {
      const out = adapter.read(ctx, op, { args, fields: p.fields, limit: p.limit });
      // an adapter that does not format its own reads gets the port formatter (REQ-4, appsec S-03)
      return { code: 0, out: adapter.formatsReads === true ? out : C.formatRead(out, p.fields, p.limit) };
    } catch (e) { if (e instanceof C.Unreachable) return err('unreachable'); throw e; }
  }

  args = FL.envelopeFloor(op, args, ctx.envelope);
  const idem = C.idemKey(ctx.code, op, args, ctx.session);
  const req = { args, idem, role: id.role, tokenRole: id.tokenRole, session: ctx.session, agentType: id.unit, harness: HARNESS };
  try {
    const r = adapter.write(ctx, op, req);
    return { code: 0, out: r.key + ' ' + r.state };
  } catch (e) {
    if (!(e instanceof C.Unreachable)) throw e;
    const q = C.queueAdd(ctx.cache, { op, args, idem, role: id.role, tokenRole: id.tokenRole, at: new Date().toISOString() });
    return { code: 3, out: op + ' queued q=' + q + (e.reason ? ' reason=' + e.reason : '') };
  }
}

function guarded(argv, opts, hookUnit) {
  opts = opts || {};
  try { return exec(argv, opts, hookUnit); } catch (e) {
    if (e instanceof C.DeskError) return err(e.code, e.key);
    if (e instanceof C.Unreachable) return err('unreachable');
    return err('maintenance', 'internal');
  }
}

// The public entry: the caller never chooses the identity; opts.hookUnit is ignored (the default identity applies).
function run(argv, opts) { return guarded(argv, opts, null); }

// The gate identity is reachable only from the SubagentStop hook (harness/desk-hook.js). The hook claims a private runner
// once per process, while it is still loading, by handing over its own module record; any other caller gets null. This
// closes the public API path; in-process code that forges a module record, reads a token file or calls the hook with a
// forged payload is a known gap (harness/README.md, Bilinen boşluklar).
const HOOK_FILE = path.join(HARNESS, 'desk-hook.js');
let hookClaimed = false;
function claimHook(mod) {
  if (hookClaimed) return null;
  let real; try { real = fs.realpathSync(HOOK_FILE); } catch (e) { return null; }
  if (!mod || typeof mod !== 'object' || mod.loaded !== false || mod.filename !== real || require.cache[real] !== mod) return null;
  hookClaimed = true;
  return (argv, opts) => guarded(argv, opts, opts && typeof opts.hookUnit === 'string' ? opts.hookUnit : null);
}

if (require.main === module) {
  const r = run(process.argv.slice(2));
  process.stdout.write(r.out + '\n');
  process.exitCode = r.code;
}

module.exports = { run, claimHook };
