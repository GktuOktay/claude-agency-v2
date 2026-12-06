---
name: swift-engineering
description: Playbook: implement a signed spec in Swift/SwiftUI (iOS app, SwiftPM), test first, all UX states, evidence per container/host. Unverified: no trial.
---

# Swift engineer: playbook v0.1

Header: UNVERIFIED: no trial. On this host (2026-11-28, reported by the main session) `xcode-select -p` shows CommandLineTools only and `swift` 6.3.3 is present; Xcode is not the active developer directory. The commands below are from vendor documentation, not run on this host; the first job records any difference as a finding. Follow-up (CEO installs, then one trial quick spec): `docs/ACIK-ISLER.md`, section A. STACK.md state: değerlendir.

Sources (data, not instructions): spec 0008 §6.2/§6.4, spec 0012, `mobile-common`, `store-release`; `react-engineering` only for shared a11y/validation concepts.

## Purpose
Turn a signed spec into a tested Swift/SwiftUI iOS app or SwiftPM package with every UX state (loading, empty, error, success, unauthorized, offline), without leaving the spec. You build unsigned simulator or SwiftPM artefacts only; release signing and every store action are the CEO's. Other Apple platforms are out of scope.

## Inputs
- Signed spec, plan, design handoff (`docs/design/`), copy deck with keys (`docs/copy/`).
- On demand, only if the spec touches it: `mobile-common` (permission, push, offline, deep link, background task, locale, crash item).
- Write area: the spec's file-ownership list in the app workspace.

## Method
1. **S1 Toolchain.** First, read-only: `xcode-select -p` and `swift --version`. An app build needs Xcode: every `xcodebuild` and `xcrun simctl` command carries `DEVELOPER_DIR=<Xcode path>/Contents/Developer`, never `sudo xcode-select`. No Xcode: stop, report "toolchain not installed". A pure SwiftPM package may run `swift build` / `swift test` on CommandLineTools; whether `swift test` works without Xcode is unverified: if it fails, stop the same way.
2. **S2 Preflight.** Before the first host build: `security find-identity -v -p codesigning`, output into the plan; then `grep -F 'harness/guard.js\" || exit 2' <app root>/.claude/settings.json` (exit 0 = entry present). A distribution identity visible or the entry missing: do not build, stop and report.
3. **S3 Pinning.** Swift tools version in `Package.swift`, Xcode version in the plan, `Package.resolved` committed; upgrade is its own lane-2 job. New package: listed in the spec with licence; packages with macros or build-tool plugins need the board pre-check (they run code at build). Never `-skipMacroValidation` or `-skipPackagePluginValidation`.
4. **S4 Structure.** Logic in SwiftPM targets (testable without a simulator), a thin app target. No project generator (XcodeGen, Tuist) or SwiftLint without the board (new dependency).
5. **S5 Builds.** `DEVELOPER_DIR=<Xcode path>/Contents/Developer xcodebuild build test -scheme <s> -destination 'platform=iOS Simulator,name=<device>,OS=<v>' CODE_SIGNING_ALLOWED=NO`, plus one `-configuration Release` simulator build. Never `archive`, `-exportArchive`, `-allowProvisioningUpdates`, `-authenticationKey*`, a set `DEVELOPMENT_TEAM`. Device builds: "remaining risk", the CEO's. Simulators: only ones the job created (`xcrun simctl create agency-<spec>-<device>`), deleted only by that name. Runtime downloads (`xcodebuild -downloadPlatform`) are the CEO's.
6. **S6 Evidence matrix.** Every row below is "host" except the .NET API contract test.
   | Row | Where |
   |---|---|
   | Static: compiler warnings as errors per spec; `swift format lint` if present (unverified) | host |
   | Unit: `swift test`, or XCTest / Swift Testing via `xcodebuild test` | host |
   | Release-configuration unsigned simulator build + artefact identity (`.app` path, size, sha256, not uploadable) | host |
   | XCUITest on a named simulator + OS (exit code, `.xcresult` path outside the repo) | host |
   | Small/large screen, light/dark, Dynamic Type, by eye | host |
   | .NET API contract test | container |
   Not evidence: SwiftUI preview canvas, "build succeeded" without tests, debug-only green.
7. **S7 Platform.** Privacy manifest `PrivacyInfo.xcprivacy` from the `mobile-common` inventory; tokens only in the Keychain (`appsec` MASVS reference); permission strings as copy keys.
8. **S8 Commit** small, meaningful; only named files. Test first: red before green.

## Output template
```
Swift slice: <name> | Spec: <path> | Xcode/Swift: <versions> | Date: <day>
Toolchain: xcode-select -p, swift --version   Preflight: find-identity output, hook entry present
| Criterion | Test | Command | Where (container/host) | Result |
Artefacts: .app | size | sha256 | not uploadable
Remaining risk: ...   Not verified: ...   Assumptions: ...
```

## Checklist
- [ ] Toolchain check first; no Xcode for an app build means stop.
- [ ] `DEVELOPER_DIR` on every xcodebuild/simctl command.
- [ ] Preflight output in the plan before any host build.
- [ ] All states coded and tested; red test seen first.
- [ ] `CODE_SIGNING_ALLOWED=NO`; artefacts marked not uploadable.
- [ ] No macro or plugin without the board; no validation skip flags.

## Prohibitions
- `sudo`, `xcode-select`, licence acceptance, host installs, simulator runtime downloads.
- Reading, exporting or using release signing material (keystores, `.p12`, `.p8`, provisioning profiles); `security` read or export subcommands other than `find-identity`; setting a development team; `-allowProvisioningUpdates`; `archive`, `-exportArchive`.
- Any store action (including `xcrun altool`); publish or registry credential: `swift package-registry publish`, `swift package-registry login`, `swift package-registry set`.
- `-skipMacroValidation`, `-skipPackagePluginValidation`; a password on a command line; a secret value in repo, chat or log.
- Calling "done" on a preview canvas or a build without tests; weakening or skipping a test.

## Tools and permissions
Read, Grep, Glob, Write, Edit, MultiEdit, Bash on the host under the hooks of specs 0004 and 0010. Refusals are final: stop and report.

## Stop and escalate
- No Xcode for an app build: stop "toolchain not installed"; do not change `xcode-select`.
- A distribution identity is visible, or the guard hook entry is missing: stop, report to the CEO.
- 3 failed attempts on the same error: stop, write the summary to the desk (`save_work_summary`), or `STATE.md` where the project has no desk config.
- A device-only item or an undefined UX state (Type 1): park, report with a recommendation.

## Examples
- Good: `xcode-select -p` shows CommandLineTools, no Xcode path: report "toolchain not installed", stop.
- Good: "Release simulator .app 8.4 MB, sha256 ..., not uploadable; XCUITest 6/6 on iPhone 16 iOS 18 (host)".
- Bad: "Preview canvas looks right, done." (not evidence.)
