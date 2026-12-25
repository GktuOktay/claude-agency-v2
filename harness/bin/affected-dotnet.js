#!/usr/bin/env node
'use strict';
// Spec 0052 7.1: the .NET projects affected by the current changes, for iteration only. It parses no
// MSBuild logic: whatever it does not understand is "ALL:".
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const SAFE = /^[A-Za-z0-9 _./-]+$/;
const PROJECT = /\.(cs|fs|vb)proj$/i;
const LISTED = /\.((cs|fs|vb)proj|props|targets)$/i;
const BUILD_WIDE = /\.(props|targets|sln|slnx|slnf)$|(^|\/)(global\.json|nuget\.config|\.editorconfig)$/i;
// One token per "<": end tag or start tag (name, attributes); a bare "<" is not understood.
const TOKEN = /<\/[^<>]*>|<([A-Za-z_][\w.:-]*)((?:\s+[\w.:-]+\s*=\s*(?:"[^"<]*"|'[^'<]*'))*)\s*\/?>|</g;
const ATTRIBUTE = /\s+([\w.:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;

class All extends Error {}
const all = (why, file) => { throw new All(file && SAFE.test(file) ? `${why} ${file}` : why); };
const absolute = (p) => /^(\/|[A-Za-z]:)/.test(p);

// Returns { refs, test } of one project, props or targets file.
function read(dir, file, projects) {
  let stat = null;
  try { stat = fs.lstatSync(path.join(dir, file)); } catch { /* reported below */ }
  if (!stat || !stat.isFile() || stat.size > 1 << 20) all('unreadable build file', file);
  const raw = fs.readFileSync(path.join(dir, file), 'utf8').replace(/^\uFEFF?<\?xml\s[^<?]*\?>/, '');
  // "<!--" inside CDATA or an instruction is no comment, so neither is understood.
  if (raw.includes('<![CDATA[') || raw.includes('<?')) all('unrecognized markup in', file);
  // "|$" keeps the pass linear: an unterminated comment is consumed once.
  const xml = raw.replace(/<!--[\s\S]*?(-->|$)/g, (match, end) => (end ? '' : '<!--')).replace(/\\/g, '/');
  if (xml.includes('<!--')) all('unterminated comment in', file);
  if (xml.includes('\0')) all('unrecognized markup in', file);
  const refs = [];
  for (const [token, tag, attributes] of xml.matchAll(TOKEN)) {
    if (token === '<') all('unrecognized markup in', file);
    if (!tag) continue;
    if (/^Import$/i.test(tag)) all('import in', file);
    let include = null;
    for (const [, name, a, b] of attributes.matchAll(ATTRIBUTE)) if (/^Include$/i.test(name)) include = a ?? b;
    if (/^ProjectReference$/i.test(tag)) {
      if (!PROJECT.test(file)) all('project reference in', file);
      const literal = include !== null && !/\$\(|@\(|[*?;%]/.test(include) && !absolute(include);
      const target = literal && path.posix.join(path.posix.dirname(file), include);
      if (!projects.has(target)) all('unresolved project reference in', file);
      refs.push(target);
    } else if (include !== null) {
      // "&" would let an entity spell ".." or "/".
      const outside = (part) => part.split('/').includes('..') || /\$\(|@\(|%/.test(part) || absolute(part);
      if (include.includes('&') || include.split(';').some((part) => outside(part.trim()))) all('include outside the folder in', file);
    }
  }
  return { refs, test: /Microsoft\.NET\.Test\.Sdk|<IsTestProject>\s*true/i.test(xml) };
}

function affected(dir) {
  const git = (...args) => execFileSync('git', ['-C', dir, '-c', 'core.fsmonitor=false', ...args],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 << 20 });
  const tryGit = (...args) => { try { return git(...args).trim(); } catch { return null; } };
  const list = (...args) => git(...args).split('\0').filter(Boolean);
  const diff = (...args) => list('diff', '--no-ext-diff', '--no-textconv', '--no-renames', '--name-only', '-z', ...args);

  const prefix = tryGit('rev-parse', '--show-prefix');
  if (prefix === null || tryGit('rev-parse', '--show-toplevel') === null) all('not a git repository');
  if (prefix !== '') all('not the repository top level');
  // Full ref names: a tag or a local branch of the same name cannot win.
  const ref = ['remotes/origin/dev', 'heads/dev', 'remotes/origin/main', 'heads/main'].map((r) => `refs/${r}`)
    .find((r) => tryGit('rev-parse', '--verify', '-q', r) !== null);
  if (!ref) all('no base branch');
  if (ref.replace(/^refs\/(heads|remotes\/origin)\//, 'refs/heads/') === tryGit('symbolic-ref', '-q', 'HEAD')) all('base is the checked-out branch');
  const base = tryGit('merge-base', 'HEAD', ref);
  if (!base) all('no merge base');
  const untracked = list('ls-files', '-z', '--others', '--exclude-standard');
  const changed = [...new Set([...diff(base, 'HEAD'), ...diff('--cached'), ...diff(), ...untracked])];
  if (!changed.length) all('empty change set');

  const listed = [...new Set([...list('ls-files', '-z'), ...untracked])].filter((f) => LISTED.test(f));
  const projects = new Set(listed.filter((f) => PROJECT.test(f)));
  const holders = (file) => [...projects].filter((p) => {
    const folder = path.posix.dirname(p);
    return folder === '.' || file.startsWith(`${folder}/`);
  });
  const document = (file) => !holders(file).length && !BUILD_WIDE.test(file) && !PROJECT.test(file) &&
    (file.endsWith('.md') || /^docs\/.*\.(png|jpe?g|gif|svg|webp)$/.test(file));
  const rest = changed.filter((f) => !document(f));
  if (!rest.length) return ['NONE'];

  if (!projects.size) all('no project file');
  const info = new Map(listed.map((f) => [f, read(dir, f, projects)]));

  const hit = new Set();
  for (const file of rest) {
    if (BUILD_WIDE.test(file)) all('build-wide file', file);
    if (PROJECT.test(file) && !projects.has(file)) all('deleted project file', file);
    const owners = holders(file);
    if (!owners.length) all('unmapped file', file);
    owners.forEach((p) => hit.add(p));
  }
  // A Set visits what is added while it is iterated, and adds nothing twice, so a cycle ends.
  for (const p of hit) for (const other of projects) if (info.get(other).refs.includes(p)) hit.add(other);
  if (![...hit].some((p) => info.get(p).test)) all('no test project affected');
  if (![...hit].every((p) => SAFE.test(p))) all('unsafe path');
  return [...hit].sort().map((p) => `./${p}`);
}

try {
  console.log(affected(process.argv[2]).join('\n'));
} catch (e) {
  console.log(`ALL: ${e instanceof All ? e.message : 'internal error'}`);
}
