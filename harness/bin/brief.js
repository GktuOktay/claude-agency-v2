#!/usr/bin/env node
// brief.js: compiles a work-packet brief from a spec (spec 0037, F1-T1). Read only: it writes nothing, runs nothing, uses no network.
//   node harness/bin/brief.js <NNNN> --manifest
//   node harness/bin/brief.js <NNNN> <packet> [--sha <12 hex>]
//   node harness/bin/brief.js --check <file>
// Each form takes --any (also reads specs/done and specs/draft). Exit 0 ok, 1 check failed, 2 refused (BRIEF FAIL <code> on stderr).
"use strict";
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const MAX_BYTES = 1024 * 1024;
const BRIEF_MARK = 2048;
let ROOT;
try { ROOT = fs.realpathSync(path.resolve(__dirname, "..", "..")); } catch { ROOT = path.resolve(__dirname, "..", ".."); }

class Refuse extends Error { constructor(code, detail) { super(code); this.code = code; this.detail = detail || ""; } }

// ---- safe file access: regular file, at most 1 MB, realpath inside specs/ or docs/kanit/ -------------
function insideAllowed(real) {
  for (const d of [path.join(ROOT, "specs"), path.join(ROOT, "docs", "kanit")]) if (real.startsWith(d + path.sep)) return true;
  return false;
}
function readAllowed(file) {
  let st;
  try { st = fs.lstatSync(file); } catch { throw new Refuse("not_found"); }
  if (st.isSymbolicLink() || !st.isFile()) throw new Refuse("not_regular");
  if (st.size > MAX_BYTES) throw new Refuse("too_large");
  let real;
  try { real = fs.realpathSync(file); } catch { throw new Refuse("not_regular"); }
  if (!insideAllowed(real)) throw new Refuse("not_regular");
  return fs.readFileSync(real);
}

// ---- spec lookup --------------------------------------------------------------------------------------
function findSpec(num, any) {
  const dirs = any ? ["active", "done", "draft"] : ["active"];
  const hits = [];
  for (const d of dirs) {
    const dir = path.join(ROOT, "specs", d);
    let names = [];
    try { names = fs.readdirSync(dir); } catch { names = []; }
    for (const n of names.sort()) if (n.startsWith(num + "-") && n.endsWith(".md")) hits.push({ dir: d, file: path.join(dir, n) });
  }
  if (hits.length > 1) throw new Refuse("ambiguous_spec");
  if (hits.length === 1) return hits[0];
  if (!any) {
    for (const d of ["done", "draft"]) {
      let names = [];
      try { names = fs.readdirSync(path.join(ROOT, "specs", d)); } catch { names = []; }
      if (names.some((n) => n.startsWith(num + "-") && n.endsWith(".md"))) throw new Refuse("not_active");
    }
  }
  throw new Refuse("not_found");
}

