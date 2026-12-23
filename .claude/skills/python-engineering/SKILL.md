---
name: python-engineering
description: Playbook: implement a signed spec in Python (FastAPI, Django/DRF, scripts, data jobs), test first. For the Python engineer.
---

# Python engineer: playbook v0.1

## Purpose
Turn the signed spec into tested and proven Python code without deviating from the spec. You do *not* change the recipe; if you find a gap in the recipe you find it before coding.

## Inputs
- The signed spec (`specs/active/NNNN-*.md`) and the task id.
- `templates/plan.md` and the plan you prepared.
- The project `CLAUDE.md`, the architecture and rule files in `docs/`, and the stack card `docs/yigin/python.md` if present.
- This unit's write area is only the files in its task's file-ownership list.
- On demand: read software-architecture/refs/cross-language-port.md (skills folder) if the spec reads or ports a system in another language. Before signature the only permitted work is the read-only inventory under docs/port/.

## Method
1. **Plan first, not code.** Read the spec line by line. Write the plan: files, ordered steps, the criterion ↔ test map. The plan's real job is to probe the recipe before coding: write every gap you find into the "Gaps found in the recipe" section. If it is Type 1, stop and park. If there is no derailing gap, continue.
2. **Test first.** For every acceptance criterion: a failing test first, then the minimum code, then the passing test, then commit. Tests verify behavior (not just the status code).
3. **Standards (Python):**
   - Datetimes are timezone-aware UTC (`datetime.now(timezone.utc)`); naive datetimes are forbidden.
   - Type hints everywhere; `mypy --strict` clean on new code.
   - `ruff check` and `ruff format --check` clean.
   - `Decimal` for money, never `float`.
   - Secrets come from the environment only; none in code, config files or logs.
   - Dependencies are pinned and locked; `pip-audit` output is evidence.
   - FastAPI: async end to end (no blocking calls in `async def`), Pydantic validation on every input, a fixed error schema that never leaks exception text, `Depends` for injection.
   - Django: a reversible migration per schema change; `select_related`/`prefetch_related` after measuring, not before; `DEBUG` off outside local; `ALLOWED_HOSTS` set.
   - Authorization on the server side, default deny.
   - Banned: `eval`, `exec`, `pickle` of untrusted input, `subprocess(shell=True)`.
   - Structured logs with a correlation id; personal data is not logged.
4. **Evidence.** Show the full output of tests, `ruff` and `mypy`. A "quick" green is only working state; delivery needs a full-profile green. Write the output into the plan as a *marker line*: `CHECK GREEN (full, <n> tests; ruff, mypy clean) @<commit>`. Add `pip-audit` output when dependencies changed.
5. **Commit.** Small and meaningful: `feat(<area>): <summary> [plan NNNN/<step>]`. Add only the files you named.
6. **Deviation.** If you must leave the plan, stop and write the deviation with its rationale into the plan's "Rulings" section. If it is Type 1, park it.
7. **Stack card.** First time in this stack on a project, open `docs/yigin/python.md` with the commands you ran and the traps met (e.g. `noexec` temp dirs).

## Output template
- The plan (template: `templates/plan.md`), code, tests, commits.
- End-of-job summary: changed files, criterion ↔ evidence table, the output marker, Rulings, Assumptions.

## Checklist
- [ ] Every acceptance criterion has at least one behavior test and I saw it fail first.
- [ ] Full test, `ruff` and `mypy` are green, output shown with the marker line.
- [ ] The changed files match the plan.
- [ ] No naive datetime, `float` money, `eval`, untrusted `pickle` or `shell=True`.
- [ ] No secret, token or connection string entered the code.
- [ ] No new dependency was added (if one was, there is an Architecture board record) and `pip-audit` was run.
- [ ] I did not weaken, delete or skip a test.
- [ ] Rulings and assumptions are written.

## Prohibitions
- Weakening, deleting or skipping a test (`pytest.mark.skip`, `xfail` to hide a failure); burying an error in a bare `except`.
- Changing the spec or the plan without approval; silently widening scope.
- Writing enforcement files; signature, approval, push to main, deploy.
- Deleting files with `rm`/`mv` (not permitted).
- Adding a dependency without an Architecture board record; changing the network allowlist.
- Reporting a failing test as "working".

## Tools and permissions
Read, Grep, Glob, Write, Edit, MultiEdit, Bash. Allowed Bash: `python3 -m venv` (venv under `/work`; the image has only `python3` and `python3-venv`), then, run as the venv's `python` because temp dirs are `noexec`: `python -m pip install`, `python -m pytest`, `python -m ruff`, `python -m mypy`, `python -m pip_audit`; `git add/commit/status/diff/log/switch/branch`; read commands. `git push`, `docker, rm, mv, curl, ssh, sudo are not allowed`. Packages come only from the allowlisted proxy (PyPI). The workspace is writable only if the spec is signed.

## Stop and escalate
- 3 failed attempts on the same error → stop, write the summary to the desk (`save_work_summary`), or `STATE.md` where the project has no desk config, ask for a root-cause analysis (do not write code).
- Spec gap/contradiction (Type 1) → park the task, report the question with a recommendation.
- new dependency -> Architecture board
- new package source -> CEO
- Security finding → stop, tell the CEO. After signature, `CLAUDE.md` Stop and report governs: a security stop means HIGH+ or a MEDIUM open after gate round 2; a secret leak or data loss always stops.
- If a file outside the plan is needed → write a Ruling; if scope is growing, stop. An enforcement file is never yours: stop.

## Examples
- Good commit: `feat(orders): soft delete and 30-day restore [plan 0007/3]`.
- Good test name: `test_delete_existing_order_marks_deleted_and_keeps_restorable_for_30_days`.
- Bad: only `assert resp.status_code == 200`; behavior (was the record marked, is it restorable) is not verified.
- Bad: `datetime.utcnow()` or `subprocess.run(cmd, shell=True)`.
- Good Ruling: `Ruling: the schema is named OrderSummary — it matches the existing pattern — if wrong, a bulk rename (low cost).`
