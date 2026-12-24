# Profile: mobile-studio

Status: Draft

Fits: A small studio shipping iOS and Android apps (React Native, Flutter or Swift) where store release, secure storage, push and permissions make most first jobs lane 3.

```
units.enable: [appsec, architecture-board, business-analyst, delivery-manager, devops-sre, flutter-engineer, graphic-designer, internal-auditor, marketing, ops-steward, product-designer, product-manager, qa-engineer, quality-office, react-engineer, rn-engineer, scout, software-architect, spec-critic, swift-engineer, talent-capacity, ux-writer]
units.disable: [angular-engineer, database-engineer, dotnet-engineer, go-engineer, node-engineer, python-engineer, rust-engineer, tech-comms, vue-engineer]
models: {}
lanes.max: 3
```

## Units to enable

- appsec
- architecture-board
- business-analyst
- delivery-manager
- devops-sre
- flutter-engineer
- graphic-designer
- internal-auditor
- marketing
- ops-steward
- product-designer
- product-manager
- qa-engineer
- quality-office
- react-engineer
- rn-engineer
- scout
- software-architect
- spec-critic
- swift-engineer
- talent-capacity
- ux-writer

## Units to disable

- angular-engineer
- database-engineer
- dotnet-engineer
- go-engineer
- node-engineer
- python-engineer
- rust-engineer
- tech-comms
- vue-engineer

## Per-unit model overrides

- none (every unit keeps the model in its own file)

## Lane impact

- none: no lane gate is disabled; lane ceiling is lane 3.

## Default lane habit

Lane 3 for a store release, the first app of a stack, secure storage, push, permissions or an LLM call; lane 2 for visible features; lane 1 for small fixes.

## Trade-offs

Every gate stays on, so the pipeline is heavier. No .NET or other-stack engineer: a backend must live elsewhere or the user re-enables `dotnet-engineer`. A Flutter or Swift job needs its toolchain on the host; without it the job stops and reports.

Core units business-analyst, qa-engineer and internal-auditor are never disabled (spec before code, the maker never verifies).
