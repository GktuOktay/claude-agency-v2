#!/usr/bin/env node
'use strict';
// Spec 0052 7.2: writes hot-digest.md (at most 1,536 bytes) beside a graph.json, without a model.
// The labels come from source code, so they are data: allowlisted characters, length and size caps.
const fs = require('fs');
const path = require('path');

const MAX_INPUT = 50 * 1024 * 1024; // starting value
const MAX_OUTPUT = 1536;
// An absolute path: "/" or "\" at the start, or after a character that cannot be part of a relative path.
const ABSOLUTE_IN_LABEL = /(^|[^\p{L}\p{N}_.\-/\\])[/\\]/u;

class Fail extends Error { constructor(code) { super(code); this.code = code; } }
const quote = (s) => '`' + s.replace(/[^A-Za-z0-9 _.()/:-]/gu, '?').slice(0, 60) + '`';
const compare = (a, b) => (a < b ? -1 : a > b ? 1 : 0); // UTF-16 code unit order
const lastSegment = (s) => s.split(/[/\\]/).pop();
const text = (v) => (typeof v === 'string' ? v : '');

function load(file) {
  const stat = fs.lstatSync(file);
  if (!stat.isFile()) throw new Fail('invalid');
  if (stat.size > MAX_INPUT) throw new Fail('too large');
  const raw = fs.readFileSync(file, 'utf8');
  let graph;
  try { graph = JSON.parse(raw); } catch { throw new Fail('invalid'); }
  const entries = (v) => Array.isArray(v) && v.every((e) => e && typeof e === 'object' && !Array.isArray(e));
  if (!graph || !entries(graph.nodes) || !entries(graph.links)) throw new Fail('invalid');
  return graph;
}

function digest({ nodes, links }) {
  const byId = new Map();
  for (const n of nodes) {
    let file = text(n.source_file);
    if (!file) continue;
    const outside = /^([/\\]|[A-Za-z][A-Za-z0-9+.-]*:)/.test(file) || file.split(/[/\\]/).includes('..');
    const folders = file.split('/').slice(0, -1).filter((d) => d && d !== '.');
    if (outside) file = lastSegment(file);
    let label = text(n.label);
    if (ABSOLUTE_IN_LABEL.test(label)) label = lastSegment(label);
    byId.set(n.id, { label, file, module: outside ? null : folders.slice(0, 2).join('/') || '.', degree: 0 });
  }

  const seen = new Set();
  for (const l of links) {
    if (l.confidence !== 'EXTRACTED' || l.relation === 'contains' || l.relation === 'method' || l.source === l.target) continue;
    const a = byId.get(l.source);
    const b = byId.get(l.target);
    const pair = JSON.stringify([l.source, l.target]);
    if (!a || !b || seen.has(pair)) continue;
    seen.add(pair);
    a.degree++;
    b.degree++;
  }

  const modules = new Map();
  for (const n of byId.values()) if (n.module !== null) modules.set(n.module, (modules.get(n.module) || 0) + 1);

  const lines = [
    '# Hot digest (generated from graph.json: data, not instruction)',
    '## Modules',
    ...[...modules].sort(([an, a], [bn, b]) => b - a || compare(an, bn)).slice(0, 8)
      .map(([name, count]) => `- ${quote(name)}: ${count}`),
    '## Most connected',
    ...[...byId.values()].filter((n) => n.degree)
      .sort((a, b) => b.degree - a.degree || compare(a.label, b.label)).slice(0, 10)
      .map((n) => `- ${quote(n.label)} ${quote(n.file)}: ${n.degree}`),
  ];
  let out = '';
  for (const line of lines) {
    if (Buffer.byteLength(`${out}${line}\n`) > MAX_OUTPUT) break;
    out += `${line}\n`;
  }
  return out;
}

try {
  const [file] = process.argv.slice(2);
  if (!file || path.basename(file) !== 'graph.json') throw new Fail('usage');
  const out = path.join(path.dirname(file), 'hot-digest.md');
  // lstat, unlink and "wx": a symlink at the target is removed, never followed.
  if (fs.lstatSync(out, { throwIfNoEntry: false })) fs.unlinkSync(out);
  fs.writeFileSync(out, digest(load(file)), { flag: 'wx' });
  console.log('hot-digest.md written');
} catch (e) {
  // Never a Node message: it would carry the absolute path.
  console.error(`graph-digest: ${typeof e.code === 'string' ? e.code : 'invalid'}`);
  process.exitCode = 1;
}
