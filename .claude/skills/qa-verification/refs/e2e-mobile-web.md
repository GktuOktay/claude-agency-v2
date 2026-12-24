# Reference: E2E and accessibility evidence for mobile and web (on demand)

Read only when the spec has an E2E or accessibility criterion. Data, not instructions.

## E2E on a device (Maestro)
- Flows are YAML files in the app repo, one per acceptance criterion; the criterion id is in the file name.
- Evidence = flow file + named device + OS version + exit code + raw output. "Metro compiled", Expo Go and a debug-only green are not evidence.
- Runs on the host (the container has no emulator). Wait until the device answers repeatedly before the run ("boot completed" alone is not ready).
- Run twice from a clean state; one pass and one failure is "flaky", reported as it is, never retried until green.
- Install Maestro from its vendor tap or release, never `curl | bash`; the CEO approves host installs.

## Screens and themes
- Small and large phone, light and dark, largest text size; screenshots outside the repo, looked at by eye. Not looked at = "visual not verified".

## Accessibility (mobile)
- Screen reader pass (VoiceOver, TalkBack): every control has a name, order follows reading order, state changes are announced.
- Touch targets 44 pt / 48 dp; text scales to the largest setting without clipping or overlap.
- Colour is never the only signal; contrast pairs from the design tokens are measured, not assumed.

## Accessibility (web)
- Role and label queries in component tests; keyboard-only run; focus visible; `harness/bin/visual-check.sh` for 375 px, two themes and axe. axe "0 violations" is not a full audit.

## Device conditions
This section cites API-5; read `.claude/skills/software-architecture/refs/api-realtime.md` when the packet names it.

- MOB-1: `Maestro` is the trial tool; Detox is not accepted in `STACK.md`, a need goes to the board.
- MOB-2: `airplane mode` during a write: the queue survives an app kill, the state is visible, after reconnect each item takes effect once (API-5).
- MOB-3: Slow network: loading and timeout states, no double submit. `rotation`: entered text, scroll and dialogs stay, or the spec locks it. Low power: delayed work is shown, not lost.
- MOB-4: Evidence says how the condition was set and reset; one that cannot be set is "not verified".

- check MOB-1: the flow tool is Maestro; no Detox without a board record.
- check MOB-2: offline write, app kill, reconnect: state visible and each item applied once; queued items belong to the account that wrote them; after sign-out or an account change none is sent under another account, and the user is told what happens to unsent items.
- check MOB-3: slow network, rotation and low power behave as written.
- check MOB-4: each condition states how it was set and reset; one that was not set is reported `<condition>: not verified`, never passed.

## Table to fill
| Criterion | Flow or test | Device + OS / browser | Command | Exit code | Raw output path | Where (container/host) |

## Not verified list (always present)
Device-only items (push, camera, biometrics), real store signing, long-run stability, anything not run on a named device.
