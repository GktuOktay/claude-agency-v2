#!/usr/bin/env node
'use strict';
// harness/bin/agency-config.js: project config validator, effective view, onboarding init,
// answers, apply (spec 0016, AC-25, AC-26, AC-35, AC-38, AC-41; format: appendix 7.1, 7.7).
//
// Commands: add|remove design.penpot (spec 0019) | validate <file>... | effective [--json] <project.yml> | init (--answers <file|-> | --accept-all)
//           [--repo-name N] [--taken A,B] [--out F] | answers <project.yml> | apply <draft> [--target F]
// Exit: 0 ok, 1 rejected (one line "<reason-code> <file>:<line>"), 2 usage, 3 REFUSED (no terminal), 4 needs_mapping.
// No dependency: the YAML subset parser is in this file and fails closed.

const fs = require('fs');
const path = require('path');
const FLOOR = require('../agency-floor.js');

const MAX_BYTES = 4096;
const MAX_LINES = 200;
const MAX_DEPTH = 3;
const PROTO_KEYS = ['__proto__', 'constructor', 'prototype'];
const DEFAULT_ROOT = path.resolve(__dirname, '..', '..');

class Reject extends Error {
  constructor(code, file, line) { super(code); this.code = code; this.file = file; this.line = line || 1; }
}
const rej = (c, f, l) => new Reject(c, f, l);
class NeedsMapping extends Error { constructor(q) { super('needs_mapping'); this.question = q; } }

// ---------------------------------------------------------------- parser (strict YAML subset)

function scalar(s, file, no, inFlow) {
  const c = s[0];
  if (c === '&') throw rej('anchor', file, no);
  if (c === '*') throw rej('alias', file, no);
  if (c === '!') throw rej('tag', file, no);
  if (c === '|' || c === '>') throw rej('block_scalar', file, no);
  if (c === '{') throw rej('flow_map', file, no);
  if (c === '[') throw rej(inFlow ? 'flow_nested' : 'flow_list_misplaced', file, no);
  if (c === '%' || c === '@' || c === '`' || c === '?' || s === '-' || s.startsWith('- ')) throw rej('bad_scalar', file, no);
  if (c === '"') {
    let out = '';
    let i = 1;
    for (; i < s.length; i++) {
      const ch = s[i];
      if (ch === '\\') {
        const n = s[i + 1];
        if (n !== '"' && n !== '\\') throw rej('bad_scalar', file, no);
        out += n; i++;
      } else if (ch === '"') break;
      else out += ch;
    }
    if (i !== s.length - 1) throw rej('bad_scalar', file, no);
    return out;
  }
  if (c === "'") {
    let out = '';
    let i = 1;
    for (; i < s.length; i++) {
      if (s[i] === "'") {
        if (s[i + 1] === "'") { out += "'"; i++; } else break;
      } else out += s[i];
    }
    if (i !== s.length - 1) throw rej('bad_scalar', file, no);
    return out;
  }
  if (/: | #|:$/.test(s) || s.endsWith(' ')) throw rej('bad_scalar', file, no);
  if (s === 'true') return true;
  if (s === 'false') return false;
  if (/^(null|Null|NULL|~)$/.test(s)) throw rej('null_rejected', file, no);
  if (/^(True|TRUE|False|FALSE)$/.test(s)) throw rej('bad_scalar', file, no);
  if (/^-?(0|[1-9][0-9]{0,14})$/.test(s)) return Number(s);
  if (/^[-+]?(0[0-9]+|0x[0-9a-fA-F]+|0o[0-7]+|[0-9]*\.[0-9]+([eE][-+]?[0-9]+)?|[0-9]+[eE][-+]?[0-9]+|\+[0-9]+|\.(inf|Inf|INF|nan|NaN|NAN))$/.test(s)) {
    throw rej('bad_scalar', file, no);
  }
  if (/^-?[0-9]{16,}$/.test(s)) throw rej('bad_scalar', file, no);
  return s;
}

function flowList(s, file, no) {
  if (s[s.length - 1] !== ']') throw rej('bad_scalar', file, no);
  const inner = s.slice(1, -1).trim();
  if (inner === '') return [];
  const items = [];
  let cur = '';
  let q = null;
  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i];
    if (q) {
      cur += ch;
      if (q === '"' && ch === '\\') { cur += inner[i + 1] || ''; i++; } else if (ch === q) q = null;
    } else if (ch === '"' || ch === "'") { q = ch; cur += ch; } else if (ch === ',') { items.push(cur); cur = ''; } else cur += ch;
  }
  if (q) throw rej('bad_scalar', file, no);
  items.push(cur);
  return items.map((t) => {
    t = t.trim();
    if (t === '') throw rej('bad_scalar', file, no);
    return scalar(t, file, no, true);
  });
}

function value(s, file, no) {
  if (s[0] === '[') return flowList(s, file, no);
  return scalar(s, file, no, false);
}

// parse(buf, file) -> { value, lines }; lines maps a dotted key path to its line number.
function parse(buf, file) {
  if (buf.length > MAX_BYTES) throw rej('too_large', file, 1); // before any parsing
  const text = buf.toString('utf8');
  if (text.includes('\r')) throw rej('bad_char', file, 1);
  const raw = text.split('\n');
  if (raw[raw.length - 1] === '') raw.pop();
  if (raw.length > MAX_LINES) throw rej('too_many_lines', file, MAX_LINES + 1);
  const L = [];
  raw.forEach((l, i) => {
    const no = i + 1;
    if (/^(---|\.\.\.)(\s|$)/.test(l)) throw rej('multi_document', file, no);
    if (/^ *\t/.test(l)) throw rej('tab_indent', file, no);
    if (/[\x00-\x08\x09\x0b-\x1f\x7f]/.test(l)) throw rej('bad_char', file, no);
    const t = l.trimStart();
    if (t === '' || t[0] === '#') return;
    if (/\s$/.test(l)) throw rej('trailing_space', file, no);
    const indent = l.length - t.length;
    if (indent % 2) throw rej('bad_indent', file, no);
    L.push({ indent, t, no });
  });
  let pos = 0;
  const lines = Object.create(null);

  function parseList(indent) {
    const out = [];
    while (pos < L.length && L[pos].indent === indent) {
      const ln = L[pos];
      if (!(ln.t.startsWith('- '))) throw rej('bad_structure', file, ln.no);
      out.push(scalar(ln.t.slice(2).trim(), file, ln.no, true));
      pos++;
    }
    if (pos < L.length && L[pos].indent > indent) throw rej('bad_indent', file, L[pos].no);
    return out;
  }

  function parseMap(indent, depth, prefix) {
    const obj = Object.create(null);
    while (pos < L.length) {
      const ln = L[pos];
      if (ln.indent < indent) break;
      if (ln.indent > indent) throw rej('bad_indent', file, ln.no);
      if (ln.t.startsWith('- ') || ln.t === '-') throw rej('bad_structure', file, ln.no);
      const m = /^([A-Za-z0-9_][A-Za-z0-9_-]*):(?: (.*))?$/.exec(ln.t);
      if (!m) {
        const c = ln.t[0];
        throw rej(c === '&' ? 'anchor' : c === '*' ? 'alias' : c === '!' ? 'tag' : c === '{' ? 'flow_map' : 'bad_line', file, ln.no);
      }
      const key = m[1];
      if (PROTO_KEYS.includes(key)) throw rej('proto_key', file, ln.no);
      if (key in obj) throw rej('duplicate_key', file, ln.no);
      const p = prefix ? prefix + '.' + key : key;
      lines[p] = ln.no;
      pos++;
      const rest = m[2] === undefined ? '' : m[2].trim();
      if (rest === '') {
        const nx = L[pos];
        if (!nx || nx.indent <= indent) throw rej('null_rejected', file, ln.no);
        if (nx.indent !== indent + 2) throw rej('bad_indent', file, nx.no);
        if (nx.t.startsWith('- ')) obj[key] = parseList(indent + 2);
        else {
          if (depth + 1 > MAX_DEPTH) throw rej('too_deep', file, nx.no);
          obj[key] = parseMap(indent + 2, depth + 1, p);
        }
      } else obj[key] = value(rest, file, ln.no);
    }
    return obj;
  }

  const v = parseMap(0, 1, '');
  if (pos < L.length) throw rej('bad_indent', file, L[pos].no);
  return { value: v, lines };
}

