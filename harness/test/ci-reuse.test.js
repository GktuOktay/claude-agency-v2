#!/usr/bin/env node
// Spec 0058 AC-5 to AC-8: harness/bin/ci-reuse.js and the workflow that calls it. Run by check-fast.sh (R-5).
// GitHub's API is a stub on 127.0.0.1 and the child environment is built from scratch: no network, no real GITHUB_* value.
"use strict";
const fs = require("fs");
const os = require("os");
const path = require("path");
const http = require("http");
const { spawn, spawnSync } = require("child_process");

const HARNESS = path.resolve(__dirname, "..");
const SCRIPT = path.join(HARNESS, "bin", "ci-reuse.js");
const WORKFLOW = path.join(HARNESS, "..", ".github", "workflows", "check.yml");
const TMP = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "ci-reuse-")));
process.on("exit", () => fs.rmSync(TMP, { recursive: true, force: true }));

let pass = 0, fail = 0;
function ok(name, cond, detail) {
  if (cond) { pass++; console.log("ok    " + name); }
  else { fail++; console.log("FAIL  " + name + (detail === undefined ? "" : " :: " + JSON.stringify(detail).slice(0, 400))); }
}

// ---- a temporary git repository with one commit ----
const REPO = path.join(TMP, "repo"), PLAIN = path.join(TMP, "plain");
fs.mkdirSync(REPO); fs.mkdirSync(PLAIN);
const GITENV = { PATH: process.env.PATH, HOME: TMP, GIT_CONFIG_NOSYSTEM: "1", GIT_CONFIG_GLOBAL: "/dev/null" };
function git(...args) {
  const r = spawnSync("git", ["-C", REPO, "-c", "user.email=t@t", "-c", "user.name=t", "-c", "commit.gpgsign=false", ...args], { env: GITENV, encoding: "utf8" });
  if (r.status !== 0) throw new Error("git " + args[0] + " failed: " + r.stderr);
  return r.stdout.trim();
}
git("init", "-q");
fs.writeFileSync(path.join(REPO, "a.txt"), "a\n");
git("add", "a.txt");
git("commit", "-q", "-m", "base");
const TREE = git("rev-parse", "HEAD^{tree}");

const TOKEN = "stub-token-value-0058", NAME = "owner/repo-x";
const DAY = 24 * 60 * 60 * 1000;
const ago = (ms) => new Date(Date.now() - ms).toISOString().replace(/\.\d{3}Z$/, "Z");
function run_(over) {
  return {
    id: 1001, event: "push", head_branch: "dev", head_sha: "abc123", status: "completed", conclusion: "success",
    created_at: ago(60 * 60 * 1000), head_repository: { full_name: NAME }, head_commit: { id: "abc123", tree_id: TREE }, ...over,
  };
}
const list = (...runs) => ({ total_count: runs.length, workflow_runs: runs });
const answer = (body, status = 200) => (req, res) => { res.writeHead(status, { "content-type": "application/json" }); res.end(typeof body === "string" ? body : JSON.stringify(body)); };

const PR = (base) => ({ GITHUB_EVENT_NAME: "pull_request", GITHUB_BASE_REF: base, GITHUB_REF: "refs/pull/7/merge" });
const PUSH = (branch) => ({ GITHUB_EVENT_NAME: "push", GITHUB_REF: "refs/heads/" + branch });

// one stub server and one child per case; env overrides with undefined remove a variable
async function reuse({ handler, env = PR("test"), cwd = REPO, apiUrl }) {
  const requests = [];
  const server = http.createServer((req, res) => { requests.push({ method: req.method, url: req.url, auth: req.headers.authorization }); (handler || answer(list(run_())))(req, res); });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const full = { ...GITENV, GITHUB_API_URL: apiUrl || "http://127.0.0.1:" + server.address().port, GITHUB_REPOSITORY: NAME, GITHUB_TOKEN: TOKEN, ...env };
  for (const k of Object.keys(full)) if (full[k] === undefined) delete full[k];
  const started = Date.now();
  const child = spawn(process.execPath, [SCRIPT], { cwd, env: full, timeout: 20000 });
  let out = "", err = "";
  child.stdout.on("data", (d) => { out += d; });
  child.stderr.on("data", (d) => { err += d; });
  const code = await new Promise((r) => child.on("close", r));
  server.closeAllConnections();
  await new Promise((r) => server.close(r));
  return { out, err, code, requests, ms: Date.now() - started };
}
const oneReason = (r) => /^ci-reuse: [^\n]+\n$/.test(r.err) && !(r.out + r.err).includes(TOKEN);
function isFull(name, r, requests) {
  ok(name, r.out === "full\n" && r.code === 0 && oneReason(r) && r.requests.length === requests, { out: r.out, err: r.err, code: r.code, requests: r.requests.length });
}

