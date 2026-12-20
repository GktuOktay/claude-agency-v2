'use strict';
// harness/test/fake-tabtab.js: in-process fake of the TabTab MCP endpoint (spec 0016 T-5, AC-7, AC-14..17).
// JSON-RPC 2.0 over HTTP POST /mcp, method tools/call. Records every request; the bearer is mapped to a role name
// by the test (tokens: { <value>: <role> }) and only the role name is recorded, never the token value.
//   const f = await start({ tokens: { [value]: 'some-role' }, projects: ['DEM'] });
//   f.queue('create_issue', [{ status: 429, retryAfter: 2 }, { status: 409 }, { result: {...} }]);  // scripted, in order
//   f.requests -> [{ tool, args, idem, role, at }]; f.url; await f.stop();
// Option `strict` (spec 0035 CB-9): a tools/call for a tool listed in fixtures/desk/tabtab-schemas.json is checked against it
// (unknown key, missing key, wrong type, enum, length); a break gets a JSON-RPC `error` answer and raw gets { refused: true }.
// Strict also answers get_project with a structuredContent project and create_* with a structuredContent key. Without
// `strict` the fake reads args.project and args.positional as before.
// A tool with no scripted answer gets a default one: writes {key, state}, list_projects the project list.
// The fake never sees a real secret; it is test data only.

const http = require('http');
const fs = require('fs');
const path = require('path');

// Shape of the real list_projects answer and the rejection of its input (spec 0025; made-up fixture values).
// invalidInput: assumed, not observed live.
const LP = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'desk', 'list-projects.response.json'), 'utf8'));

const SCHEMAS = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'desk', 'tabtab-schemas.json'), 'utf8')).tools;
const ULID_STRICT = '01H' + 'Z'.repeat(22) + '0';

// null when args fit the schema, else a short reason.
function checkArgs(schema, args) {
  if (!args || typeof args !== 'object' || Array.isArray(args)) return 'arguments are not an object';
  for (const k of Object.keys(args)) if (!Object.prototype.hasOwnProperty.call(schema.props, k)) return 'unknown key ' + k;
  for (const k of schema.required) if (args[k] === undefined) return 'missing key ' + k;
  for (const k of Object.keys(args)) {
    const d = schema.props[k]; const v = args[k];
    if (d.type === 'string') {
      if (typeof v !== 'string') return 'type ' + k;
      const n = Array.from(v).length;
      if ((d.min !== undefined && n < d.min) || (d.max !== undefined && n > d.max)) return 'length ' + k;
      if (d.enum && !d.enum.includes(v)) return 'enum ' + k;
      if (d.pattern && !new RegExp(d.pattern).test(v)) return 'pattern ' + k;
    } else if (d.type === 'integer') {
      if (typeof v !== 'number' || !Number.isInteger(v)) return 'type ' + k;
      if ((d.min !== undefined && v < d.min) || (d.max !== undefined && v > d.max)) return 'range ' + k;
    } else if (d.type === 'array') {
      if (!Array.isArray(v)) return 'type ' + k;
      if (d.maxItems !== undefined && v.length > d.maxItems) return 'length ' + k;
    } else if (d.type === 'object') {
      if (!v || typeof v !== 'object' || Array.isArray(v)) return 'type ' + k;
    } else if (d.type === 'boolean') {
      if (typeof v !== 'boolean') return 'type ' + k;
    }
  }
  return null;
}

