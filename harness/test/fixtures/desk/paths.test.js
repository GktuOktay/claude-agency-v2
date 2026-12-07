#!/usr/bin/env node
// harness/test/fixtures/desk/paths.test.js: spec 0017 AC-14, scanPaths (§7.2). Run by harness/test/desk.sh.
'use strict';
const os = require('os');
const path = require('path');
const REPO = path.resolve(__dirname, '..', '..', '..', '..');
const FL = require(path.join(REPO, 'harness/desk-floor.js'));

let pass = 0; let fail = 0;
function t(name, cond, extra) {
  if (cond) { pass++; console.log('ok    ' + name); } else { fail++; console.log('FAIL  ' + name + (extra !== undefined ? ' :: ' + String(extra).slice(0, 300) : '')); }
}
const OPT = { user: 'goktug', home: '/Users/goktug' };
const scan = (s, o) => (typeof FL.scanPaths === 'function' ? FL.scanPaths(s, o || OPT) : null);
t('scanPaths is exported', typeof FL.scanPaths === 'function');

const b64 = (s) => Buffer.from(s).toString('base64');
const positives = [
  '/Users/x/y', '/private/tmp/z', '/tmp', 'x=/a/b', 'file:///etc/x', '~/x', '~bob/x', '$HOME/x', '${HOME}', '%userprofile%', '%USERPROFILE%\\x',
  'C:\\x\\y', 'c:/x', '\\\\srv\\share', '\\/Users\\/x', '\uFF0FUsers\uFF0Fx\uFF0Fy', '%2FUsers%2Fx%2Fy', '%252FUsers',
  '%EF%BC%8FUsers%EF%BC%8Fx', 'see @/Users/x/y', '@/Users/x/y', 'ping @goktug', 'name=@/tmp/scratch/f.md', b64('/Users/x/y'), 'see ' + b64('/home/alice/secret') + ' here', 'GOKTUG', 'hello Goktug!',
];
for (const p of positives) {
  const r = scan(p);
  t('positive: ' + p, Array.isArray(r) && r.length > 0, JSON.stringify(r));
  t('never the match: ' + p, Array.isArray(r) && r.every((n) => typeof n === 'string' && !n.includes('Users/x') && !n.includes('goktug')), JSON.stringify(r));
}
const names = (s) => scan(s) || [];
t('name posix_path', names('/Users/x/y').includes('posix_path'));
t('name file_url', names('file:///etc/x').includes('file_url'));
t('name home_tilde', names('~/x').includes('home_tilde'));
t('name home_var', names('${HOME}').includes('home_var'));
t('name windows_path', names('C:\\x\\y').includes('windows_path'));
t('name unc_path', names('\\\\srv\\share').includes('unc_path'));
t('name username', names('GOKTUG').includes('username'));
t('name base64:posix_path', names(b64('/Users/x/y')).includes('base64:posix_path'), JSON.stringify(names(b64('/Users/x/y'))));

const negatives = [
  'docs/kanit/0017-x.md', 'a/b/c', 'https://h/p/q', 'https://h/Users/x/y', 'http://h:8080/Users/x', '/', '/api', 'and/or', '12/05/2026',
  '~5 min', 'users', 'name=@<file>', 'plain words only', 'abcdef0123456789abcdef0123456789abcdef01',
];
for (const n of negatives) { const r = scan(n); t('negative: ' + n, Array.isArray(r) && r.length === 0, JSON.stringify(r)); }
t('negative: 2-letter username', (scan('go went', { user: 'go', home: '/Users/go' }) || ['x']).length === 0);
t('negative: root cause with user root', (scan('root cause', { user: 'root', home: '/root' }) || ['x']).length === 0);
t('whole word only: goktugs is not goktug', (scan('goktugs', OPT) || ['x']).length === 0);
t('home basename counts as username', (scan('ALICE', { user: 'bob', home: '/Users/alice' }) || []).includes('username'));
t('defaults to the OS user', (() => {
  const u = os.userInfo().username; if (u.length < 3 || /^(root|admin|dev|runner|user|ubuntu|ec2-user|vagrant|guest|test|node|app)$/i.test(u)) return true;
  const r = FL.scanPaths ? FL.scanPaths(u.toUpperCase()) : null; return Array.isArray(r) && r.includes('username');
})());
t('non-string input does not throw', (() => { try { return Array.isArray(FL.scanPaths(undefined, OPT)) && Array.isArray(FL.scanPaths(null, OPT)); } catch (e) { return false; } })());

console.log(`paths: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