async function main() {
  // AC-6, first: a newer run of the same tree that failed or still runs beats an older green one
  const good = run_({ id: 1, created_at: ago(2 * DAY) });
  for (const [what, over] of [["failed", { conclusion: "failure" }], ["still runs", { status: "in_progress", conclusion: null }]]) {
    const newer = run_({ id: 2, created_at: ago(DAY), ...over });
    for (const [order, runs] of [["newest first", [newer, good]], ["newest last", [good, newer]]]) {
      isFull("AC-6 a newer run of the same tree that " + what + " gives full (" + order + ")", await reuse({ handler: answer(list(...runs)) }), 1);
    }
  }

  // AC-5
  for (const [name, env] of [["pull request into test", PR("test")], ["pull request into main", PR("main")], ["push to test", PUSH("test")], ["push to main", PUSH("main")]]) {
    const r = await reuse({ env });
    ok("AC-5 " + name + ": prints the run id, exit 0, one reason line, no token", r.out === "1001\n" && r.code === 0 && oneReason(r), r);
    const q = r.requests[0] || { url: "http://x" };
    const u = new URL(q.url, "http://x");
    const since = Date.parse(u.searchParams.get("created")?.replace(/^>=/, "") || "");
    ok("AC-5 " + name + ": one GET with the path, query and token header of 7.2",
      r.requests.length === 1 && q.method === "GET" && q.auth === "Bearer " + TOKEN
      && u.pathname === "/repos/" + NAME + "/actions/workflows/check.yml/runs"
      && [...u.searchParams.keys()].sort().join() === "branch,created,event,per_page"
      && u.searchParams.get("event") === "push" && u.searchParams.get("branch") === "dev" && u.searchParams.get("per_page") === "100"
      && /^>=\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(u.searchParams.get("created")) && Math.abs(Date.now() - 7 * DAY - since) < 60000
      && !/[<>=]=/.test(q.url), q);
  }
  const older = run_({ id: 11, created_at: ago(2 * DAY) }), newest = run_({ id: 12, created_at: ago(DAY) });
  for (const [order, runs] of [["newest first", [newest, older]], ["newest last", [older, newest]]]) {
    const r = await reuse({ handler: answer(list(...runs)) });
    ok("AC-5 of two matching runs the newest is printed (" + order + ")", r.out === "12\n", r.out);
  }
  const many = await reuse({ handler: answer({ total_count: 101, workflow_runs: [run_({ id: 13, head_commit: { id: "abc123", tree_id: "0".repeat(40) } }), run_()] }) });
  ok("AC-5 a match beside total_count 101 is found", many.out === "1001\n", many.out);

  // AC-6: the answer cannot be trusted
  for (const [name, handler] of [
    ["HTTP 403", answer(list(run_()), 403)],
    ["HTTP 500", answer(list(run_()), 500)],
    ["a redirect", (req, res) => { if (req.url === "/moved") return answer(list(run_()))(req, res); res.writeHead(302, { location: "/moved" }); res.end(); }],
    ["no JSON", answer("<html>" + TOKEN)],
    ["a JSON null", answer("null")],
    ["workflow_runs missing", answer({ total_count: 0 })],
    ["workflow_runs no array", answer({ workflow_runs: { 0: run_() } })],
    ["no run", answer(list())],
  ]) isFull("AC-6 " + name + " gives full", await reuse({ handler }), 1);
  const slow = await Promise.all([
    reuse({ handler: () => {} }),
    reuse({ handler: (req, res) => { res.writeHead(200); res.write("{"); } }),
  ]);
  ["no answer in 5 s", "a body that does not end in 5 s"].forEach((name, i) => {
    isFull("AC-6 " + name + " gives full", slow[i], 1);
    ok("AC-6 " + name + ": gave up after about 5 s", slow[i].ms >= 4500 && slow[i].ms < 15000, slow[i].ms);
  });
  const closed = http.createServer();
  await new Promise((r) => closed.listen(0, "127.0.0.1", r));
  const port = closed.address().port;
  await new Promise((r) => closed.close(r));
  isFull("AC-6 connection refused gives full", await reuse({ apiUrl: "http://127.0.0.1:" + port }), 0);

  // AC-6: one run that would match but for one field
  for (const [name, over] of [
    ["another tree", { head_commit: { id: "abc123", tree_id: "0".repeat(40) } }],
    ["event pull_request", { event: "pull_request" }],
    ["head_branch test", { head_branch: "test" }],
    ["status in_progress", { status: "in_progress" }],
    ["conclusion failure", { conclusion: "failure" }],
    ["another head_repository", { head_repository: { full_name: "someone/fork" } }],
    ["head_commit null", { head_commit: null }],
    ["head_commit.id unequal to head_sha", { head_sha: "def456" }],
    ["created_at 7 days and 1 minute old", { created_at: ago(7 * DAY + 60000) }],
    ["created_at in the future", { created_at: ago(-60 * 60 * 1000) }],
    ["created_at missing", { created_at: undefined }],
    ["id a string", { id: "1001" }],
  ]) isFull("AC-6 " + name + " gives full", await reuse({ handler: answer(list(run_(over))) }), 1);

  // AC-6 (QA-01): an undated or tied newest run, an id of 0, no head commit hash on either side
  isFull("AC-6 an undated newer run of the same tree beside an older green one gives full",
    await reuse({ handler: answer(list(run_({ id: 3, created_at: undefined }), good)) }), 1);
  const tiedAt = ago(DAY);
  const green = run_({ id: 4, created_at: tiedAt }), red = run_({ id: 5, created_at: tiedAt, conclusion: "failure" });
  for (const [order, runs] of [["failed first", [red, green]], ["failed last", [green, red]]]) {
    isFull("AC-6 two newest runs of one date, one failed, give full (" + order + ")", await reuse({ handler: answer(list(...runs)) }), 1);
  }
  isFull("AC-6 id 0 gives full", await reuse({ handler: answer(list(run_({ id: 0 }))) }), 1);
  isFull("AC-6 head_sha and head_commit.id both absent give full",
    await reuse({ handler: answer(list(run_({ head_sha: undefined, head_commit: { tree_id: TREE } }))) }), 1);

  // AC-6: no request at all
  for (const [name, opts] of [
    ["a pull request into dev", { env: PR("dev") }],
    ["a push to dev", { env: PUSH("dev") }],
    ["another event", { env: { GITHUB_EVENT_NAME: "workflow_dispatch", GITHUB_REF: "refs/heads/main" } }],
    ["a missing token", { env: { ...PR("test"), GITHUB_TOKEN: undefined } }],
    ["a missing repository name", { env: { ...PR("test"), GITHUB_REPOSITORY: undefined } }],
    ["a malformed repository name", { env: { ...PR("test"), GITHUB_REPOSITORY: "owner/../x" } }],
    ["a dot segment as repository name", { env: { ...PR("test"), GITHUB_REPOSITORY: "owner/.." } }],
    ["a directory that is no git repository", { cwd: PLAIN }],
  ]) isFull("AC-6 " + name + " gives full without a request", await reuse(opts), 0);

  // AC-7: the matrix equals the parts check accepts (a lone copy of check: an accepted part ends other than 2)
  const yml = fs.readFileSync(WORKFLOW, "utf8");
  const bin = path.join(TMP, "lone", "harness", "bin");
  fs.mkdirSync(bin, { recursive: true });
  fs.copyFileSync(path.join(HARNESS, "bin", "check"), path.join(bin, "check"));
  const accepted = [];
  for (let n = 0; n <= 9; n++) if (spawnSync("sh", [path.join(bin, "check"), "--part", String(n), "--reused", "1"], { env: GITENV }).status !== 2) accepted.push(n);
  const matrix = (yml.match(/^\s*part: \[([^\]]*)\]$/m) || [, ""])[1].split(",").map(Number);
  ok("AC-7 the matrix list equals the parts check accepts", accepted.join() === matrix.join(), { accepted, matrix });

  // AC-8: the last run block of the workflow, as GitHub runs it
  const lines = yml.split("\n");
  const at = lines.map((l) => l.trim()).lastIndexOf("run: |");
  const indent = lines[at].indexOf("run:");
  const block = [];
  for (const l of lines.slice(at + 1)) { if (l.trim() && l.search(/\S/) <= indent) break; block.push(l.slice(indent + 2)); }
  const closing = (RESULT, RUNS) => spawnSync("bash", ["-e", "-c", block.join("\n")], { env: { PATH: process.env.PATH, RESULT, RUNS }, encoding: "utf8" });
  for (const [result, runs, line] of [["success", "full full full", "CHECK GREEN (full)"], ["success", "42 42 42", "CHECK REUSED: run 42"], ["success", "42 full 43", "CHECK REUSED: run 42 43"]]) {
    const r = closing(result, runs);
    ok("AC-8 " + result + " with " + runs + " prints " + line, r.status === 0 && r.stdout === line + "\n", { status: r.status, out: r.stdout });
  }
  for (const [result, runs] of [["failure", "full full full"], ["cancelled", "full full full"], ["skipped", "full full full"], ["success", "full full"]]) {
    const r = closing(result, runs);
    ok("AC-8 " + result + " with " + runs + " exits 1 without a green or reused line", r.status === 1 && !/CHECK (GREEN|REUSED)/.test(r.stdout) && r.stdout.startsWith("CHECK FAILED"), { status: r.status, out: r.stdout });
  }
}

main().catch((e) => { fail++; console.log("FAIL  unexpected: " + e.stack); }).then(() => {
  console.log(fail ? `CI-REUSE TESTS FAILED: ${pass} passed, ${fail} failed` : `CI-REUSE TESTS GREEN: ${pass} passed, 0 failed`);
  process.exitCode = fail ? 1 : 0;
});
