'use strict';
// Test driver (spec 0019 CB-17): runs a command with module-call seams, so no PENPOT_* environment variable is needed.
// Usage: node driver.js <setup|config> '<json options>' <command args...>
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const which = process.argv[2];
const mo = JSON.parse(process.argv[3] || '{}');
const args = process.argv.slice(4);
const done = (c) => { if (typeof c === 'number') process.exitCode = c; }; // the commands set exitCode themselves via say()
if (which === 'setup') {
  require(path.join(ROOT, 'harness', 'bin', 'penpot-setup.js')).main(args, mo).catch(() => { console.log('ERR policy'); return 4; }).then(done);
} else if (which === 'config') {
  Promise.resolve(require(path.join(ROOT, 'harness', 'bin', 'agency-config.js')).main(args, mo)).then(done);
} else {
  process.exit(2);
}