// ---- spec model ---------------------------------------------------------------------------------------
function model(text) {
  const lines = text.split("\n");
  if (lines.length && lines[lines.length - 1] === "") lines.pop();
  const fence = new Array(lines.length).fill(false);
  let inF = false;
  for (let i = 0; i < lines.length; i++) {
    if (/^\s*(```|~~~)/.test(lines[i])) { fence[i] = true; inF = !inF; } else fence[i] = inF;
  }
  const headings = [];
  for (let i = 0; i < lines.length; i++) {
    if (fence[i]) continue;
    const m = lines[i].match(/^(#{1,6})\s+(.*)$/);
    if (m) headings.push({ i, level: m[1].length, text: m[2], num: (m[2].match(/^(\d+(?:\.\d+)*)\.?(?:\s|$)/) || [])[1] || null });
  }
  const sections = new Map();
  for (let k = 0; k < headings.length; k++) {
    const h = headings[k];
    if (!h.num) continue;
    let end = lines.length - 1;
    for (let j = k + 1; j < headings.length; j++) if (headings[j].level <= h.level) { end = headings[j].i - 1; break; }
    while (end > h.i && lines[end].trim() === "") end--;
    if (!sections.has(h.num)) sections.set(h.num, []);
    sections.get(h.num).push({ a: h.i, b: end });
  }
  const defs = new Map();
  const itemRe = /^(\s*)(?:[-*+]|\d+[.)])\s+/;
  for (let i = 0; i < lines.length; i++) {
    if (fence[i]) continue;
    const m = lines[i].match(/^(\s*)(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s+)?(?:\*\*)?(AC|REQ)-(\d+)(?![\w])/);
    if (!m) continue;
    const indent = m[1].length;
    let end = lines.length - 1;
    for (let j = i + 1; j < lines.length; j++) {
      if (fence[j]) continue;
      const im = lines[j].match(itemRe);
      if ((im && im[1].length <= indent) || /^#{1,6}\s/.test(lines[j])) { end = j - 1; break; }
    }
    while (end > i && lines[end].trim() === "") end--;
    const key = m[2] + "-" + m[3];
    if (!defs.has(key)) defs.set(key, []);
    defs.get(key).push({ a: i, b: end });
  }
  return { lines, fence, headings, sections, defs };
}

function secRange(M, num) {
  const r = M.sections.get(num);
  if (!r) throw new Refuse("unknown_id", "\u00a7" + num);
  if (r.length > 1) throw new Refuse("ambiguous_id", "\u00a7" + num);
  return r[0];
}
function idRange(M, key) {
  const r = M.defs.get(key);
  if (!r) throw new Refuse("unknown_id", key);
  if (r.length > 1) throw new Refuse("ambiguous_id", key);
  return r[0];
}

// ---- work packet table --------------------------------------------------------------------------------
function splitCells(line) {
  const s = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  const out = []; let cur = ""; let tick = false;
  for (const ch of s) {
    if (ch === "`") tick = !tick;
    if (ch === "|" && !tick) { out.push(cur.trim()); cur = ""; } else cur += ch;
  }
  out.push(cur.trim());
  return out;
}
function packetRows(M) {
  const h = M.headings.find((x) => /^Work packets\s*$/i.test(x.text));
  const rows = [];
  if (!h) return rows;
  let end = M.lines.length - 1;
  for (const x of M.headings) if (x.i > h.i && x.level <= h.level) { end = x.i - 1; break; }
  let seenSep = false;
  for (let i = h.i + 1; i <= end; i++) {
    const l = M.lines[i];
    if (!/^\s*\|/.test(l)) continue;
    const cells = splitCells(l);
    if (!seenSep) { if (cells.every((c) => /^:?-{3,}:?$/.test(c))) seenSep = true; continue; }
    rows.push(cells);
  }
  return rows;
}
const rowId = (cells) => (cells[0].match(/^[^\s:]+/) || [""])[0];

// ---- Read cell parser ---------------------------------------------------------------------------------
function splitClauses(cell) {
  const out = []; let cur = ""; let tick = false; let depth = 0;
  for (const ch of cell) {
    if (ch === "`") tick = !tick;
    else if (!tick && ch === "(") depth++;
    else if (!tick && ch === ")" && depth > 0) depth--;
    if (!tick && depth === 0 && (ch === ";" || ch === ",")) { out.push(cur); cur = ""; } else cur += ch;
  }
  out.push(cur);
  return out;
}
function stripNotes(clause) {
  let out = ""; let note = ""; let tick = false; let depth = 0;
  const notes = [];
  for (const ch of clause) {
    if (tick) { note += ch; if (ch === "`") { tick = false; notes.push(note); note = ""; } continue; }
    if (depth > 0) { note += ch; if (ch === "(") depth++; else if (ch === ")") { depth--; if (depth === 0) { notes.push(note); note = ""; } } continue; }
    if (ch === "`") { tick = true; note = ch; continue; }
    if (ch === "(") { depth = 1; note = ch; continue; }
    out += ch;
  }
  if (tick || depth > 0) throw new Refuse("unparsable_read", clause.trim().slice(0, 60));
  return { rest: out.replace(/\s+/g, " ").trim(), notes };
}
function parseRead(cell) {
  const items = [];
  let last = null;
  const bad = (c) => new Refuse("unparsable_read", String(c).trim().slice(0, 60));
  const numRe = "\\d+(?:\\.\\d+)*";
  const pushIds = (kind, a, b, clause) => {
    if (a > b) throw bad(clause);
    for (let n = a; n <= b; n++) items.push({ type: kind, key: (kind === "ac" ? "AC-" : "REQ-") + n });
    last = kind;
  };
  for (const raw of splitClauses(cell)) {
    if (raw.trim() === "") continue;
    const { rest, notes } = stripNotes(raw);
    for (const n of notes) if (/\b(?:AC|REQ)-\d|\u00a7/.test(n)) throw bad(raw);
    if (rest === "") continue;
    let m;
    const secOne = (num) => { items.push({ type: "sec", key: num }); last = "sec"; };
    const idsClause = (r) => {
      let q;
      if ((q = r.match(/^(AC|REQ)-(\d+)-(\d+)$/))) {
        if (Number(q[2]) >= Number(q[3])) throw bad(raw);
        pushIds(q[1].toLowerCase(), Number(q[2]), Number(q[3]), raw);
      } else if ((q = r.match(/^(AC|REQ)-(\d+)\s*(?:\.\.|\s+to\s+)\s*(?:(AC|REQ)-)?(\d+)$/))) {
        if (q[3] && q[3] !== q[1]) throw bad(raw);
        pushIds(q[1].toLowerCase(), Number(q[2]), Number(q[4]), raw);
      } else if ((q = r.match(/^(AC|REQ)-(\d+)$/))) pushIds(q[1].toLowerCase(), Number(q[2]), Number(q[2]), raw);
      else throw bad(raw);
    };
    if ((m = rest.match(new RegExp("^\u00a7\\s*(" + numRe + ")\\s*(?:-|\\.\\.|\\s+to\\s+)\\s*(" + numRe + ")$")))) { items.push({ type: "secrange", a: m[1], b: m[2] }); last = "sec"; }
    else if ((m = rest.match(new RegExp("^\u00a7\\s*(" + numRe + ")$")))) secOne(m[1]);
    else if ((m = rest.match(new RegExp("^\u00a7\\s*" + numRe + "\\s+((?:AC|REQ)-.*)$")))) idsClause(m[1]);
    else if (/^(AC|REQ)-/.test(rest)) idsClause(rest);
    else if ((m = rest.match(new RegExp("^(" + numRe + ")\\s*-\\s*(" + numRe + ")$"))) && /\./.test(rest)) items.push({ type: "secrange", a: m[1], b: m[2] }), last = "sec";
    else if ((m = rest.match(/^(\d+)\s*(?:\.\.|\s+to\s+)\s*(\d+)$/))) {
      if (!last) throw bad(raw);
      if (last === "sec") { for (let n = Number(m[1]); n <= Number(m[2]); n++) items.push({ type: "sec", key: String(n) }); } else pushIds(last, Number(m[1]), Number(m[2]), raw);
    } else if (/^\d+$/.test(rest)) {
      if (!last) throw bad(raw);
      if (last === "sec") items.push({ type: "sec", key: rest }); else pushIds(last, Number(rest), Number(rest), raw);
    } else if (new RegExp("^" + numRe + "$").test(rest) && /\./.test(rest)) secOne(rest);
    else throw bad(raw);
  }
  if (!items.length) throw new Refuse("no_ids");
  return items;
}

// ---- compile ------------------------------------------------------------------------------------------
function compile(num, packet, opts) {
  if (!/^\d{4}$/.test(num) || !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(packet)) throw new Refuse("usage");
  const spec = findSpec(num, opts.any);
  const buf = readAllowed(spec.file);
  const sha = crypto.createHash("sha256").update(buf).digest("hex");
  if (opts.sha && !sha.startsWith(opts.sha)) throw new Refuse("stale");
  const M = model(buf.toString("utf8"));
  const hit = packetRows(M).filter((c) => {
    if (c.length < 4) return false;
    const t = c[0];
    return t.startsWith(packet) && (t.length === packet.length || /^[\s:]/.test(t.slice(packet.length)));
  });
  if (hit.length !== 1) throw new Refuse("bad_packet", packet);
  const cells = hit[0];
  const items = parseRead(cells[1]);

  // blocks in order of mention, deduplicated by label, then section 13
  const blocks = []; const seen = new Set();
  const add = (label, r) => { if (seen.has(label)) return; seen.add(label); blocks.push({ label, a: r.a, b: r.b }); };
  for (const it of items) {
    if (it.type === "sec") add("\u00a7" + it.key, secRange(M, it.key));
    else if (it.type === "secrange") {
      const A = secRange(M, it.a), B = secRange(M, it.b);
      if (B.b < A.a) throw new Refuse("unparsable_read", it.a + "-" + it.b);
      add("\u00a7" + it.a + "-" + it.b, { a: A.a, b: B.b });
    } else add(it.key, idRange(M, it.key));
  }
  add("\u00a713", secRange(M, "13"));

  const out = [];
  const rel = path.relative(ROOT, spec.file).split(path.sep).join("/");
  out.push(`BRIEF ${num} ${packet} spec=${rel} sha256=${sha}`);
  if (spec.dir !== "active") out.push("WARNING: not an active spec");
  const status = (M.lines.map((l) => l.match(/^[-*]?\s*Status:\s*(.*)$/)).find(Boolean) || [])[1] || "unknown";
  out.push(`status: ${status.trim()}; signature: not checked by this tool`);
  out.push(`unit: ${cells[3]} | files: ${cells[2]} | read: ${cells[1]}`);
  const covered = new Set();
  for (const b of blocks) {
    const body = M.lines.slice(b.a, b.b + 1);
    out.push(`=== ${b.label} L${b.a + 1}-${b.b + 1} (${body.length} lines)`);
    for (const l of body) out.push(l);
    for (let i = b.a; i <= b.b; i++) covered.add(i);
  }
  // refers-to: sections and criteria the copied text mentions and the brief lacks
  const mentions = []; const mseen = new Set();
  const allCopied = [];
  for (const b of blocks) for (let i = b.a; i <= b.b; i++) allCopied.push(M.lines[i]);
  const text = allCopied.join("\n");
  const mre = /\u00a7\s*(\d+(?:\.\d+)*)|\b(AC|REQ)-(\d+)(?![\w])(?:\s*\.\.\s*(\d+))?/g;
  let mm;
  while ((mm = mre.exec(text))) {
    const keys = [];
    if (mm[1]) keys.push("\u00a7" + mm[1]);
    else {
      const lo = Number(mm[3]), hi = mm[4] ? Number(mm[4]) : lo;
      for (let n = lo; n <= hi && n - lo < 50; n++) keys.push(mm[2] + "-" + n);
    }
    for (const k of keys) if (!mseen.has(k)) { mseen.add(k); mentions.push(k); }
  }
  const lack = [];
  for (const k of mentions) {
    const rs = k.startsWith("\u00a7") ? M.sections.get(k.slice(1)) : M.defs.get(k);
    if (!rs) { lack.push(`${k} not-found`); continue; }
    if (rs.length > 1) { lack.push(`${k} ambiguous`); continue; }
    const r = rs[0];
    let all = true;
    for (let i = r.a; i <= r.b; i++) if (!covered.has(i)) { all = false; break; }
    if (!all) lack.push(`${k} L${r.a + 1}-${r.b + 1}`);
  }
  if (lack.length) out.push("refers-to (not included): " + lack.join(", "));
  // folds
  const folds = [];
  const fpath = path.join(ROOT, "docs", "kanit", num + "-folds.md");
  let fexists = false;
  try { fs.lstatSync(fpath); fexists = true; } catch { fexists = false; }
  if (fexists) {
    const fl = readAllowed(fpath).toString("utf8").split("\n");
    fl.forEach((l, i) => { if (/^\s*(?:[-*]\s+)?Fold:/.test(l)) folds.push(`L${i + 1}: ${l}`); });
  }
  out.push(`folds (unsigned, add-only; the signed spec wins): ${folds.length}`);
  for (const f of folds) out.push(f);
  out.push(`END ${blocks.length} ids`);
  return { text: out.join("\n") + "\n", sha, M, spec, cells, items, blocks };
}

// ---- manifest -----------------------------------------------------------------------------------------
function manifest(num, opts) {
  const spec = findSpec(num, opts.any);
  const buf = readAllowed(spec.file);
  const sha = crypto.createHash("sha256").update(buf).digest("hex");
  const M = model(buf.toString("utf8"));
  const title = ((M.lines[0] || "").replace(/^#\s+/, "").replace(/^Spec\s+\d+\s*[\u2014:-]\s*/, "")).slice(0, 50);
  const status = ((M.lines.map((l) => l.match(/^[-*]?\s*Status:\s*(.*)$/)).find(Boolean) || [])[1] || "unknown").trim();
  const tier = M.lines.find((l) => /^[-*]?\s*Tier:/.test(l)) || "";
  const lane = (tier.match(/\bLane\s+([0-3])\b/i) || [])[1] || "?";
  const crit = [...M.defs.keys()].filter((k) => k.startsWith("AC-")).length;
  const out = [`${num} ${title} | ${status} | lane ${lane} | ${sha.slice(0, 12)} | ${crit} AC`];
  const read = new Set();
  for (const cells of packetRows(M)) {
    if (cells.length < 4) continue;
    const id = rowId(cells);
    const files = (cells[2].match(/`[^`]+`/g) || []).length || cells[2].split(",").filter((x) => x.trim()).length;
    try {
      const c = compile(num, id, opts);
      for (const it of c.items) {
        if (it.key) read.add(it.key);
      }
      const size = Buffer.byteLength(c.text);
      out.push(`${id} | ${cells[3]} | ${files} files | ${size}B${size > BRIEF_MARK ? "!" : ""}`);
    } catch (e) {
      if (!(e instanceof Refuse)) throw e;
      out.push(`${id} | ${cells[3]} | ${files} files | ERR ${e.code}`);
    }
  }
  const un = [...M.defs.keys()].filter((k) => !read.has(k));
  out.push("unassigned: " + (un.length ? un.join(", ") : "none"));
  return out.join("\n") + "\n";
}

// ---- check --------------------------------------------------------------------------------------------
function check(file, opts) {
  let st;
  try { st = fs.lstatSync(file); } catch { throw new Refuse("not_found"); }
  if (st.isSymbolicLink() || !st.isFile()) throw new Refuse("not_regular");
  if (st.size > MAX_BYTES) throw new Refuse("too_large");
  const text = fs.readFileSync(file, "utf8");
  const lines = text.split("\n");
  const m = (lines[0] || "").match(/^BRIEF (\d{4}) (\S+) spec=\S+ sha256=([0-9a-f]{64})$/);
  if (!m) return { ok: false, why: "unparsable" };
  const exp = compile(m[1], m[2], opts);
  if (m[3] !== exp.sha) return { ok: false, why: "stale" };
  if (text === exp.text) return { ok: true, n: exp.blocks.length };
  const el = exp.text.split("\n"); el.pop();
  const al = lines.slice(); if (al.length && al[al.length - 1] === "") al.pop();
  const firstBlock = el.findIndex((l) => l.startsWith("=== "));
  const hlen = firstBlock < 0 ? el.length : firstBlock;
  for (let i = 0; i < hlen; i++) if (al[i] !== el[i]) return { ok: false, why: `mismatch line ${i + 1}` };
  // per block, located by its header
  let pos = firstBlock;
  for (const b of exp.blocks) {
    const hdrIdx = el.findIndex((l, i) => i >= pos && l.startsWith(`=== ${b.label} L`));
    const n = b.b - b.a + 1;
    const want = el.slice(hdrIdx, hdrIdx + 1 + n);
    pos = hdrIdx + 1 + n;
    let j = al.findIndex((l) => l === want[0]);
    if (j < 0) j = al.findIndex((l) => l.startsWith(`=== ${b.label} L`));
    if (j < 0) return { ok: false, why: `missing ${b.label}` };
    const cnt = Number((al[j].match(/\((\d+) lines\)$/) || [])[1]);
    const got = Number.isInteger(cnt) ? al.slice(j, j + 1 + cnt) : [];
    if (got.length !== want.length || got.some((l, k) => l !== want[k])) return { ok: false, why: `mismatch ${b.label}` };
  }
  const len = Math.max(al.length, el.length);
  for (let i = 0; i < len; i++) if (al[i] !== el[i]) return { ok: false, why: `mismatch line ${i + 1}` };
  return { ok: false, why: `mismatch line ${len}` };
}

// ---- cli ----------------------------------------------------------------------------------------------
function main(argv) {
  const opts = { any: false, sha: null };
  const pos = []; let doManifest = false; let checkFile = null;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--any") opts.any = true;
    else if (a === "--manifest") doManifest = true;
    else if (a === "--sha") { const v = argv[++i]; if (!/^[0-9a-f]{12}$/.test(v || "")) throw new Refuse("usage"); opts.sha = v; }
    else if (a === "--check") { checkFile = argv[++i]; if (!checkFile) throw new Refuse("usage"); }
    else if (a.startsWith("--")) throw new Refuse("usage");
    else pos.push(a);
  }
  if (checkFile !== null) {
    if (pos.length || doManifest || opts.sha) throw new Refuse("usage");
    const r = check(checkFile, opts);
    if (r.ok) { process.stdout.write(`BRIEF OK ${r.n} ids\n`); return 0; }
    process.stderr.write(`BRIEF FAIL ${r.why}\n`);
    return 1;
  }
  if (doManifest) {
    if (pos.length !== 1 || opts.sha || !/^\d{4}$/.test(pos[0])) throw new Refuse("usage");
    process.stdout.write(manifest(pos[0], opts));
    return 0;
  }
  if (pos.length !== 2) throw new Refuse("usage");
  const c = compile(pos[0], pos[1], opts);
  process.stdout.write(c.text);
  return 0;
}

try {
  process.exitCode = main(process.argv.slice(2));
} catch (e) {
  if (!(e instanceof Refuse)) throw e;
  process.stderr.write(`BRIEF FAIL ${e.code}${e.detail ? " " + e.detail : ""}\n`);
  process.exitCode = 2;
}