// ---------------------------------------------------------------- schema

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const UNIT_RE = /^[a-z][a-z0-9-]{0,40}$/;

function check(node, d, file, lines, p) {
  const ln = lines[p] || 1;
  switch (d.t) {
    case 'int':
      if (typeof node !== 'number') throw rej('bad_type', file, ln);
      if (d.eq !== undefined ? node !== d.eq : (node < d.min || node > d.max)) throw rej('bad_value', file, ln);
      return;
    case 'bool':
      if (typeof node !== 'boolean') throw rej('bad_type', file, ln);
      return;
    case 'str':
      if (typeof node !== 'string') throw rej('bad_type', file, ln);
      if ((d.re && !d.re.test(node)) || node.length > (d.max || 80) || node === '') throw rej('bad_value', file, ln);
      return;
    case 'enum':
      if (typeof node !== 'string') throw rej('bad_type', file, ln);
      if (!d.vals.includes(node)) throw rej('bad_value', file, ln);
      return;
    case 'list': {
      if (!Array.isArray(node)) throw rej('bad_type', file, ln);
      if (node.length > (d.max || 40)) throw rej('bad_value', file, ln);
      if (d.nonEmpty && node.length === 0) throw rej('bad_value', file, ln);
      const seen = new Set();
      for (const it of node) {
        if (typeof it !== 'string') throw rej('bad_type', file, ln);
        if (!d.ok(it)) throw rej('bad_value', file, ln);
        if (seen.has(it)) throw rej('duplicate_item', file, ln);
        seen.add(it);
      }
      return;
    }
    case 'map':
      if (!isObj(node)) throw rej('bad_type', file, ln);
      for (const k of Object.keys(node)) {
        const sub = d.keys[k];
        const kp = p ? p + '.' + k : k;
        if (!sub) throw rej('unknown_key', file, lines[kp] || ln);
        check(node[k], sub, file, lines, kp);
      }
      return;
    case 'dyn':
      if (!isObj(node)) throw rej('bad_type', file, ln);
      for (const k of Object.keys(node)) {
        const kp = p + '.' + k;
        if (!d.key(k)) throw rej('unknown_key', file, lines[kp] || ln);
        check(node[k], d.val, file, lines, kp);
      }
      return;
    case 'custom':
      d.fn(node, file, lines, p);
      return;
    default:
      throw rej('internal_schema', file, ln);
  }
}

const inSet = (set) => (x) => set.has(x);

// Spec 0019 CB-8: design.tool penpot|none (absent = none); design.penpot.project_name required with penpot,
// a penpot block without tool penpot is rejected; no other key (no url, no project_id, no token).
function designSchema() {
  const shape = { t: 'map', keys: {
    tool: { t: 'enum', vals: ['penpot', 'none'] },
    penpot: { t: 'map', keys: { project_name: { t: 'str', max: 80, re: /^[^\x00-\x1f\x7f]+$/ } } },
  } };
  return {
    t: 'custom',
    fn: (node, file, lines, p) => {
      check(node, shape, file, lines, p);
      const hasBlock = node.penpot !== undefined;
      if (hasBlock && node.tool !== 'penpot') throw rej('design_block_mismatch', file, lines[p + '.penpot'] || lines[p]);
      if (node.tool === 'penpot' && (!hasBlock || node.penpot.project_name === undefined)) throw rej('missing_key', file, lines[p] || 1);
    },
  };
}

// <code> is used in a path (~/.config/penpot/<code>...): lowercase alnum and '-', 1..32, no dots or slashes.
function validPathCode(c) { return typeof c === 'string' && /^[a-z0-9][a-z0-9-]{0,31}$/.test(c); }

// Spec 0019 CB-9: recommended design answer (used by "Accept all"; an unanswered question stays none).
function recommendDesign(surface, stacks) {
  const ui = ['web', 'mobile', 'both'].includes(surface) || (stacks || []).some((s) => ['react', 'rn', 'flutter', 'swift', 'vue', 'angular'].includes(s));
  return ui ? 'penpot' : 'none';
}

function schemas(core) {
  const units = inSet(core.units);
  const stacksOk = (s) => core.stacks.has(s) || /^other-[a-z0-9]{1,20}$/.test(s);
  const unitList = { t: 'list', ok: units };
  const models = { t: 'dyn', key: units, val: { t: 'enum', vals: ['haiku', 'sonnet', 'opus'] } };
  const lanes = { t: 'map', keys: { min: { t: 'int', min: 0, max: 3 }, max: { t: 'int', min: 0, max: 3 } } };
  const sch = { t: 'int', eq: 1 };
  return {
    project: {
      t: 'map',
      keys: {
        schema: sch,
        project: { t: 'map', keys: {
          code: { t: 'str', re: /^[A-Z]{2,6}[0-9]?$/ },
          title: { t: 'str', max: 80 },
          human_language: { t: 'str', re: /^[a-z]{2}$/ },
        } },
        desk: { t: 'map', keys: { backend: { t: 'enum', vals: ['tabtab', 'local'] } } },
        stacks: { t: 'list', ok: stacksOk, max: 12 },
        profile: { t: 'str', re: /^[a-z][a-z0-9-]{0,40}$/ },
        units: { t: 'map', keys: { enable: unitList, disable: unitList } },
        lanes,
        gates: { t: 'map', keys: { add: { t: 'map', keys: { lane1: unitList, lane2: unitList, lane3: unitList } } } },
        models,
        envelope: { t: 'map', keys: { add: { t: 'list', ok: (a) => FLOOR.BASE_ENVELOPE.includes(a) || FLOOR.OPTIONAL_ENVELOPE.includes(a) } } },
        design: designSchema(),
      },
    },
    profile: { t: 'map', keys: { schema: sch, units: { t: 'map', keys: { enable: unitList, disable: unitList } }, models, lanes } },
  };
}

