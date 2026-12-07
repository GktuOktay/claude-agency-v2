#!/usr/bin/env node
// footprint.js: static token footprint of the company setup. Zero dependencies.
//   node footprint.js            print the table (largest first)
//   node footprint.js --home <d> measure what an install left in <d> (agents/, skills/, rules/ of a CLAUDE_HOME), not this repo
// Tokens are estimated as chars / 4 (an approximation, good enough to catch growth).
"use strict";
const fs = require("fs");
const path = require("path");

let ROOT = path.resolve(__dirname, "..", "..");
let DIRS = { agents: ".claude/agents", skills: ".claude/skills", rules: ".claude/rules" };
let HOME_MODE = false;
const tok = (s) => Math.ceil(s.length / 4);
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const list = (dir, f) => { try { return fs.readdirSync(path.join(ROOT, dir)).filter(f).sort(); } catch (e) { return []; } };
const fm = (text) => { const m = text.match(/^---\n([\s\S]*?)\n---\n/); return m ? m[1] : ""; };
const desc = (text) => (fm(text).match(/^description:\s*(.*)$/m) || [])[1] || "";
const skillsOf = (text) => [...fm(text).matchAll(/^\s+-\s+(\S+)$/gm)].map((m) => m[1]);

function measure() {
  const agents = list(DIRS.agents, (f) => f.endsWith(".md")).map((f) => ({ name: f.replace(/\.md$/, ""), text: read(`${DIRS.agents}/${f}`) }));
  const skills = {};
  for (const d of list(DIRS.skills, (d) => fs.existsSync(path.join(ROOT, DIRS.skills, d, "SKILL.md")))) skills[d] = read(`${DIRS.skills}/${d}/SKILL.md`);
  const rules = list(DIRS.rules, (f) => f.endsWith(".md")).map((f) => ({ name: f, text: read(`${DIRS.rules}/${f}`) }));
  const always = {
    "agent descriptions": agents.reduce((a, x) => a + tok(desc(x.text)), 0),
    "skill descriptions": Object.values(skills).reduce((a, t) => a + tok(desc(t)), 0),
    rules: rules.reduce((a, r) => a + tok(r.text), 0),
  };
  const spawn = agents.map((a) => ({ name: a.name, tokens: tok(a.text.replace(/^---\n[\s\S]*?\n---\n/, "")) + skillsOf(a.text).reduce((s, k) => s + (skills[k] ? tok(skills[k]) : 0), 0) }));
  return { always, alwaysTotal: Object.values(always).reduce((a, b) => a + b, 0), claudeMd: HOME_MODE ? 0 : tok(read("CLAUDE.md")), rules: rules.map((r) => ({ name: r.name, tokens: tok(r.text) })), spawn };
}

module.exports = { measure };

if (require.main === module) {
  const a = process.argv.slice(2);
  if (a.length) {
    const ok = a.length === 2 && a[0] === "--home" && a[1] && fs.existsSync(a[1]) && fs.statSync(a[1]).isDirectory();
    if (!ok) { console.error("usage: footprint.js [--home <dir>]  (<dir> must exist)"); process.exit(2); }
    ROOT = path.resolve(a[1]); DIRS = { agents: "agents", skills: "skills", rules: "rules" }; HOME_MODE = true;
  }
  const m = measure();
  console.log(`Always loaded in every chat (est. tokens): ${m.alwaysTotal}`);
  for (const [k, v] of Object.entries(m.always)) console.log(`  ${k}: ${v}`);
  for (const r of m.rules) console.log(`    ${r.name}: ${r.tokens}`);
  if (!HOME_MODE) console.log(`CLAUDE.md (this project only): ${m.claudeMd}`);
  console.log("Per agent spawn (body + its skills):");
  for (const s of m.spawn.sort((a, b) => b.tokens - a.tokens)) console.log(`  ${s.name}: ${s.tokens}`);
}
