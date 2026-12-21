# 0043 notes: departures from the design and drafting checks

Non-normative. The signed spec wins. All statements come from reading files; no command of the spec was run. Findings and folds: `docs/kanit/0043-gates-r1.md`.

## 1. Where the spec departs from the design

| Design | Spec | Why |
|---|---|---|
| a script computes the next step | dropped, one routing line | gate round 1, A-01: it wakes the main session as often, copies the lanes and probably costs tokens |
| the CEO key signs deploys | own key with a passphrase | S-01: the CEO key has none (README G-10) |
| `verify-deploy --consume` | `signed-deploy`, terminal only | S-02, C-9: agents may run `verify-deploy` and must not write to `approvals/` |
| `.used` file named by the signature hash, record kept | mark named by the nonce, record deleted | S-03, S-04 |
| step 1 of the package holds the check with typed values | the tool prints the command; the commit is read from `Build checkout:` when there is one | S-05, A-02 |
| package `docs/ops/deploy-<version>.md` | `deploy-<version>-<target>.md`, rollback with the suffix `-rollback` | packages of one version would overwrite each other |
| ADR `<next number>` | `0011` | 0029 names 0009, 0042 names 0010; `CLAUDE.md` rule 4 needs exact packet files |

The diagram and the step table of the design describe the dropped script.

## 2. Checks

1. **Key file.** `harness/keys/` is in `LOCKED` of `harness/policy.js`: no agent may write it and no `Unlocks:` may name it. So `deploy.pub.pem` is a CEO setup step with its own PR, not a criterion.
2. **Guard.** `SIGNING` in `harness/guard.js` matches `approval\.js\s+(sign|keygen)`. `signed-deploy` and `sign-deploy` fall under it, `verify-deploy` does not. A quote before the subcommand or after `.js` breaks the match; one added line closes it. 0042 also edits `guard.js`; the specs are active one after another.
3. **Prerequisites.** Only 0036: it is active now and changes `routing.md` and `harness/README.md`. Write permission exists today: `UNLOCK_CALLERS` holds `polyglot-engineer`, so 0040 is not needed. 0037, 0038 and 0042 served only the dropped script.
4. **Routing budget.** 2,048 bytes minus 0038 (850), 0040 (500), 0042 (500) and 0041 with 0044 (190) leaves 8. The new bullet has 169 bytes with its line end, the removed line "Order reasons" 162: net 7.
5. **Rollback time.** A rollback package signed with the release covers 24 hours. Later the CEO signs again; he has to be at the terminal in any case.

## 3. Findings about other specs

- 0041, header line `Previous spec`, still says "then 0044, then 0043 (routing budget)". With a cap of 8 bytes the order no longer matters. Not changed here.
- 0041 REL-2 also binds the digest. Here the digest is part of the signed package text; the tool does not compare it with what runs.