const NAME = { t: 'str', re: UNIT_RE };
const nameList = { t: 'list', ok: (s) => /^[a-z][a-z0-9_-]{0,40}$/.test(s) };
const CORE_SCHEMA = {
  t: 'map',
  keys: {
    schema: { t: 'int', eq: 1 },
    core_units: nameList,
    units: nameList,
    stacks: nameList,
    gates: { t: 'map', keys: { lane1: nameList, lane2: nameList, lane3: nameList } },
    envelope: { t: 'map', keys: { base: nameList, optional: nameList } },
    verifier: { t: 'map', keys: { floor: { t: 'enum', vals: ['haiku', 'sonnet', 'opus'] }, units: nameList } },
  },
};
void NAME;

// ---------------------------------------------------------------- loading and layering

function readParsed(file) {
  let buf;
  try { buf = fs.readFileSync(file); } catch (e) { throw rej('unreadable', file, 1); }
  return parse(buf, file);
}

function loadCore(root, override) {
  const file = override || path.join(root, 'harness', 'agency', 'core.yml');
  const { value: v, lines } = readParsed(file);
  check(v, CORE_SCHEMA, file, lines, '');
  for (const k of ['core_units', 'units', 'stacks', 'gates', 'envelope', 'verifier']) if (!(k in v)) throw rej('missing_key', file, 1);
  const has = (arr, x) => Array.isArray(arr) && arr.includes(x);
  for (const u of FLOOR.CORE_UNITS) {
    if (!has(v.core_units, u)) throw rej('floor_core_unit', file, lines.core_units);
    if (!has(v.units, u)) throw rej('floor_core_unit', file, lines.units);
  }
  for (const lane of Object.keys(FLOOR.GATES)) {
    if (!(lane in v.gates)) throw rej('floor_gate', file, lines.gates);
    for (const g of FLOOR.GATES[lane]) if (!has(v.gates[lane], g)) throw rej('floor_gate', file, lines['gates.' + lane]);
    for (const g of v.gates[lane]) if (!has(v.units, g)) throw rej('floor_gate', file, lines['gates.' + lane]);
  }
  for (const a of FLOOR.BASE_ENVELOPE) if (!has(v.envelope.base, a)) throw rej('floor_envelope', file, lines['envelope.base'] || lines.envelope);
  if (!('floor' in v.verifier) || FLOOR.MODEL_RANK[v.verifier.floor] < FLOOR.MODEL_RANK[FLOOR.VERIFIER_MODEL_FLOOR]) {
    throw rej('floor_verifier', file, lines['verifier.floor'] || lines.verifier);
  }
  for (const u of FLOOR.VERIFYING_UNITS) if (!has(v.verifier.units, u)) throw rej('floor_verifier', file, lines['verifier.units'] || lines.verifier);
  return {
    file,
    units: new Set(v.units),
    stacks: new Set(v.stacks),
    gates: v.gates,
    base: v.envelope.base,
    optional: v.envelope.optional || [],
  };
}

function loadLayer(file, kind, core) {
  const { value: v, lines } = readParsed(file);
  check(v, schemas(core)[kind], file, lines, '');
  if (!('schema' in v)) throw rej('missing_key', file, 1);
  return { file, v, lines };
}

// Combine core <- profile <- project; every floor rule is checked on the result.
function combine(core, layers, reportFile) {
  const enabled = new Set([...core.units, ...FLOOR.CORE_UNITS]); // every catalog unit starts enabled; layers narrow it
  const lanes = { min: 0, max: 3 };
  const models = {};
  const gatesAdd = { lane1: [], lane2: [], lane3: [] };
  const envAdd = [];
  let lanesLine = null;
  let lanesFile = null;
  for (const { file, v, lines } of layers) {
    const en = (v.units && v.units.enable) || [];
    const dis = (v.units && v.units.disable) || [];
    for (const u of en) if (dis.includes(u)) throw rej('unit_conflict', file, lines['units.disable'] || 1);
    for (const u of dis) if (FLOOR.CORE_UNITS.includes(u)) throw rej('core_unit_disabled', file, lines['units.disable'] || 1);
    en.forEach((u) => enabled.add(u));
    dis.forEach((u) => enabled.delete(u));
    if (v.lanes) {
      if ('min' in v.lanes) {
        if (v.lanes.min < lanes.min) throw rej('lanes_loosened', file, lines['lanes.min']);
        lanes.min = v.lanes.min; lanesLine = lines['lanes.min']; lanesFile = file;
      }
      if ('max' in v.lanes) {
        if (v.lanes.max > lanes.max) throw rej('lanes_loosened', file, lines['lanes.max']);
        lanes.max = v.lanes.max; lanesLine = lines['lanes.max']; lanesFile = file;
      }
      if (lanes.min > lanes.max) throw rej('lanes_inverted', file, lines.lanes);
    }
    if (v.models) {
      for (const [u, m] of Object.entries(v.models)) {
        if (FLOOR.VERIFYING_UNITS.includes(u) && FLOOR.MODEL_RANK[m] < FLOOR.MODEL_RANK[FLOOR.VERIFIER_MODEL_FLOOR]) {
          throw rej('verifier_model_floor', file, lines['models.' + u]);
        }
        models[u] = m;
      }
    }
    if (v.gates && v.gates.add) {
      for (const lane of Object.keys(v.gates.add)) gatesAdd[lane].push(...v.gates.add[lane].map((u) => [u, file, lines['gates.add.' + lane]]));
    }
    if (v.envelope && v.envelope.add) envAdd.push(...v.envelope.add);
  }
  const where = reportFile;
  const lineOf = (lanesFile === where && lanesLine) ? lanesLine : 1;
  for (const lane of ['lane1', 'lane2', 'lane3']) {
    for (const [u, f, l] of gatesAdd[lane]) if (!enabled.has(u)) throw rej('gate_unit_disabled', f, l);
  }
  for (const g of FLOOR.GATES.lane2) if (!enabled.has(g) && lanes.max > FLOOR.MAX_IF_GATE_DISABLED.lane2) throw rej('lane_gate_disabled', where, lineOf);
  for (const g of FLOOR.GATES.lane3) if (!enabled.has(g) && lanes.max > FLOOR.MAX_IF_GATE_DISABLED.lane3) throw rej('lane_gate_disabled', where, lineOf);
  for (const g of FLOOR.GATES.lane1) if (!enabled.has(g)) throw rej('lane_gate_disabled', where, lineOf);
  const gates = {};
  for (const lane of ['lane1', 'lane2', 'lane3']) {
    gates[lane] = [...new Set([...FLOOR.GATES[lane], ...core.gates[lane], ...gatesAdd[lane].map((x) => x[0])])].sort();
  }
  return {
    units: [...enabled].sort(),
    lanes,
    gates,
    models: Object.fromEntries(Object.entries(models).sort(([a], [b]) => (a < b ? -1 : 1))),
    envelope: [...new Set([...FLOOR.BASE_ENVELOPE, ...core.base, ...envAdd])].sort(),
  };
}

function profilePath(root, name) { return path.join(root, 'profiles', name + '.yml'); }

