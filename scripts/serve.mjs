// Local review server: serves public/ and handles POST /api/contact like Cloudflare Pages.
// If APPS_SCRIPT_URL + FORM_SECRET are set (env or .dev.vars), leads forward to Apps Script.
// Otherwise they are written to .local/submissions.jsonl for safe local testing.
import { createServer } from 'node:http';
import { readFile, stat, mkdir, appendFile } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { networkInterfaces } from 'node:os';
import { clean, forward } from '../functions/_lib/contact.js';

const root = path.resolve('public');
const port = Number(process.env.PORT ?? 4332);
const host = process.env.HOST ?? (process.argv.includes('--lan') ? '0.0.0.0' : '127.0.0.1');

if (existsSync('.dev.vars')) {
  for (const line of readFileSync('.dev.vars', 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
const live = Boolean(process.env.APPS_SCRIPT_URL && process.env.FORM_SECRET);

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

async function readBody(req) {
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > 64_000) throw new Error('too_large');
    chunks.push(c);
  }
  return Buffer.concat(chunks).toString('utf8');
}

function send(res, status, obj) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(obj));
}

async function handleContact(req, res) {
  let input;
  try {
    input = JSON.parse(await readBody(req));
  } catch {
    return send(res, 400, { ok: false, error: 'bad_request' });
  }
  const { lead, spam, error } = clean(input);
  if (spam) return send(res, 200, { ok: true });
  if (error) return send(res, 400, { ok: false, error });
  try {
    if (live) {
      await forward(lead, { url: process.env.APPS_SCRIPT_URL, secret: process.env.FORM_SECRET });
      console.log(`[contact] forwarded to Apps Script: ${lead.name} ${lead.phone}`);
    } else {
      await mkdir('.local', { recursive: true });
      await appendFile('.local/submissions.jsonl', JSON.stringify(lead) + '\n');
      console.log(`[contact] saved locally (.local/submissions.jsonl): ${lead.name} ${lead.phone}`);
    }
    send(res, 200, { ok: true });
  } catch (e) {
    console.error('[contact]', String(e));
    send(res, 502, { ok: false, error: 'delivery_failed' });
  }
}

async function resolve(urlPath) {
  const cleaned = decodeURIComponent(urlPath.split('?')[0]);
  const p = path.normalize(path.join(root, cleaned));
  if (!p.startsWith(root)) return null;
  for (const c of [p, path.join(p, 'index.html'), `${p}.html`]) {
    try {
      if ((await stat(c)).isFile()) return c;
    } catch {}
  }
  return null;
}

export function startServer({ customPort = port, customHost = host, silent = false } = {}) {
  const server = createServer(async (req, res) => {
    if (req.url?.startsWith('/api/contact')) {
      if (req.method !== 'POST') return send(res, 405, { ok: false });
      return handleContact(req, res);
    }
    const file = await resolve(req.url ?? '/');
    if (!file) {
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(await readFile(path.join(root, '404.html')).catch(() => 'Not found'));
    }
    res.writeHead(200, { 'Content-Type': mime[path.extname(file)] ?? 'application/octet-stream' });
    res.end(await readFile(file));
  });

  return new Promise((resolveStart) => {
    server.listen(customPort, customHost, () => {
      if (!silent) {
        const displayHost = customHost === '0.0.0.0' ? '127.0.0.1' : customHost;
        console.log(`Full Charge (story): http://${displayHost}:${server.address().port}/`);
        if (customHost === '0.0.0.0') {
          for (const list of Object.values(networkInterfaces())) {
            for (const a of list ?? []) {
              if (a.family === 'IPv4' && !a.internal) {
                console.log(`  on the network: http://${a.address}:${server.address().port}/`);
              }
            }
          }
        }
        console.log(live ? 'Contact form: LIVE (Apps Script)' : 'Contact form: local test mode -> .local/submissions.jsonl');
      }
      resolveStart(server);
    });
  });
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}` || process.argv[1]?.endsWith('serve.mjs')) {
  await startServer();
}
