# Reference: Linux server and local services (on demand)

Read this when the spec shows a server setup or a local service. If this file and `CLAUDE.md`, `.claude/rules/` or a signed spec disagree, the latter wins.

## Rules
- SRV-1: `devops-sre` sets up a local service an engineer needs in the compose file: tag and digest, named volume, health check, loopback or no port, variable names in `.env.example`. A product not in `STACK.md` goes to the board. Parallel worktrees and offline doubles: `.claude/skills/devops-sre/refs/local-infra.md`.
- SRV-2: For a server agents write a runbook in `docs/ops/` with check and way back per step; the CEO runs it.
- SRV-3: One firewall manager per server (`UFW`, `nftables` or the Plesk firewall): denies inbound by default, IPv4 and IPv6, SSH allowed before it is enabled. Docker routes published ports before the UFW rules apply [S17], so bind to loopback.
- SRV-4: SSH by key: `PasswordAuthentication no`, `KbdInteractiveAuthentication no`, `PermitRootLogin no` [S18]; `sshd -t` first; `sshd -T`, with the same `-f` and `-o` options as the running service, shows these three values. The configuration and its includes are searched for `Match` without regard to case; each block is tested with `sshd -T -C user=<user>,host=<host>,addr=<address>`, the same `-f` and `-o` options and values that satisfy that block (`laddr`, `lport`, `rdomain` or `invalid-user` where it uses them), and each output still shows the three values `no`. A password-only login is refused; the open session stays until a second one works.
- SRV-5: `systemd` units run as their own user with `NoNewPrivileges` and limits. Logs rotate, security updates have a window, disk alarm at 85% (starting value). Diagnosis is read-only first, then one change at a time.

## Check
- check SRV-1: the compose service has tag and digest, a health check and no public port.
- check SRV-2: each runbook step has a check and a way back.
- check SRV-3: one firewall manager is named, SSH is allowed before it is enabled, and published ports bind to loopback.
- check SRV-4: every clause of SRV-4 is met, else `verdict: fail`; evidence: the runbook steps and, once run, the `Match` search result, the outputs of `sshd -t`, `sshd -T` and one `sshd -T -C` per block with the values used, the refused password-only login and the second session that worked; before the run the item is `not verified`.
- check SRV-5: each unit names its user, `NoNewPrivileges` and limits; log rotation, update window and disk alarm are written.

## Not here
- Production hardening of the application, with secrets at run time (HRD-5) and what is reachable from outside (HRD-9): `.claude/skills/application-security/refs/prod-hardening.md`.
- Release approval: `.claude/skills/devops-sre/refs/release-steps.md`.

## Sources
- [S17] https://docs.docker.com/engine/network/packet-filtering-firewalls/
- [S18] https://man.openbsd.org/sshd_config
