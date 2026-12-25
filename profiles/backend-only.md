# Profile: backend-only

Status: Draft

Fits: A product with a backend and API only, whose screens (if any) are built by an outside team.

Switch it on with one line in `.agency/project.yml`: `profile: backend-only`.

```
units.enable: [appsec, architecture-board, business-analyst, database-engineer, delivery-manager, devops-sre, dotnet-engineer, go-engineer, internal-auditor, node-engineer, ops-steward, product-manager, python-engineer, qa-engineer, quality-office, rust-engineer, scout, software-architect, spec-critic, talent-capacity, tech-comms, ux-writer]
units.disable: [angular-engineer, flutter-engineer, graphic-designer, marketing, product-designer, react-engineer, rn-engineer, swift-engineer, vue-engineer]
models: {}
lanes.max: 3
```

Placing a unit added later: a backend stack unit is enabled; a unit whose job is screens, front-end code or visual assets is disabled; any other new unit is placed as `audit-heavy` places it. A removed unit is dropped. Only units whose file exists are listed.

## Units to enable

- appsec
- architecture-board
- business-analyst
- database-engineer
- delivery-manager
- devops-sre
- dotnet-engineer
- go-engineer
- internal-auditor
- node-engineer
- ops-steward
- product-manager
- python-engineer
- qa-engineer
- quality-office
- rust-engineer
- scout
- software-architect
- spec-critic
- talent-capacity
- tech-comms
- ux-writer

## Units to disable

- angular-engineer
- flutter-engineer
- graphic-designer
- marketing
- product-designer
- react-engineer
- rn-engineer
- swift-engineer
- vue-engineer

## Per-unit model overrides

- none (every unit keeps the model in its own file)

## Lane impact

- Lane impact: none.

## Default lane habit

Lane by risk, up to lane 3.

## Trade-offs

No screens, design or store copy. No hook refuses a disabled unit (it is only not dispatched).

Core units business-analyst, qa-engineer and internal-auditor are never disabled (spec before code, the maker never verifies).