// Validate a project or profile and return its effective config.
function effectiveOf(file, kind, root) {
  const core = loadCore(root);
  const layer = loadLayer(file, kind, core);
  const layers = [];
  let profile;
  if (kind === 'project' && layer.v.profile) {
    const pf = profilePath(root, layer.v.profile);
    if (!fs.existsSync(pf)) throw rej('profile_missing', file, layer.lines.profile);
    profile = loadLayer(pf, 'profile', core);
    layers.push(profile);
  }
  layers.push(layer);
  const eff = combine(core, layers, file);
  const out = { schema: 1 };
  if (kind === 'project') {
    for (const k of ['project', 'desk', 'stacks', 'profile', 'design']) if (layer.v[k] !== undefined) out[k] = layer.v[k];
  }
  Object.assign(out, eff);
  return out;
}

function kindOf(file, root) {
  const b = path.basename(file);
  if (b === 'core.yml') return 'core';
  if (b === 'onboarding.yml') return 'onboarding';
  if (b === 'modes.yml') return 'modes';
  if (b === 'user-profile.yml') return 'userprofile';
  if (path.dirname(path.resolve(file)) === path.resolve(root, 'profiles')) return 'profile';
  return 'project';
}

function canon(o) {
  if (Array.isArray(o)) return '[' + o.map(canon).join(',') + ']';
  if (isObj(o)) return '{' + Object.keys(o).sort().map((k) => JSON.stringify(k) + ':' + canon(o[k])).join(',') + '}';
  return JSON.stringify(o);
}
function sha12(s) { return require('crypto').createHash('sha256').update(s).digest('hex').slice(0, 12); }

function onboardingSchema() {
  const q = {
    t: 'custom',
    fn: (node, file, lines, p) => {
      check(node, { t: 'map', keys: {
        prompt: { t: 'str', max: 200 },
        options: { t: 'list', ok: (s) => /^[a-z0-9-]{1,30}$/.test(s), nonEmpty: true },
        default: { t: 'custom', fn: () => {} },
        multi: { t: 'bool' },
        targets: { t: 'list', ok: (s) => /^[a-z_.0-9]{1,40}$/.test(s), nonEmpty: true },
      } }, file, lines, p);
      for (const k of ['prompt', 'options', 'default', 'multi', 'targets']) if (!(k in node)) throw rej('missing_key', file, lines[p]);
      const def = node.default;
      const ds = Array.isArray(def) ? def : [def];
      if (Array.isArray(def) !== node.multi || ds.some((x) => typeof x !== 'string' || !node.options.includes(x))) throw rej('bad_value', file, lines[p + '.default'] || lines[p]);
    },
  };
  const keys = { schema: { t: 'int', eq: 1 } };
  for (const id of ONBOARDING_IDS) keys[id] = q;
  return { t: 'map', keys };
}
const ONBOARDING_IDS = ['lang', 'backend', 'stacks', 'surface', 'team', 'profile', 'budget', 'strictness', 'design'];

function validateFile(file, root) {
  const kind = kindOf(file, root);
  if (kind === 'core') { loadCore(root, path.resolve(file)); return { kind }; }
  if (kind === 'onboarding') {
    const { value: v, lines } = readParsed(file);
    check(v, onboardingSchema(), file, lines, '');
    for (const id of ONBOARDING_IDS) if (!(id in v)) throw rej('missing_key', file, 1);
    return { kind };
  }
  if (kind === 'modes') { loadModes(root, path.resolve(file)); return { kind }; }
  if (kind === 'userprofile') { assertSafeFile(path.resolve(file)); validateUserProfileText(fs.readFileSync(file, 'utf8'), root, file); return { kind }; }
  return { kind, eff: effectiveOf(file, kind, root) };
}

// ---------------------------------------------------------------- modes and user model layer (spec 0042, ADR 0010)
// Read-only: nothing here writes the profile or a config. Precedence, low to high:
// unit frontmatter < mode (modes.yml; `custom` adds the user's models) < named profile `models:` < project `models:`.

const MODES = ['economic', 'balanced', 'maximum', 'custom'];
const PLANS = ['pro', 'max', 'ultra', 'api'];
const MODEL_VALS = ['haiku', 'sonnet', 'opus'];
const MODEL_ENUM = { t: 'enum', vals: MODEL_VALS };

// Every verifying (gate) unit in `models` must be at least the floor model.
function floorModels(models, file, lines, prefix) {
  if (!models) return;
  for (const [u, m] of Object.entries(models)) {
    if (FLOOR.VERIFYING_UNITS.includes(u) && FLOOR.MODEL_RANK[m] < FLOOR.MODEL_RANK[FLOOR.VERIFIER_MODEL_FLOOR]) {
      throw rej('verifier_model_floor', file, lines[prefix + '.' + u] || 1);
    }
  }
}

function modelMap(core) {
  return {
    t: 'custom',
    fn: (node, file, lines, p) => {
      check(node, { t: 'dyn', key: inSet(core.units), val: MODEL_ENUM }, file, lines, p);
      floorModels(node, file, lines, p);
    },
  };
}

function modesSchema(core) {
  const mode = { t: 'map', keys: { main: { t: 'enum', vals: ['sonnet', 'opus'] }, lane2: modelMap(core), lane3: modelMap(core) } };
  return { t: 'map', keys: { schema: { t: 'int', eq: 1 }, economic: mode, balanced: mode, maximum: mode, custom: mode } };
}

function userProfileSchema(core) {
  return {
    t: 'custom',
    fn: (node, file, lines, p) => {
      check(node, { t: 'map', keys: {
        schema: { t: 'int', eq: 1 },
        mode: { t: 'enum', vals: MODES },
        plan: { t: 'enum', vals: PLANS },
        models: modelMap(core),
      } }, file, lines, p);
      for (const k of ['schema', 'mode']) if (!(k in node)) throw rej('missing_key', file, 1);
      if (node.models !== undefined && node.mode !== 'custom') throw rej('bad_value', file, lines.models || 1);
    },
  };
}

// A regular file in a real directory: no symlink, no FIFO (no read is started before this check).
function assertSafeFile(file) {
  let st;
  try { st = fs.lstatSync(path.dirname(file)); } catch (e) { throw rej('unreadable', file, 1); }
  if (!st.isDirectory()) throw rej('unsafe_file', file, 1);
  try { st = fs.lstatSync(file); } catch (e) { throw rej('unreadable', file, 1); }
  if (!st.isFile()) throw rej('unsafe_file', file, 1);
}

function loadModes(root, override) {
  const core = loadCore(root);
  const file = override || path.join(root, 'harness', 'agency', 'modes.yml');
  const { value: v, lines } = readParsed(file);
  check(v, modesSchema(core), file, lines, '');
  for (const k of ['schema', ...MODES]) if (!(k in v)) throw rej('missing_key', file, 1);
  return v;
}

function validateUserProfileText(text, root, file) {
  const core = loadCore(root);
  const f = file || 'user-profile.yml';
  const { value: v, lines } = parse(Buffer.from(text, 'utf8'), f);
  check(v, userProfileSchema(core), f, lines, '');
  return v;
}

