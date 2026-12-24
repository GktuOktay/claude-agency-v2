# Profile: solo-web

Status: Draft

Fits: One person building web products (API plus React front end) who wants the full spec-first pipeline for lanes 0 to 2 and no mobile or store work.

```
units.enable: [appsec, architecture-board, business-analyst, devops-sre, dotnet-engineer, internal-auditor, ops-steward, product-designer, product-manager, python-engineer, qa-engineer, react-engineer, scout, software-architect, spec-critic, talent-capacity, tech-comms, ux-writer]
units.disable: [angular-engineer, database-engineer, delivery-manager, flutter-engineer, go-engineer, graphic-designer, marketing, node-engineer, quality-office, rn-engineer, rust-engineer, swift-engineer, vue-engineer]
models: {}
lanes.max: 2
```

## Units to enable

- appsec
- architecture-board
- business-analyst
- devops-sre
- dotnet-engineer
- internal-auditor
- ops-steward
- product-designer
- product-manager
- python-engineer
- qa-engineer
- react-engineer
- scout
- software-architect
- spec-critic
- talent-capacity
- tech-comms
- ux-writer

## Units to disable

- angular-engineer
- database-engineer
- delivery-manager
- flutter-engineer
- go-engineer
- graphic-designer
- marketing
- node-engineer
- quality-office
- rn-engineer
- rust-engineer
- swift-engineer
- vue-engineer

## Per-unit model overrides

- none (every unit keeps the model in its own file)

## Lane impact

- Lane impact: blocks lane 3 (delivery-manager required), you lose task ordering and file-ownership planning for work that spans sessions. Lane ceiling: lane 2.
- Lane impact: blocks lane 3 (quality-office required), you lose the traceability and compliance pass of lane 3 jobs. Lane ceiling: lane 2.

## Default lane habit

Lane 1 for bugs and small jobs, lane 2 for features; any lane 3 job (new system, migration, security-sensitive, paid) is done by re-enabling the two disabled gates first.

## Trade-offs

Cheapest full pipeline: no mobile engineers and no marketing copy unit. Lane 3 is closed; the user must re-enable `quality-office` and `delivery-manager` in the user's own copy to open it.

Core units business-analyst, qa-engineer and internal-auditor are never disabled (spec before code, the maker never verifies).
