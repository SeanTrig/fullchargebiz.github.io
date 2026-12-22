// Local review server: serves public/ as static files.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { networkInterfaces } from 'node:os';

const root = path.resolve('public');
const port = Number(process.env.PORT ?? 4332);
const host = process.env.HOST ?? (process.argv.includes('--lan') ? '0.0.0.0' : '127.0.0.1');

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
      }
      resolveStart(server);
    });
  });
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}` || process.argv[1]?.endsWith('serve.mjs')) {
  await startServer();
}
