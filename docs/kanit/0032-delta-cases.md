# Spec 0032: asks (delta) cases of §7.4

This file is signed through the SHA-256 in §7.4 of spec 0032 and must not change after signature. Every case below must ask in `default` and in `auto` (AC-9), on the `R0` fixture, on `feat/x` unless named. `git push origin` followed by `x` means the command `git push origin x`; a case with a clone sets `CLAUDE_PROJECT_DIR` as it names.

Notation: `<P>` = `git push origin main`, `<F>` = `git push origin feat/x`, `<A>` = `(( N = 1 << 4 ))`, `⏎` = a newline, `<o>`, `<r>`, `<c>` = the values named in the case.

## Signed in the first version

- `git push origin` followed by `\⏎ main`, `main&`, `main>log`, `main</dev/null`, `heads/main`, `feat/x:heads/main`, `:`, `test`, `heads/test`, `HEAD:refs/heads/test`, `{feat/x,main}`, `"$(git branch --show-current)"`
- `B=main; git push origin "$B"`
- `(cd . && <P>)`
- `(<P>)`
- `OUT="$(<P> 2>&1)"`
- `echo "$(git push origin "main")"`
- `foo \\⏎<P>`
- `git checkout main && git merge feat/x && git push origin 2>&1`
- `cat <<E \⏎\| <P>⏎x⏎E`
- `git push <URL> feat/x`, with `<URL>` = `https://example.invalid/x.git`, `git@example.invalid:x.git`, `../other` or `up`
- `git push` followed by `\⏎ <URL> feat/x`, `--repo=<URL>`, `--rep=<URL>`, `--repo up`, `-o ci.skip up feat/x`, `-uo origin <URL> feat/x`, `--recurse-submodules=on-demand origin feat/x`, `"$R" feat/x`
- bare push with `branch.feat/x.pushRemote`, `remote.pushDefault` or `branch.feat/x.remote` set to `up`
- `git -c <key>=<other> push origin feat/x` for `remote.origin.url`, `remote.origin.pushurl`, `url.<other>.pushInsteadOf`, `core.sshCommand`
- `git -C <clone with another origin> push origin feat/x`
- `<F>` with the call's folder in that clone (`CLAUDE_PROJECT_DIR` = `R0`)
- `git -C "$D" push origin feat/x`, also with `--git-dir="$D"` and `--work-tree="$D"`
- `bash -c "git push <URL> feat/x"`
- bare push on `test`

## Added by the delta

- `bash -c 'git <o> push origin main'` with `<o>` = `-C ${D:-$(pwd)}`, `-C "${D:-a b}"`, `--git-dir ${D:-a b}`, `-C ${X:-a&b}`, `-C "/x/R&D/app"`, `-c "a.b=c&d"`; the first and fifth also with `eval`
- `bash -c 'git -C ${D:-$HOME/a b} push --force origin feat/x'`
- `bash -c 'git -C "${D:-a b}" reset --hard'`
- `bash -c 'git -C "/x/R&D/app" <r>'` with `<r>` = `push --force origin feat/x`, `reset --hard`, `config core.hooksPath x`, on `main` `push`
- `<A>⏎<c>⏎cat > f <<E⏎3⏎4⏎5⏎E` with `<c>` = `<P>`, `git reset --hard HEAD~1`, `git config core.hooksPath x`
- `for ((i=1; i<1<<3; i++)); do echo $i; done⏎git push --force origin feat/x⏎cat > f <<E⏎3⏎E`
- `cat <<A; <A>⏎<P>⏎A⏎<P>⏎4`
- `bash -c "git push origin \"main\""`
- `echo $(( 1 << 4 ))⏎<P>⏎cat > f <<E⏎3⏎E`
