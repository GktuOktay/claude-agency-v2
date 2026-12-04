'use strict';
// harness/bin/penpot/url.js: Penpot URL rules (spec 0019 CB-16) and a no-redirect HTTP GET helper.
// parseUrl: platform URL parser; no user info, query or fragment; path only "/"; port 1..65535;
// loopback host (localhost, 127.0.0.1, [::1]) with http, any other host with https only.

const http = require('http');
const https = require('https');

const LOOPBACK = new Set(['localhost', '127.0.0.1', '[::1]']);

function parseUrl(s) {
  if (typeof s !== 'string' || s.length === 0 || s.length > 2048) return null;
  if (/[\s\u0000-\u001f\u007f]/.test(s)) return null;
  if (/[?#]/.test(s)) return null;
  let u;
  try { u = new URL(s); } catch (e) { return null; }
  if (u.username || u.password || u.search || u.hash) return null;
  if (u.pathname !== '/') return null;
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
  if (u.port !== '') {
    if (!/^\d+$/.test(u.port)) return null;
    const n = Number(u.port);
    if (!(n >= 1 && n <= 65535)) return null;
  }
  const loopback = LOOPBACK.has(u.hostname);
  if (loopback && u.protocol !== 'http:') return null;
  if (!loopback && u.protocol !== 'https:') return null;
  return {
    href: u.origin,
    protocol: u.protocol,
    hostname: u.hostname.replace(/^\[|\]$/g, ''),
    port: u.port,
    loopback,
  };
}

// get(parsed, opts): one request, never follows a redirect.
// Resolves {status, headers, body: Buffer, tooBig} or {error: 'refused' | 'timeout' | 'other'}.
function get(parsed, opts) {
  const o = opts || {};
  const lib = parsed.protocol === 'https:' ? https : http;
  const maxBytes = o.maxBytes || 65536;
  return new Promise((resolve) => {
    let done = false;
    const finish = (v) => { if (!done) { done = true; clearTimeout(timer); resolve(v); } };
    let req;
    const timer = setTimeout(() => { finish({ error: 'timeout' }); try { req.destroy(); } catch (e) { /* closed */ } }, o.timeoutMs || 1000);
    try {
      req = lib.request({
        hostname: parsed.hostname,
        port: parsed.port || (parsed.protocol === 'https:' ? 443 : 80),
        path: o.path || '/',
        method: o.method || 'GET',
        headers: o.headers || {},
        agent: false,
      }, (res) => {
        const chunks = [];
        let size = 0;
        res.on('data', (c) => {
          size += c.length;
          if (size > maxBytes) {
            finish({ status: res.statusCode, headers: res.headers, body: Buffer.alloc(0), tooBig: true });
            res.destroy();
            return;
          }
          chunks.push(c);
        });
        res.on('end', () => finish({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks), tooBig: false }));
        res.on('error', () => finish({ error: 'other' }));
        res.on('aborted', () => finish({ error: 'other' }));
      });
      req.on('error', (e) => finish({ error: e && e.code === 'ECONNREFUSED' ? 'refused' : 'other' }));
      req.end();
    } catch (e) {
      finish({ error: 'other' });
    }
  });
}

module.exports = { parseUrl, get, LOOPBACK };
