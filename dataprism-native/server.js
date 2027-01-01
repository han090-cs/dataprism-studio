#!/usr/bin/env node
/* DataPrism launcher for Node.js (no packages needed).
 * Serves the app from ./app and forwards /ai/v1/* to a local AI server (Ollama, LM Studio, llama.cpp),
 * so the browser needs no special settings. Same behaviour as serve.py.
 *
 *   node server.js                 open the app on this computer
 *   node server.js --lan           let a phone on the same Wi-Fi open it
 *   node server.js --ai http://127.0.0.1:1234
 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const cp = require('child_process');

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json', '.png': 'image/png',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8', '.map': 'application/json'
};
const CANDIDATES = ['http://127.0.0.1:11434', 'http://127.0.0.1:1234', 'http://127.0.0.1:8080'];

function probe(base, ms) {
  return new Promise(resolve => {
    let done = false;
    const fin = v => { if (!done) { done = true; resolve(v); } };
    try {
      const u = new URL(base);
      const req = http.get({ hostname: u.hostname, port: u.port || 80, path: '/v1/models', timeout: ms || 1500 }, res => { res.resume(); fin(res.statusCode === 200); });
      req.on('error', () => fin(false));
      req.on('timeout', () => { req.destroy(); fin(false); });
    } catch (e) { fin(false); }
  });
}

function create(opts) {
  const root = path.resolve(opts.root);
  const up = { url: opts.ai ? String(opts.ai).replace(/\/+$/, '') : null, fixed: !!opts.ai };

  async function findUpstream() {
    if (up.fixed) return up.url;
    if (up.url && await probe(up.url, 600)) return up.url;
    for (const c of CANDIDATES) { if (await probe(c)) { up.url = c; return c; } }
    return up.url;
  }
  function json(res, code, obj) {
    const body = Buffer.from(JSON.stringify(obj));
    res.writeHead(code, { 'Content-Type': 'application/json', 'Content-Length': body.length });
    res.end(body);
  }
  async function proxy(req, res) {
    const u = new URL(req.url, 'http://x');
    const upPath = u.pathname.slice(3) + u.search;                       // strip "/ai"
    if (!upPath.startsWith('/v1/')) return json(res, 404, { error: 'Only /ai/v1/... is forwarded.' });
    const base = await findUpstream();
    if (!base) return json(res, 502, { error: 'No local AI server found. Start Ollama or LM Studio first.' });
    const t = new URL(base);
    const headers = { 'Content-Type': req.headers['content-type'] || 'application/json', 'Accept': req.headers['accept'] || '*/*' };
    if (req.headers['content-length']) headers['Content-Length'] = req.headers['content-length'];
    const pr = http.request({ hostname: t.hostname, port: t.port || 80, path: upPath, method: req.method, headers }, r => {
      res.writeHead(r.statusCode, { 'Content-Type': r.headers['content-type'] || 'application/json', 'Cache-Control': 'no-cache', 'X-Accel-Buffering': 'no' });
      r.pipe(res);
      r.on('error', () => res.end());
    });
    pr.on('error', e => { if (!res.headersSent) json(res, 502, { error: 'The AI server did not answer: ' + e.message }); else res.end(); });
    res.on('close', () => pr.destroy());                                  // browser pressed Stop
    if (req.method === 'POST') req.pipe(pr); else pr.end();
  }
  function serveFile(req, res) {
    let rel;
    try { rel = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch (e) { res.writeHead(400); return res.end('Bad request'); }
    if (rel.endsWith('/')) rel += 'index.html';
    const file = path.normalize(path.join(root, rel));
    if (file !== root && !file.startsWith(root + path.sep)) { res.writeHead(403); return res.end('Forbidden'); }
    fs.stat(file, (err, st) => {
      if (err || !st.isFile()) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('Not found'); }
      const ext = path.extname(file).toLowerCase(), h = { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Content-Length': st.size };
      if (/(^|[\\/])(sw\.js|index\.html)$/.test(file)) h['Cache-Control'] = 'no-cache';
      res.writeHead(200, h);
      if (req.method === 'HEAD') return res.end();
      fs.createReadStream(file).on('error', () => res.end()).pipe(res);
    });
  }
  const server = http.createServer((req, res) => {
    if (req.url.startsWith('/ai/')) { proxy(req, res).catch(e => { if (!res.headersSent) json(res, 500, { error: String(e && e.message || e) }); else res.end(); }); return; }
    if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 405, { error: 'POST is only used for /ai/.' });
    serveFile(req, res);
  });
  return { server, findUpstream };
}

/* Start listening. Resolves { url, port, close, findUpstream }. */
function start(opts) {
  const host = opts.lan ? '0.0.0.0' : '127.0.0.1';
  const { server, findUpstream } = create(opts);
  const listen = port => new Promise((resolve, reject) => {
    const onErr = e => { server.removeListener('listening', onOk); reject(e); };
    const onOk = () => { server.removeListener('error', onErr); resolve(server.address().port); };
    server.once('error', onErr); server.once('listening', onOk); server.listen(port, host);
  });
  return listen(opts.port || 0).catch(e => {
    if (e.code === 'EADDRINUSE' && opts.fallbackRandom) return listen(0);
    throw e;
  }).then(port => ({ port, url: `http://${opts.lan ? 'localhost' : '127.0.0.1'}:${port}/`, close: () => server.close(), findUpstream }));
}

function lanIp() {
  const nets = os.networkInterfaces();
  for (const k of Object.keys(nets)) for (const n of nets[k]) if (n.family === 'IPv4' && !n.internal) return n.address;
  return null;
}
function openBrowser(url) {
  const c = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]];
  try { cp.spawn(c[0], c[1], { stdio: 'ignore', detached: true }).on('error', () => {}).unref(); } catch (e) { /* ignore */ }
}

module.exports = { start, create, probe };

if (require.main === module) {
  const a = process.argv.slice(2), arg = n => { const i = a.indexOf(n); return i >= 0 ? a[i + 1] : null; };
  if (a.includes('-h') || a.includes('--help')) {
    console.log('node server.js [--port 8765] [--lan] [--ai http://127.0.0.1:11434] [--no-browser] [--root ./app]');
    process.exit(0);
  }
  const port = parseInt(arg('--port') || '8765', 10), lan = a.includes('--lan');
  const root = arg('--root') || path.join(__dirname, 'app');
  if (!fs.existsSync(path.join(root, 'index.html'))) { console.error('Cannot find index.html in ' + root); process.exit(1); }
  start({ root, port, lan, ai: arg('--ai') }).then(async s => {
    console.log('\nDataPrism is running.\n');
    console.log('  On this computer:  http://localhost:' + s.port + '/');
    if (lan) {
      const ip = lanIp(); if (ip) console.log('  On your phone:     http://' + ip + ':' + s.port + '/   (same Wi-Fi)');
      console.log('  Note: with --lan, anyone on your Wi-Fi can open the app and use your AI server.');
    }
    const ai = await s.findUpstream();
    console.log('  Local AI server:   ' + (ai && await probe(ai) ? ai : 'not found yet (start Ollama or LM Studio; the app will find it)'));
    console.log('\nPress Ctrl+C to stop.\n');
    if (!a.includes('--no-browser')) openBrowser('http://localhost:' + s.port + '/');
  }).catch(e => {
    if (e.code === 'EADDRINUSE') console.error('Port ' + port + ' is busy. Try:  node server.js --port ' + (port + 1));
    else console.error(e.message);
    process.exit(1);
  });
}