function userProfilePath(home) { return path.join(home || require('os').homedir(), '.config', 'agency', 'user-profile.yml'); }

// One checked open (spec 0042 section 7.4): regular file, owned by the user, not group/other-writable, at most 4 KB,
// opened O_NOFOLLOW|O_NONBLOCK, and read from the fd that was checked. null when absent; throws Reject when unsafe.
function readUserProfileText(file) {
  const okStat = (st) => st.isFile() && (typeof process.getuid !== 'function' || st.uid === process.getuid()) && (st.mode & 0o022) === 0 && st.size <= MAX_BYTES;
  let st;
  try { st = fs.lstatSync(file); } catch (e) { if (e.code === 'ENOENT') return null; throw rej('unreadable', file, 1); }
  if (!okStat(st)) throw rej('unsafe_file', file, 1);
  let fd;
  try {
    fd = fs.openSync(file, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW | fs.constants.O_NONBLOCK);
    if (!okStat(fs.fstatSync(fd))) throw rej('unsafe_file', file, 1);
    const buf = Buffer.alloc(MAX_BYTES + 1);
    const n = fs.readSync(fd, buf, 0, buf.length, 0);
    if (n > MAX_BYTES) throw rej('too_large', file, 1);
    return buf.toString('utf8', 0, n);
  } catch (e) {
    if (e instanceof Reject) throw e;
    throw rej('unreadable', file, 1);
  } finally { if (fd !== undefined) try { fs.closeSync(fd); } catch (e) { /* ignore */ } }
}

// null when absent; throws Reject when unsafe or invalid.
function readUserProfile(file, root) {
  const text = readUserProfileText(file);
  return text === null ? null : validateUserProfileText(text, root, file);
}

function suggestMode(plan) { return plan === 'pro' ? 'economic' : 'balanced'; }

function frontmatterModel(root, unit) {
  const file = path.join(root, '.claude', 'agents', unit + '.md');
  let text;
  try { text = fs.readFileSync(file, 'utf8'); } catch (e) { return null; }
  const head = text.split('\n').slice(0, 40);
  if (head[0] !== '---') return null;
  for (let i = 1; i < head.length && head[i] !== '---'; i++) {
    const m = /^model:\s*(haiku|sonnet|opus)\s*$/.exec(head[i]);
    if (m) {
      if (FLOOR.VERIFYING_UNITS.includes(unit) && FLOOR.MODEL_RANK[m[1]] < FLOOR.MODEL_RANK[FLOOR.VERIFIER_MODEL_FLOOR]) throw rej('verifier_model_floor', file, i + 1);
      return m[1];
    }
  }
  return null;
}

// o: { root, home, projectFile, profileText }. `profileText` (a string, or null = no profile) is text the caller already read with
// readUserProfileText: the resolver then never opens the profile by path. Returns { mode, plan, main, userInvalid, projectInvalid, profileName, units: { unit: { 1|2|3: { model, source } } } }.
function resolveModels(o) {
  const root = o.root || DEFAULT_ROOT;
  const core = loadCore(root);
  const modes = loadModes(root);
  const out = { mode: 'balanced', plan: null, userInvalid: false, projectInvalid: false, profileName: null, units: {} };
  let user = null;
  try {
    if (o.profileText !== undefined) user = o.profileText === null ? null : validateUserProfileText(o.profileText, root, 'user-profile.yml');
    else user = readUserProfile(userProfilePath(o.home), root);
  } catch (e) { if (!(e instanceof Reject)) throw e; out.userInvalid = true; }
  if (user) { out.mode = user.mode; out.plan = user.plan || null; }
  let profile = null; let project = null;
  if (o.projectFile) {
    try {
      let present = true;
      try { fs.lstatSync(o.projectFile); } catch (e) { if (e.code === 'ENOENT') present = false; else throw rej('unreadable', o.projectFile, 1); }
      if (present) {
        assertSafeFile(o.projectFile);
        const pl = loadLayer(o.projectFile, 'project', core);
        floorModels(pl.v.models, pl.file, pl.lines, 'models');
        let pr = null;
        if (pl.v.profile) {
          const pf = profilePath(root, pl.v.profile);
          assertSafeFile(pf);
          pr = loadLayer(pf, 'profile', core);
          floorModels(pr.v.models, pr.file, pr.lines, 'models');
          out.profileName = pl.v.profile;
        }
        project = pl; profile = pr;
      }
    } catch (e) { if (!(e instanceof Reject)) throw e; out.projectInvalid = true; profile = null; project = null; out.profileName = null; }
  }
  const baseName = out.mode === 'custom' ? 'balanced' : out.mode;
  out.main = modes[out.mode].main;
  for (const u of [...core.units].sort()) {
    const fm = frontmatterModel(root, u);
    if (fm === null) continue;
    out.units[u] = {};
    for (const lane of [1, 2, 3]) {
      let model = fm; let source = 'frontmatter';
      const base = modes[baseName]['lane' + lane];
      if (base && base[u]) { model = base[u]; source = 'mode ' + out.mode; }
      if (out.mode === 'custom' && user && user.models && user.models[u]) { model = user.models[u]; source = 'mode custom'; }
      if (profile && profile.v.models && profile.v.models[u]) { model = profile.v.models[u]; source = 'profile ' + out.profileName; }
      if (project && project.v.models && project.v.models[u]) { model = project.v.models[u]; source = 'project'; }
      if (FLOOR.VERIFYING_UNITS.includes(u) && FLOOR.MODEL_RANK[model] < FLOOR.MODEL_RANK[FLOOR.VERIFIER_MODEL_FLOOR]) throw rej('verifier_model_floor', u, 1);
      out.units[u][lane] = { model, source, frontmatter: fm };
    }
  }
  return out;
}

// ---------------------------------------------------------------- init / answers

const STACK_UNIT = { dotnet: 'dotnet-engineer', react: 'react-engineer', rn: 'rn-engineer', flutter: 'flutter-engineer', swift: 'swift-engineer', python: 'python-engineer', node: 'node-engineer', go: 'go-engineer', rust: 'rust-engineer', vue: 'vue-engineer', angular: 'angular-engineer' };
const MOBILE_UNITS = ['flutter-engineer', 'rn-engineer', 'swift-engineer'];

function loadOnboarding(root) {
  const file = path.join(root, 'harness', 'agency', 'onboarding.yml');
  const { value: v, lines } = readParsed(file);
  check(v, onboardingSchema(), file, lines, '');
  for (const id of ONBOARDING_IDS) if (!(id in v)) throw rej('missing_key', file, 1);
  return v;
}

function deriveCode(repo, taken) {
  const letters = ((repo || '').match(/[A-Za-z]/g) || []).join('').toUpperCase();
  let code = letters.slice(0, 3);
  if (code.length < 2) code = 'PRJ';
  if (!taken.includes(code)) return code;
  for (let d = 2; d <= 9; d++) if (!taken.includes(code + d)) return code + d;
  throw new NeedsMapping('project.code');
}

