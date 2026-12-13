import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from './build.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const args = process.argv.slice(2);
const watch = args.includes('--watch');
const portArg = args.indexOf('--port');
const port = Number(portArg >= 0 ? args[portArg + 1] : process.env.PORT || 4321);
const host = '127.0.0.1';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

let extraHeaders = {};
try {
  const vercel = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
  const rule = (vercel.headers || []).find((h) => h.source === '/(.*)');
  if (rule) for (const h of rule.headers) extraHeaders[h.key] = h.value;
  if (extraHeaders['Content-Security-Policy']) {
    extraHeaders['Content-Security-Policy'] = extraHeaders['Content-Security-Policy'].replace(/;\s*upgrade-insecure-requests/, '');
  }
} catch {
  extraHeaders = {};
}

async function runBuild() {
  const start = Date.now();
  const r = await build({ root, outDir: dist, siteUrl: '' });
  for (const w of r.warnings) console.log(`warning: ${w}`);
  return Date.now() - start;
}

const isFile = (p) => {
  try {
    return fs.statSync(p).isFile();
  } catch {
    return false;
  }
};

function send(res, status, file, method) {
  const type = TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream';
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store', ...extraHeaders });
  if (method === 'HEAD') return res.end();
  fs.createReadStream(file).pipe(res);
}

function handle(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD', 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Method not allowed');
  }
  const rawUrl = req.url || '/';
  const qAt = rawUrl.indexOf('?');
  const rawPath = qAt >= 0 ? rawUrl.slice(0, qAt) : rawUrl;
  const query = qAt >= 0 ? rawUrl.slice(qAt) : '';
  let p;
  try {
    p = decodeURIComponent(rawPath);
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Bad request');
  }
  if (p.includes('..') || p.includes('\0') || p.includes('\\')) {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Bad request');
  }
  if (p === '/' || p === '') return send(res, 200, path.join(dist, 'index.html'), req.method);
  if (p.endsWith('/')) {
    res.writeHead(308, { Location: rawPath.replace(/\/+$/, '') + query });
    return res.end();
  }
  if (p.endsWith('.html')) {
    const target = p === '/index.html' ? '/' : rawPath.replace(/\.html$/, '');
    res.writeHead(308, { Location: target + query });
    return res.end();
  }
  const file = path.join(dist, p);
  if (isFile(file)) return send(res, 200, file, req.method);
  if (isFile(`${file}.html`)) return send(res, 200, `${file}.html`, req.method);
  return send(res, 404, path.join(dist, '404.html'), req.method);
}

function startWatch() {
  let timer = null;
  let building = false;
  let again = false;
  const rebuild = async () => {
    if (building) {
      again = true;
      return;
    }
    building = true;
    try {
      const ms = await runBuild();
      console.log(`rebuilt in ${ms} ms`);
    } catch (err) {
      console.error(`error: ${err.message}`);
    }
    building = false;
    if (again) {
      again = false;
      rebuild();
    }
  };
  const onEvent = (_event, name) => {
    const base = name ? path.basename(String(name)) : '';
    if (base.startsWith('.') || /(~|\.swp|\.tmp)$/.test(base)) return;
    if (name && String(name).split(path.sep).includes('dist')) return;
    clearTimeout(timer);
    timer = setTimeout(rebuild, 150);
  };
  for (const dir of ['notes', 'src', 'scripts']) {
    const full = path.join(root, dir);
    if (fs.existsSync(full)) fs.watch(full, { recursive: true }, onEvent);
  }
  for (const file of ['publish.json']) {
    const full = path.join(root, file);
    if (fs.existsSync(full)) fs.watch(full, onEvent);
  }
}

try {
  await runBuild();
} catch (err) {
  console.error(`error: ${err.message}`);
  if (!fs.existsSync(dist)) process.exit(1);
}

const server = http.createServer(handle);
server.listen(port, host, () => {
  console.log(`Serving dist/ at http://${host}:${port}`);
  if (watch) {
    startWatch();
    console.log('watching for changes');
  }
});

process.on('SIGINT', () => {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 500).unref();
});
