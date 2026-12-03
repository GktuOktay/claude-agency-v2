'use strict';
// harness/agency-floor.js: the config floor (spec 0016, AC-26, Ruling R-1).
// Constants only. A project or profile config can add to these, never remove from them.
// harness/agency/core.yml must contain every item named here; `agency-config.js validate`
// fails when it does not. Changing this file is an enforcement-file change (signed spec Unlocks).

const deepFreeze = (o) => {
  Object.values(o).forEach((v) => { if (v && typeof v === 'object') deepFreeze(v); });
  return Object.freeze(o);
};

module.exports = deepFreeze({
  // Units no layer may disable.
  CORE_UNITS: ['business-analyst', 'qa-engineer', 'internal-auditor', 'ops-steward'],

  // Lane gate table (routing.md Lanes). Disabling a lane-2 gate caps lanes.max at 1,
  // disabling a lane-3-only gate caps it at 2.
  GATES: {
    lane1: ['qa-engineer'],
    lane2: ['spec-critic', 'qa-engineer', 'internal-auditor', 'appsec'],
    lane3: ['software-architect', 'spec-critic', 'appsec', 'architecture-board',
      'delivery-manager', 'qa-engineer', 'internal-auditor', 'quality-office'],
  },

  // Base envelope: actions that always need the CEO (constitution rule 4).
  BASE_ENVELOPE: ['prod_deploy', 'push_main', 'merge_main', 'store_submit',
    'public_release', 'external_message', 'spend_money', 'permanent_delete'],
  OPTIONAL_ENVELOPE: ['dependency_add', 'schema_migration', 'secret_rotation',
    'data_export', 'desk_push'],

  // Verifying units may not run below this model.
  VERIFYING_UNITS: ['spec-critic', 'appsec', 'architecture-board', 'qa-engineer',
    'internal-auditor', 'quality-office'],
  VERIFIER_MODEL_FLOOR: 'sonnet',
  MODEL_RANK: { haiku: 0, sonnet: 1, opus: 2 },

  // lanes.max ceilings when a gate of that lane is disabled.
  MAX_IF_GATE_DISABLED: { lane2: 1, lane3: 2 },
});