const plain = (s) => /^[A-Za-z0-9_-]+$/.test(s) && !/^(true|false|null|True|False|TRUE|FALSE|Null|NULL|~)$/.test(s) && !/^-?[0-9]/.test(s);
const q = (s) => '"' + String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"';
const flow = (a) => '[' + a.join(', ') + ']';

function buildInit(answersIn, root, opts) {
  const ob = loadOnboarding(root);
  const a = {};
  for (const id of ONBOARDING_IDS) {
    const d = ob[id];
    let val = answersIn[id] === undefined ? d.default : answersIn[id];
    const arr = Array.isArray(val) ? val : [val];
    if (Array.isArray(val) !== d.multi) throw rej('bad_answer', id, 0);
    for (const x of arr) {
      if (typeof x !== 'string') throw rej('bad_answer', id, 0);
      if (x.startsWith('other:')) throw new NeedsMapping(id);
      if (!d.options.includes(x)) throw rej('bad_answer', id, 0);
    }
    if (d.multi) val = [...new Set(val)];
    a[id] = val;
  }
  if (opts.acceptAll && answersIn.design === undefined) a.design = recommendDesign(a.surface, a.stacks);
  let title = answersIn.title;
  if (title !== undefined && (typeof title !== 'string' || title.length === 0 || title.length > 80 || /[\x00-\x1f\x7f]/.test(title))) throw rej('bad_answer', 'title', 0);
  let code = answersIn.code;
  if (code !== undefined && (typeof code !== 'string' || !/^[A-Z]{2,6}[0-9]?$/.test(code))) throw rej('bad_answer', 'code', 0);
  if (code === undefined) {
    const taken = opts.taken || [];
    code = deriveCode(answersIn.repo !== undefined ? String(answersIn.repo) : opts.repo, taken);
  }
  const enable = new Set();
  a.stacks.forEach((s) => enable.add(STACK_UNIT[s]));
  if (a.team === 'team') enable.add('delivery-manager');
  const disable = new Set();
  if (a.surface === 'web' || a.surface === 'none') MOBILE_UNITS.forEach((u) => { if (!enable.has(u)) disable.add(u); });
  if (a.surface === 'none') disable.add('product-designer');
  const models = {};
  if (a.budget === 'low') {
    const core = loadCore(root);
    [...core.units].sort().forEach((u) => { if (!FLOOR.VERIFYING_UNITS.includes(u)) models[u] = 'haiku'; });
  } else if (a.budget === 'high') [...FLOOR.VERIFYING_UNITS].sort().forEach((u) => { models[u] = 'opus'; });

  const out = [];
  out.push('# surface: ' + a.surface);
  out.push('schema: 1');
  out.push('project:');
  out.push('  code: ' + code);
  if (title !== undefined) out.push('  title: ' + q(title));
  out.push('  human_language: ' + a.lang);
  out.push('desk:');
  out.push('  backend: ' + a.backend);
  out.push('stacks: ' + flow(a.stacks));
  out.push('profile: ' + a.profile);
  if (enable.size || disable.size) {
    out.push('units:');
    if (enable.size) out.push('  enable: ' + flow([...enable].sort()));
    if (disable.size) out.push('  disable: ' + flow([...disable].sort()));
  }
  if (a.strictness === 'strict') {
    out.push('lanes:', '  min: 2', 'gates:', '  add:', '    lane2: [architecture-board]');
  }
  const mk = Object.keys(models);
  if (mk.length) { out.push('models:'); mk.forEach((u) => out.push('  ' + u + ': ' + models[u])); }
  if (a.strictness === 'strict') out.push('envelope:', '  add: [dependency_add]');
  out.push('design:', '  tool: ' + a.design);
  if (a.design === 'penpot') out.push('  penpot:', '    project_name: ' + q(title !== undefined ? title : code));
  void plain;
  return out.join('\n') + '\n';
}

function answersOf(file, root) {
  const ob = loadOnboarding(root);
  const eff = effectiveOf(file, 'project', root);
  void eff;
  const { value: v } = readParsed(file);
  const text = fs.readFileSync(file, 'utf8');
  const sm = /^# surface: (web|mobile|both|none)$/m.exec(text);
  const ens = (v.units && v.units.enable) || [];
  const models = v.models || {};
  const vals = Object.values(models);
  const a = {
    lang: (v.project && v.project.human_language) || ob.lang.default,
    backend: (v.desk && v.desk.backend) || ob.backend.default,
    stacks: v.stacks !== undefined ? v.stacks : ob.stacks.default,
    surface: sm ? sm[1] : ob.surface.default,
    team: ens.includes('delivery-manager') ? 'team' : 'solo',
    profile: v.profile || ob.profile.default,
    budget: vals.includes('haiku') ? 'low' : vals.includes('opus') ? 'high' : 'balanced',
    strictness: v.lanes && v.lanes.min === 2 ? 'strict' : 'standard',
    design: (v.design && v.design.tool) || ob.design.default,
  };
  if (v.project && v.project.title !== undefined) a.title = v.project.title;
  if (v.project && v.project.code !== undefined) a.code = v.project.code;
  return a;
}

// ---------------------------------------------------------------- apply

function lineDiff(a, b) {
  const n = a.length; const m = b.length;
  const t = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) t[i][j] = a[i] === b[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
  const out = [];
  let i = 0; let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) { i++; j++; } else if (t[i + 1][j] >= t[i][j + 1]) out.push('- ' + a[i++]); else out.push('+ ' + b[j++]);
  }
  while (i < n) out.push('- ' + a[i++]);
  while (j < m) out.push('+ ' + b[j++]);
  return out;
}

