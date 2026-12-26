#!/usr/bin/env node
// harness/bin/ci-reuse.js (spec 0058, 7.2): has this exact file tree already passed a full dev push run?
// Prints one line on stdout, a run id or "full", and one fixed reason on stderr. Any doubt is "full".
// The reason never carries a response text, header or token.
"use strict";
const { execFileSync } = require("child_process");

const MAX_AGE = 7 * 24 * 60 * 60 * 1000;
const full = (reason) => ["full", reason];

async function find(env) {
  const wanted = env.GITHUB_EVENT_NAME === "pull_request" ? ["test", "main"].includes(env.GITHUB_BASE_REF)
    : env.GITHUB_EVENT_NAME === "push" && ["refs/heads/test", "refs/heads/main"].includes(env.GITHUB_REF);
  if (!wanted) return full("the target is not test or main");
  const repo = env.GITHUB_REPOSITORY;
  if (!env.GITHUB_TOKEN || !/^(?!\.\.?\/)[\w.-]+\/(?!\.\.?$)[\w.-]+$/.test(repo || "")) return full("token or repository name missing or malformed");
  let tree;
  try { tree = execFileSync("git", ["rev-parse", "HEAD^{tree}"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); }
  catch { return full("no git tree here"); }

  const now = Date.now();
  const query = new URLSearchParams({ event: "push", branch: "dev", per_page: "100", created: ">=" + new Date(now - MAX_AGE).toISOString().replace(/\.\d{3}Z$/, "Z") });
  let body;
  try {
    // one signal for request and body; a redirect is not followed, so the token goes nowhere else
    const res = await fetch(`${env.GITHUB_API_URL}/repos/${repo}/actions/workflows/check.yml/runs?${query}`, {
      headers: { authorization: "Bearer " + env.GITHUB_TOKEN, accept: "application/vnd.github+json" },
      redirect: "manual",
      signal: AbortSignal.timeout(5000),
    });
    if (res.status !== 200) { await res.body?.cancel(); return full("the HTTP status is not 200"); }
    body = await res.json();
  } catch { return full("the request failed or the answer is not JSON"); }
  if (!Array.isArray(body?.workflow_runs)) return full("the answer holds no run list");

  const same = body.workflow_runs.filter((r) => r?.head_commit?.tree_id === tree);
  if (!same.length) return full("no run of this tree");
  const times = same.map((r) => (typeof r.created_at === "string" ? Date.parse(r.created_at) : NaN));
  if (times.some(Number.isNaN)) return full("a run of this tree has no readable date");
  const latest = Math.max(...times);
  const age = now - latest;
  const proven = (r) => Number.isSafeInteger(r.id) && r.id > 0
    && r.event === "push" && r.head_branch === "dev" && r.status === "completed" && r.conclusion === "success"
    && r.head_repository?.full_name === repo
    && typeof r.head_sha === "string" && r.head_commit.id === r.head_sha;
  const newest = same.filter((r, i) => times[i] === latest);
  if (age < 0 || age > MAX_AGE || !newest.every(proven)) return full("the newest run of this tree does not prove it");
  return [String(newest[0].id), "the same tree passed on dev"];
}

find(process.env).catch(() => full("unexpected error")).then(([line, reason]) => {
  process.stderr.write(`ci-reuse: ${reason}\n`);
  process.stdout.write(line + "\n");
});
