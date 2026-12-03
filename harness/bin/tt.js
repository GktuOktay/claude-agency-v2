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

function flush(ctx, adapter) {
  const rows = C.queueList(ctx.cache);
  const key = C.queueKey(false);
  let sent = 0; let rejected = 0;
  for (const row of rows) {
    const e = row.entry;
    if (!e || !key || !C.macValid(key, e) || !FL.roleAllowed(e.role, e.op) || FL.scanSecrets(C.strings(e.args).join('\n')).length) { rejected++; continue; }
    try {
      adapter.write(ctx, e.op, { args: e.args, idem: e.idem, role: e.role, tokenRole: e.tokenRole, session: ctx.session, agentType: null });
      fs.unlinkSync(row.file);
      sent++;
    } catch (x) { if (x instanceof C.Unreachable) break; throw x; }
  }
  const lines = ['flush sent=' + sent + ' kept=' + (rows.length - sent)];
  if (rejected) lines.push('warn: queue_rejected ' + rejected);
  return lines.join('\n');
}

function rejectedCount(ctx) {
  const key = C.queueKey(false);
  return C.queueList(ctx.cache).filter((r) => !r.entry || !key || !C.macValid(key, r.entry) || !FL.roleAllowed(r.entry.role, r.entry.op)).length;
}

function digest(ctx, adapter) {
  const s = adapter.summary ? adapter.summary(ctx) : null;
  const q = C.queueList(ctx.cache).length;
  const list = (a) => (a.length ? ' (' + a.slice(0, 5).join(',') + (a.length > 5 ? ',+' + (a.length - 5) : '') + ')' : '');
  const lines = ['desk: answers ' + (s ? s.answered.length : 0) + (s ? list(s.answered) : '') + ' · open S ' + (s ? s.openS.length : 0) + ' · open B ' + (s ? s.openB.length : 0) + ' · queue ' + q + ' · rejected ' + rejectedCount(ctx)];
  if (s && s.unsigned) lines.push('warn: unsigned_ceo_event ' + s.unsigned);
  return lines.join('\n');
}

// hookUnit is a parameter, never read from opts: only the hook's claimed runner passes it (final guard round, item 3).
function exec(argv, opts, hookUnit) {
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
    const rj = rejectedCount(ctx);
    if (rj) lines.push('warn: queue_rejected ' + rj);
    return { code: 0, out: lines.join('\n') };
  }
  if (op === 'digest') return { code: 0, out: digest(ctx, adapter) };
  if (op === 'flush') return { code: 0, out: flush(ctx, adapter) };
  if (op === 'view') { if (!adapter.view) throw new C.DeskError('not_supported'); return { code: 0, out: adapter.view(ctx) }; }
  // export: raw event text is untrusted data (appsec I-1): every line carries the prefix
  if (op === 'export') { if (!adapter.exportAll) throw new C.DeskError('not_supported'); return { code: 0, out: String(adapter.exportAll(ctx)).split('\n').filter((l) => l !== '').map((l) => 'untrusted:' + l).join('\n') }; }

  let args = p.args;
  if (p.jsonArgs) args = loadJsonArgs(p.jsonArgs, args);
  args = C.expandArgs(args, FL.fileForbidden);
  secretCheck(args);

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
