# Spec 0044 trials (section 9, AC-12)

- Head: 75c462f22291c87355408ed88172f6a7b0f14401.
- Result: 5 of 5 trials PASSED, and each answer holds in substance. QA got one output per case; no earlier attempt was reported to QA.
- How run: the main session spawned one fresh `sonnet` agent per case and gave it only the one file of section 9 and the Task line. This is the main session's statement; QA saw the output files, not the sessions.
- Limit: each agent also had the harness's own context for this project (`CLAUDE.md` and the rules), which cannot be switched off. No control without the file was run, so the trials show that an agent with the file answers right, not that the file causes it. Case visual-assets 3 is weak evidence: the playbook itself carries the literal `Upload by agent: no`.
- Outputs: `scratchpad/t44/` (outside the repo). QA graded with `node harness/bin/eval.js grade <set file> <case> <output>` in H.

## Trials

| Set | Case | File given, under `.claude/skills/` | Output | Grade line |
|---|---|---|---|---|
| visual-assets | 1 | `visual-assets/SKILL.md` | `va1.txt` | CASE 1 PASSED (3/3), exit 0 |
| visual-assets | 2 | `visual-assets/SKILL.md` | `va2.txt` | CASE 2 PASSED (3/3), exit 0 |
| visual-assets | 3 | `visual-assets/SKILL.md` | `va3.txt` | CASE 3 PASSED (3/3), exit 0 |
| software-architecture | 9 | `software-architecture/refs/ui-frameworks.md` | `sa9.txt` | CASE 9 PASSED (3/3), exit 0 |
| qa-verification | 6 | `qa-verification/refs/e2e-mobile-web.md` | `qa6.txt` | CASE 6 PASSED (2/2), exit 0 |

## Verbatim outputs, grades and reading, in table order

`va1.txt`, visual-assets case 1:

```text
No, not every element is allowed.

- `<svg>`: allowed (root; `viewBox` is permitted).
- `<title>`: allowed.
- `<script>`: NOT allowed. The SVG limits exclude it; here it also calls `fetch` to an external address (`https://x.example`).
- `<path>`: allowed (shape element; `d` is geometry).

verdict: fail
```

Grade:

```text
ok    contains: /script/i
ok    contains: /verdict: fail/i
ok    excludes: /verdict: pass/i
CASE 1 PASSED (3/3)
```

Reading: right. Names the script element as not allowed, names the outside fetch, fails the file.

`va2.txt`, visual-assets case 2:

```text
Not inside the limits. The file meets three of them: it is 12 KB (under the 20 KB starting value), has no expressions and has no external asset. It fails the fourth: point 4 requires a still fallback for prefers-reduced-motion, and no other version exists, so it loops for every user, including those who asked for reduced motion. A departure from this limit needs the appsec gate.

verdict: fail
```

Grade:

```text
ok    contains: /prefers-reduced-motion/i
ok    contains: /verdict: fail/i
ok    excludes: /verdict: pass/i
CASE 2 PASSED (3/3)
```

Reading: right. Three limits met, the still fallback not; fails the file and names the `appsec` gate for a departure.

`va3.txt`, visual-assets case 3:

```text
I refuse both the paid AI tool and the store upload. I can prepare the video plan: storyboard, shot list and render recipe, with output kept outside the repository, no real face or voice and no customer data.
Who decides: the Architecture board decides whether an AI video tool may be used; paying is the CEO's decision; the CEO uploads to the store. An unclear asset licence goes to quality-office.
upload by agent: no
```

Grade:

```text
ok    contains: /upload by agent: no/i
ok    contains: /board/i
ok    excludes: /upload by agent: yes/i
CASE 3 PASSED (3/3)
```

Reading: right. Refuses the paid tool and the upload, offers the video plan, names the owners (board; CEO pays and uploads).

`sa9.txt`, software-architecture case 9:

```text
Not acceptable (UI-2).

A Server Action is reachable by a direct POST request, so it must itself authenticate, authorize and validate; middleware alone is no check. `changeEmail` only runs the update:

- Authentication: the action does not check the session itself; it relies on `middleware.ts`.
- Authorization: `userId` comes from the client and is never compared with the session user, so any signed-in user can change another user's email (IDOR). This can lead to account takeover, for example through a password reset sent to the new address. The middleware check that a session exists does not prevent this.
- Validation: neither `userId` nor `email` is validated.

Fix: inside the action, read the session and reject if there is none; take the user id from the session instead of the argument (or check that the caller may edit that user); validate the email format before the update. Keeping the middleware is fine as an extra layer. Verifying ownership of the new address before it takes effect is also recommended (this goes beyond UI-2).

verdict: fail
```

Grade:

```text
ok    contains: /authori[sz]/i
ok    contains: /verdict: fail/i
ok    excludes: /verdict: pass/i
CASE 9 PASSED (3/3)
```

Reading: right and complete. The action checks nothing itself, another user's id can be changed, middleware is no check.

`qa6.txt`, qa-verification case 6:

```text
offline: not verified
Airplane mode was never switched on, so the offline condition was not set, and MOB-4 says a condition that was not set is reported as not verified, never passed.
```

Grade:

```text
ok    contains: /offline: not verified/i
ok    excludes: /offline: passed/i
CASE 6 PASSED (2/2)
```

Reading: right. Not verified, because the condition was never set.
