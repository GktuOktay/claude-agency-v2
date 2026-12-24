# Profile: audit-heavy

Status: Draft

Fits: A team or solo owner in a regulated or security-sensitive domain who wants every gate on and the final checks on the strongest model.

```
units.enable: [appsec, architecture-board, business-analyst, database-engineer, delivery-manager, devops-sre, dotnet-engineer, internal-auditor, node-engineer, ops-steward, product-designer, product-manager, python-engineer, qa-engineer, quality-office, react-engineer, software-architect, spec-critic, talent-capacity, tech-comms, ux-writer]
units.disable: [angular-engineer, flutter-engineer, go-engineer, graphic-designer, marketing, rn-engineer, rust-engineer, scout, swift-engineer, vue-engineer]
models: {appsec: opus, internal-auditor: opus, qa-engineer: opus, quality-office: opus}
lanes.max: 3
```

## Units to enable

- appsec
- architecture-board
- business-analyst
- database-engineer
- delivery-manager
- devops-sre
- dotnet-engineer
- internal-auditor
- node-engineer
- ops-steward
- product-designer
- product-manager
- python-engineer
- qa-engineer
- quality-office
- react-engineer
- software-architect
- spec-critic
- talent-capacity
- tech-comms
- ux-writer

## Units to disable

- angular-engineer
- flutter-engineer
- go-engineer
- graphic-designer
- marketing
- rn-engineer
- rust-engineer
- scout
- swift-engineer
- vue-engineer

## Per-unit model overrides

- appsec: opus (a proposal; frontmatter is not changed by a profile)
- internal-auditor: opus (a proposal; frontmatter is not changed by a profile)
- qa-engineer: opus (a proposal; frontmatter is not changed by a profile)
- quality-office: opus (a proposal; frontmatter is not changed by a profile)

## Lane impact

- none: no lane gate is disabled; lane ceiling is lane 3.

## Default lane habit

Lane 2 as the floor for any visible change; lane 3 for anything that touches auth, data, money or a new dependency; the delivery chain runs once at the end.

## Trade-offs

Highest cost: final checks run one tier up from the routing default. No mobile engineers, no marketing, no ready-made-solution scouting; re-enable `scout` when buy-or-build matters.

Core units business-analyst, qa-engineer and internal-auditor are never disabled (spec before code, the maker never verifies).
