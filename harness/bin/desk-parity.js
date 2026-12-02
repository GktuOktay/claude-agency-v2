#!/usr/bin/env node
'use strict';
// harness/bin/desk-parity.js: parity check between the recorded TabTab tool list, harness/desk/parity.json and the two
// adapters (spec 0016, REQ-21, AC-18). No network unless --live.
//   node harness/bin/desk-parity.js [--snapshot f] [--parity f] [--policy f]
//   node harness/bin/desk-parity.js --live [--url http://127.0.0.1:port]   token only from env DESK_PARITY_TOKEN
// Output: one line per broken rule, "parity: <rule> <detail>". Exit 0 clean, 1 any rule broken, 2 usage.
// Rules: tools_mismatch, snapshot_sha_stale, local_op_missing, tabtab_op_missing, degraded_empty_local, local_empty,
//        rw_mismatch, unsupported_in_use, live_*.

const fs = require('fs');
const path = require('path');
const http = require('http');

const HARNESS = path.resolve(__dirname, '..');
const LOCAL_ONLY = new Set(['init', 'doctor', 'digest', 'flush', 'export', 'view']);

function readJson(file) { return JSON.parse(fs.readFileSync(file, 'utf8')); }

function parseFlags(argv) {
  const o = { live: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--live') o.live = true;
    else if (['--snapshot', '--parity', '--policy', '--url'].includes(a) && i + 1 < argv.length) o[a.slice(2)] = argv[++i];
    else return null;
  }
  return o;
}

function policyOps(file) {
  if (!file || !fs.existsSync(file)) return [];
  const p = readJson(file);
  const out = [];
  for (const unit of Object.keys(p.units || {})) for (const op of p.units[unit]) out.push(op);
  return out;
}

function check(snap, par, policyFile, localReg) {
  const bad = [];
  const tools = new Map(snap.tools.map((t) => [t.name, t]));
  const rows = new Map();
  for (const r of par.rows) rows.set(r.tool, r);
  if (par.snapshotSha !== snap.snapshotSha) bad.push('parity: snapshot_sha_stale parity=' + par.snapshotSha + ' snapshot=' + snap.snapshotSha);
  for (const n of tools.keys()) if (!rows.has(n)) bad.push('parity: tools_mismatch tool ' + n + ' has no parity row');
  for (const n of rows.keys()) if (!tools.has(n)) bad.push('parity: tools_mismatch row ' + n + ' is not in the snapshot');
  const localOps = new Set(localReg.writes.concat(localReg.reads));
  const used = new Set(policyOps(policyFile).concat(par.pilotOps || []));
  for (const r of par.rows) {
    const t = tools.get(r.tool);
    if (t && r.rw !== (t.write ? 'w' : 'r')) bad.push('parity: rw_mismatch ' + r.tool + ' row=' + r.rw + ' snapshot=' + (t.write ? 'w' : 'r'));
    if (!r.local) {
      bad.push('parity: ' + (r.degrade ? 'degraded_empty_local ' : 'local_empty ') + r.tool);
      continue;
    }
    if (r.local === 'unsupported') {
      if (used.has(r.tool)) bad.push('parity: unsupported_in_use ' + r.tool);
      continue;
    }
    if (!localOps.has(r.op)) bad.push('parity: local_op_missing ' + r.tool + ' op=' + r.op);
    if (tools.has(r.tool) && LOCAL_ONLY.has(r.tool)) bad.push('parity: tabtab_op_missing ' + r.tool);
  }
  return bad;
}

function listTools(url, token) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} });
    const u = new URL(url);
    if (u.hostname !== '127.0.0.1' && u.hostname !== 'localhost' && u.protocol !== 'https:') return reject(new Error('url_not_allowed'));
    const req = http.request({ hostname: u.hostname, port: u.port, path: '/mcp', method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token, 'content-length': Buffer.byteLength(body) }, timeout: 15000 }, (res) => {
      let b = '';
      res.on('data', (d) => { b += d; });
      res.on('end', () => { try { resolve({ status: res.statusCode, json: JSON.parse(b) }); } catch (e) { reject(e); } });
    });
    req.on('error', reject);
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.end(body);
  });
}

async function live(snap, url) {
  const bad = [];
  const token = process.env.DESK_PARITY_TOKEN;
  if (!token) return ['parity: live_no_token DESK_PARITY_TOKEN is not set'];
  let r;
  try { r = await listTools(url, token); } catch (e) { return ['parity: live_unreachable ' + e.message]; }
  const res = r.json && r.json.result;
  if (r.status !== 200 || !res || !Array.isArray(res.tools)) return ['parity: live_bad_answer status=' + r.status];
  const have = new Map(res.tools.map((t) => [t.name, t]));
  const want = new Map(snap.tools.map((t) => [t.name, t]));
  for (const n of want.keys()) if (!have.has(n)) bad.push('parity: live_tool_missing ' + n);
  for (const n of have.keys()) if (!want.has(n)) bad.push('parity: live_tool_new ' + n);
  for (const [n, t] of have) {
    const w = want.get(n);
    if (w && Boolean(t.readOnly) === Boolean(w.write)) bad.push('parity: live_rw_changed ' + n);
  }
  if (res.schemaSha !== undefined && res.schemaSha !== snap.snapshotSha) bad.push('parity: live_schema_sha_changed live=' + res.schemaSha + ' snapshot=' + snap.snapshotSha);
  return bad;
}

async function main() {
  const o = parseFlags(process.argv.slice(2));
  if (!o) { process.stdout.write('usage: desk-parity.js [--snapshot f] [--parity f] [--policy f] | --live [--url u]\n'); process.exitCode = 2; return; }
  let snap; let par;
  try {
    snap = readJson(o.snapshot || path.join(HARNESS, 'desk', 'tabtab-tools.snapshot.json'));
    par = readJson(o.parity || path.join(HARNESS, 'desk', 'parity.json'));
  } catch (e) { process.stdout.write('parity: files_unreadable ' + e.message + '\n'); process.exitCode = 1; return; }
  const reg = require('./desk/local.js').registry();
  let bad = check(snap, par, o.policy || path.join(HARNESS, 'desk-policy.json'), reg);
  if (o.live) bad = bad.concat(await live(snap, o.url || 'http://127.0.0.1:3000'));
  if (bad.length) { process.stdout.write(bad.join('\n') + '\n'); process.exitCode = 1; return; }
  process.stdout.write('parity ok ' + par.rows.length + ' rows' + (o.live ? ' live' : '') + '\n');
}

main();