function start(opts) {
  opts = opts || {};
  const tokens = opts.tokens || {};
  const projects = opts.projects || [];
  const scripts = {};
  const requests = [];
  const titles = opts.titles || [];
  const raw = []; // every HTTP exchange, including rejected ones: { status, tool }
  let n = 0;
  const server = http.createServer((req, res) => {
    let body = '';
    req.on('data', (d) => { body += d; });
    req.on('end', () => {
      const send = (status, obj, headers) => {
        res.writeHead(status, Object.assign({ 'content-type': 'application/json' }, headers || {}));
        res.end(JSON.stringify(obj));
      };
      const m = /^Bearer (.+)$/.exec(req.headers.authorization || '');
      const role = m ? tokens[m[1]] : null;
      let rpc;
      try { rpc = JSON.parse(body); } catch (e) { raw.push({ status: 400, tool: null }); return send(400, { error: 'bad json' }); }
      // tools/list (T-6, desk-parity --live): the test gives opts.tools [{name, readOnly}] and optionally opts.schemaSha
      if (req.method === 'POST' && req.url === '/mcp' && rpc && rpc.jsonrpc === '2.0' && rpc.method === 'tools/list') {
        if (!role) { raw.push({ status: 401, tool: null }); return send(401, { error: 'unauthorized' }); }
        raw.push({ status: 200, tool: null });
        const result = { tools: opts.tools || [] };
        if (opts.schemaSha !== undefined) result.schemaSha = opts.schemaSha;
        return send(200, { jsonrpc: '2.0', id: rpc.id, result });
      }
      if (req.method !== 'POST' || req.url !== '/mcp' || !rpc || rpc.jsonrpc !== '2.0' || rpc.method !== 'tools/call' || !rpc.params) { raw.push({ status: 400, tool: null }); return send(400, { error: 'bad request' }); }
      const tool = rpc.params.name;
      const args = rpc.params.arguments || {};
      if (!role) { raw.push({ status: 401, tool }); return send(401, { error: 'unauthorized' }); }
      const rawArgs = Object.prototype.hasOwnProperty.call(rpc.params, 'arguments') ? rpc.params.arguments : undefined;
      requests.push({ tool, args, rawArgs, idem: args.idempotencyKey || null, role, at: Date.now(), n: ++n });
      if (tool === 'list_projects' && rawArgs !== undefined && !(rawArgs !== null && typeof rawArgs === 'object' && !Array.isArray(rawArgs) && Object.keys(rawArgs).length === 0)) {
        raw.push({ status: LP.invalidInput.httpStatus, tool });
        return send(LP.invalidInput.httpStatus, Object.assign({}, LP.invalidInput.body, { id: rpc.id }));
      }
      if (opts.strict && Object.prototype.hasOwnProperty.call(SCHEMAS, tool)) {
        const why = checkArgs(SCHEMAS[tool], rawArgs);
        if (why) { raw.push({ status: 200, tool, refused: true, why }); return send(200, { jsonrpc: '2.0', id: rpc.id, error: { code: -32602, message: 'invalid arguments: ' + why } }); }
      }
      const q = scripts[tool];
      const first = q && q.length ? q.shift() : null;
      // { delayMs } holds the answer back (a stalled backend, appsec S-06); the rest of the step then applies
      if (first && first.delayMs) return setTimeout(() => { try { finish(first); } catch (e) { /* client gone */ } }, first.delayMs);
      return finish(first);
      function finish(step) {
      const ok = (payload, sc) => ({ jsonrpc: '2.0', id: rpc.id, result: Object.assign({ content: [{ type: 'text', text: typeof payload === 'string' ? payload : JSON.stringify(payload) }] }, sc ? { structuredContent: sc } : {}) });
      // { rpcError } answers a valid call with a JSON-RPC error, as a server that refuses the line would (spec 0035 CB-8)
      if (step && step.rpcError) { raw.push({ status: 200, tool, refused: true, why: 'scripted' }); return send(200, { jsonrpc: '2.0', id: rpc.id, error: step.rpcError }); }
      if (step && step.status === 429) { raw.push({ status: 429, tool }); return send(429, { error: 'rate limited' }, { 'Retry-After': String(step.retryAfter === undefined ? 1 : step.retryAfter) }); }
      if (step && step.status === 409) { raw.push({ status: 409, tool }); return send(409, { error: 'version conflict', version: step.version || 2 }); }
      if (step && step.status) { raw.push({ status: step.status, tool }); return send(step.status, { error: 'scripted' }); }
      raw.push({ status: 200, tool });
      if (tool === 'list_projects' && step && step.rawResult !== undefined) return send(200, { jsonrpc: '2.0', id: rpc.id, result: step.rawResult });
      if (step && step.result !== undefined) return send(200, ok(step.result));
      if (tool === 'list_projects') return send(200, ok({ items: projects.map((c, i) => { const it = JSON.parse(JSON.stringify(LP.ok.items[0])); it.code = c; it.id = 'p-' + (i + 1); if (titles[i] !== undefined) it.untrusted.title = titles[i]; return it; }) }));
      if (opts.strict && tool === 'get_project') return send(200, ok({ text: 'project' }, { project: { id: ULID_STRICT, code: String(args.idOrCode || 'DEM') } }));
      if (/^get_|^list_|^read_|^search_/.test(tool)) return send(200, ok({ text: tool + ' ok', version: 1 }));
      if (opts.strict) {
        const skey = tool === 'comment' ? args.id : tool === 'save_work_summary' ? args.item : 'DEM-' + n;
        return send(200, ok({ key: skey, state: 'open' }, /^create_/.test(tool) ? { key: skey, status: 'todo' } : undefined));
      }
      const key = !/^create_/.test(tool) && args.positional && args.positional[0] ? args.positional[0] : (args.project || 'DEM') + '-' + n;
      if (tool === 'request_approval' || tool === 'request_git_action') {
        const auto = Boolean(opts.policyAuto) && args.requires_ceo !== true && args.auto !== false;
        return send(200, ok({ key: 'AP-' + n, state: auto ? 'approved' : 'pending' }));
      }
      return send(200, ok({ key, state: 'open' }));
      }
    });
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      resolve({
        port, url: 'http://127.0.0.1:' + port, requests, raw,
        queue(tool, steps) { scripts[tool] = steps.slice(); },
        stop() { return new Promise((r) => server.close(() => r())); },
      });
    });
  });
}

module.exports = { start, SCHEMAS };