function openTerminal(opener) {
  // The real path is /dev/tty. No environment variable overrides it (appsec S-01); tests pass `opener` to cmdApply as a module call.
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

function deskHoldsRecords(repoRoot, currentBackend) {
  if (currentBackend === 'tabtab') return true; // cannot be inspected offline: fail closed
  try {
    const r = require('child_process').execFileSync('git', ['-c', 'core.fsmonitor=', '-c', 'core.hooksPath=/dev/null', '--no-pager', '-C', repoRoot, 'ls-tree', '-r', '--name-only', 'agency/desk', '--', 'events'], { stdio: ['ignore', 'pipe', 'ignore'], env: {} });
    return r.toString().trim() !== '';
  } catch (e) { return false; }
}

function cmdApply(draft, target, root, opener) {
  validateFile(draft, root);
  const tty = openTerminal(opener);
  if (!tty) { console.log('REFUSED: needs your terminal'); return 3; }
  const oldText = fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : '';
  const newText = fs.readFileSync(draft, 'utf8');
  const backendOf = (t) => { const m = /^desk:\n {2}backend: (\S+)$/m.exec(t); return m ? m[1] : null; };
  const ob = backendOf(oldText); const nb = backendOf(newText);
  if (oldText && ob !== nb && deskHoldsRecords(path.dirname(path.dirname(path.resolve(target))), ob)) {
    console.log('backend change needs migrate: not available');
    return 1;
  }
  const d = lineDiff(oldText.split('\n'), newText.split('\n'));
  const say = (s) => fs.writeSync(tty.w, s);
  say('Changes to ' + target + ':\n' + (d.length ? d.join('\n') : '(no change)') + '\nApply? [y/N] ');
  const ans = readLine(tty.r);
  if (!/^[yY]$/.test(ans.trim())) { say('\n'); console.log('not applied'); return 1; }
  fs.mkdirSync(path.dirname(target), { recursive: true });
  for (const x of [path.dirname(target), target]) { // a symlink is never written through
    let st = null;
    try { st = fs.lstatSync(x); } catch (e) { if (e.code !== 'ENOENT') throw e; }
    if (st && st.isSymbolicLink()) { say('\n'); console.log('unsafe_file ' + x + ':0'); return 1; }
  }
  const tmp = target + '.tmp-' + process.pid;
  let fd;
  try { fd = fs.openSync(tmp, fs.constants.O_WRONLY | fs.constants.O_CREAT | fs.constants.O_EXCL | fs.constants.O_NOFOLLOW, 0o644); } catch (e) { say('\n'); console.log('exists ' + tmp + ':0'); return 1; }
  try { fs.writeSync(fd, newText); } finally { fs.closeSync(fd); }
  fs.renameSync(tmp, target);
  say('\n');
  console.log('applied ' + target);
  return 0;
}

// ---------------------------------------------------------------- add / remove design.penpot (spec 0019 CB-14, CB-15)

// Replace the top-level `design:` block (or append one) with `block`; the rest of the file stays byte-identical.
function replaceDesign(text, block) {
  const lines = text.split('\n');
  if (lines[lines.length - 1] === '') lines.pop();
  const i = lines.findIndex((l) => /^design:\s*$/.test(l));
  const add = block.replace(/\n$/, '').split('\n');
  if (i < 0) return lines.concat(add).join('\n') + '\n';
  let j = i + 1;
  while (j < lines.length && (lines[j] === '' || /^\s/.test(lines[j]))) j++;
  return lines.slice(0, i).concat(add, lines.slice(j)).join('\n') + '\n';
}

function checkText(text, root) { // the result must pass the validator before anything is shown or written
  const tmp = path.join(require('os').tmpdir(), 'agency-edit-' + process.pid + '.yml');
  fs.writeFileSync(tmp, text, { mode: 0o600 });
  try { effectiveOf(tmp, 'project', root); } catch (e) { if (e instanceof Reject) e.file = 'result'; throw e; } finally { fs.unlinkSync(tmp); }
}

function writeAtomic(target, text) {
  const tmp = target + '.tmp-' + process.pid;
  fs.writeFileSync(tmp, text, { mode: 0o644 });
  fs.renameSync(tmp, target);
}

function designState(target) {
  const { value: v } = readParsed(target);
  return { v, tool: (v.design && v.design.tool) || 'none', text: fs.readFileSync(target, 'utf8') };
}

function cmdRemove(target, root, opener) {
  const st = designState(target);
  if (st.tool !== 'penpot') { console.log('ERR exists'); return 1; } // nothing to remove
  const tty = openTerminal(opener);
  if (!tty) { console.log('REFUSED: needs your terminal'); return 3; }
  const newText = replaceDesign(st.text, 'design:\n  tool: none\n');
  checkText(newText, root);
  const say = (s) => fs.writeSync(tty.w, s);
  const code = String((st.v.project && st.v.project.code) || '').toLowerCase();
  say('Changes to ' + target + ':\n' + lineDiff(st.text.split('\n'), newText.split('\n')).join('\n') + '\nRemove design.penpot? [y/N] ');
  if (!/^[yY]$/.test(readLine(tty.r).trim())) { say('\n'); console.log('ERR declined'); return 1; }
  writeAtomic(target, newText);
  say('\nLeft in place (nothing was started, stopped or deleted):\n  the Penpot install and its Docker volumes\n  ~/.config/penpot/' + code + '.token\n  ~/.config/penpot/' + code + '.url\n  ~/.config/penpot/' + code + '.project\n');
  console.log('penpot: removed');
  return 0;
}

async function cmdAdd(target, root, opts) {
  const st = designState(target);
  if (st.tool === 'penpot') { console.log('ERR exists'); return 1; }
  const tty = openTerminal(opts.opener);
  if (!tty) { console.log('REFUSED: needs your terminal'); return 3; }
  const PS = require('./penpot-setup.js');
  const I = require('./penpot/install.js');
  const L = require('./penpot/link.js');
  const p = st.v.project || {};
  const code = String(p.code || '').toLowerCase();
  if (!PS.CODE_RE.test(code)) { console.log('ERR code_invalid'); return 4; }
  const name = p.title !== undefined ? p.title : p.code;
  const newText = replaceDesign(st.text, 'design:\n  tool: penpot\n  penpot:\n    project_name: ' + q(name) + '\n');
  checkText(newText, root);
  const out = (s) => fs.writeSync(tty.w, s);
  // 1. detect (reads only)
  const mo = { defaultUrl: opts.defaultUrl, pinFile: opts.pinFile, timeoutMs: opts.timeoutMs }; // module-call seams for tests (CB-17); never the environment
  const det = await PS.detectCore(code, mo);
  if (det.code !== 0) { console.log(det.line); return det.code; }
  const res = PS.resolveUrl(code, mo);
  if (res.err || !res.url) { console.log('ERR url_invalid'); return 1; }
  // 2. token (hidden prompt; held in memory; nothing is sent or written yet)
  let token;
  try { if (!L.hasToken(code)) token = L.promptHidden(tty.w); } catch (e) { if (e instanceof L.Fail) { console.log('ERR ' + e.code); return e.exit; } throw e; }
  if (token !== undefined && (!token || token.length > 4096 || /[^\x21-\x7e]/.test(token))) { console.log('ERR token_invalid'); return 1; }
  // 3. one plan, one confirmation
  const diff = lineDiff(st.text.split('\n'), newText.split('\n'));
  const gate = (consentLines) => {
    out('\nPlan: add design.penpot to ' + target + '\nDetect: ' + det.line + '\n');
    if (consentLines) out(consentLines.join('\n') + '\n');
    out('Link: check the Penpot identity and the token, find or create the project ' + q(name) + ' in the default team, store ~/.config/penpot/' + code + '.url and .project' + (token !== undefined ? ' and .token' : '') + ' (mode 600)\n');
    out('Config changes:\n' + diff.join('\n') + '\nProceed? [y/N] ');
    const a = readLine(tty.r).trim();
    out('\n');
    return /^[yY]$/.test(a);
  };
  if (/^penpot: (installed-not-running|absent)/.test(det.line)) {
    const r = await I.up({ baseUrl: opts.baseUrl, url: res.url.href, tty: tty.w, gate, pinFile: opts.pinFile });
    if (r.code !== 0) { console.log(r.line); return r.code; }
    const waitMs = Number(opts.waitMs) > 0 ? Number(opts.waitMs) : 180000;
    const t0 = Date.now();
    let d2 = await PS.detectCore(code, mo);
    while (!/^penpot: reachable/.test(d2.line) && Date.now() - t0 < waitMs) {
      await new Promise((ok) => setTimeout(ok, 1000));
      d2 = await PS.detectCore(code, mo);
    }
    if (!/^penpot: reachable/.test(d2.line)) { console.log('ERR timeout'); return 1; }
  } else if (!gate(null)) { console.log('ERR declined'); return 1; }
  // 4. link, then the config; a failed step leaves both untouched
  const lr = await L.link({ url: res.url, code, projectName: name, tty: tty.w, token, timeoutMs: opts.timeoutMs });
  if (lr.code !== 0) { console.log(lr.line); return lr.code; }
  writeAtomic(target, newText);
  console.log('penpot: added');
  return 0;
}

// ---------------------------------------------------------------- CLI

function usage() {
  console.error('usage: agency-config.js validate <file>... | effective [--json] <project.yml> | init (--answers <file|-> | --accept-all) [--repo-name N] [--taken A,B] [--out F] | answers <project.yml> | apply <draft> [--target F] | add design.penpot [--target F] [--base-url URL] | remove design.penpot [--target F]   (all take [--root DIR])');
  return 2;
}

// mo: module-call seams for tests {defaultUrl, pinFile, timeoutMs, waitMs}; the CLI entry passes none (CB-17).
function main(argv, mo) {
  const cmd = argv[0];
  const opt = { root: DEFAULT_ROOT, json: false, accept: false, files: [] };
  for (let i = 1; i < argv.length; i++) {
    const x = argv[i];
    const val = () => { if (i + 1 >= argv.length) throw new Error('usage'); return argv[++i]; };
    if (x === '--root') opt.root = path.resolve(val());
    else if (x === '--json') opt.json = true;
    else if (x === '--accept-all') opt.accept = true;
    else if (x === '--undo') opt.undo = true;
    else if (x === '--answers') opt.answers = val();
    else if (x === '--repo-name') opt.repo = val();
    else if (x === '--taken') opt.taken = val().split(',').filter(Boolean);
    else if (x === '--out') opt.out = val();
    else if (x === '--target') opt.target = val();
    else if (x === '--base-url') opt.baseUrl = val();
    else if (x.startsWith('--')) return usage();
    else opt.files.push(x);
  }
  try {
    if (cmd === 'validate') {
      if (!opt.files.length) return usage();
      for (const f of opt.files) { validateFile(f, opt.root); console.log('ok ' + f); }
      return 0;
    }
    if (cmd === 'effective') {
      if (opt.files.length !== 1) return usage();
      const e = effectiveOf(opt.files[0], 'project', opt.root);
      const c = canon(e);
      console.log(opt.json ? JSON.stringify({ sha12: sha12(c), effective: JSON.parse(c) }) : 'sha12 ' + sha12(c));
      return 0;
    }
    if (cmd === 'init') {
      if (!opt.answers && !opt.accept) return usage();
      let ans = {};
      if (opt.answers) {
        try { ans = JSON.parse(fs.readFileSync(opt.answers === '-' ? 0 : opt.answers, 'utf8')); } catch (e) { throw rej('answers_unreadable', opt.answers, 1); }
        if (!isObj(ans)) throw rej('answers_unreadable', opt.answers, 1);
      }
      const text = buildInit(ans, opt.root, { repo: opt.repo !== undefined ? opt.repo : path.basename(process.cwd()), taken: opt.taken, acceptAll: opt.accept });
      // the result must pass the validator before it leaves this command
      const tmp = path.join(require('os').tmpdir(), 'agency-init-' + process.pid + '.yml');
      fs.writeFileSync(tmp, text, { mode: 0o600 });
      try { effectiveOf(tmp, 'project', opt.root); } catch (e) { if (e instanceof Reject) e.file = 'init-output'; throw e; } finally { fs.unlinkSync(tmp); }
      if (opt.out) { fs.mkdirSync(path.dirname(path.resolve(opt.out)), { recursive: true }); fs.writeFileSync(opt.out, text, { flag: 'wx' }); console.log('wrote ' + opt.out); } else process.stdout.write(text);
      return 0;
    }
    if (cmd === 'answers') {
      if (opt.files.length !== 1) return usage();
      console.log(JSON.stringify(answersOf(opt.files[0], opt.root)));
      return 0;
    }
    if (cmd === 'optout') { // spec 0016 AC-39: marker ~/.cache/agency/optout/<repo-sha>, empty, 600; silences the session-start line
      if (opt.files.length) return usage();
      const D = require('./desk/common.js');
      const top = D.repoTop(process.cwd());
      if (!top) { console.log('not_a_repo -:0'); return 1; }
      const id = D.sha12(D.mainWorktree(top));
      const dir = path.join(D.cacheRoot(), 'optout');
      const marker = path.join(dir, id);
      if (opt.undo) { try { fs.unlinkSync(marker); } catch (e) { if (e.code !== 'ENOENT') throw e; } console.log('optout off ' + id); return 0; }
      fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
      fs.closeSync(fs.openSync(marker, 'a', 0o600));
      fs.chmodSync(marker, 0o600);
      console.log('optout on ' + id);
      return 0;
    }
    if (cmd === 'apply') {
      if (opt.files.length !== 1) return usage();
      return cmdApply(opt.files[0], opt.target || path.join(process.cwd(), '.agency', 'project.yml'), opt.root);
    }
    if (cmd === 'add' || cmd === 'remove') {
      if (opt.files.length !== 1 || opt.files[0] !== 'design.penpot') return usage();
      const tgt = opt.target || path.join(process.cwd(), '.agency', 'project.yml');
      if (cmd === 'remove') return cmdRemove(tgt, opt.root);
      return cmdAdd(tgt, opt.root, Object.assign({}, mo || {}, { baseUrl: opt.baseUrl })).catch((e) => asyncFail(e, tgt));
    }
    return usage();
  } catch (e) {
    if (e instanceof Reject) { console.log(e.code + ' ' + e.file + ':' + e.line); return 1; }
    if (e instanceof NeedsMapping) { console.log('needs_mapping ' + e.question); return 4; }
    if (e && e.message === 'usage') return usage();
    if (e && e.code === 'EEXIST') { console.log('exists ' + opt.out + ':0'); return 1; }
    console.log('parser_error ' + (opt.files[0] || '-') + ':0'); // fail closed
    return 1;
  }
}

module.exports = { validPathCode, recommendDesign, parse, loadCore, validateFile, effectiveOf, buildInit, answersOf, deriveCode, canon, sha12, Reject, NeedsMapping, main, cmdApply,
  MODES, PLANS, loadModes, readUserProfile, readUserProfileText, userProfilePath, validateUserProfileText, resolveModels, suggestMode, lineDiff, assertSafeFile,
  loadOnboarding, deskHoldsRecords, ONBOARDING_IDS };
// add is async: failures print the same lines as the sync path and fail closed
function asyncFail(e, tgt) {
  if (e instanceof Reject) { console.log(e.code + ' ' + e.file + ':' + e.line); return 1; }
  console.log('ERR policy');
  return 4;
}
if (require.main === module) {
  const rc = main(process.argv.slice(2));
  if (rc && typeof rc.then === 'function') rc.then((c) => { process.exitCode = c; }); else process.exitCode = rc;
}
