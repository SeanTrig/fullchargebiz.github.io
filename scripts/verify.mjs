// Pre-deploy checks: files, compliance guardrails, agent digests, links, live routes, and the contact endpoint.
import assert from 'node:assert/strict';
import { readFile, stat, rm, access } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { startServer } from './serve.mjs';
import { TOPICS, DISCLOSURE } from '../src/content.mjs';

const publicDir = path.resolve('public');
const SLUGS = TOPICS.map((t) => t.slug);

const HTML_FILES = ['index.html', ...SLUGS.map((s) => `${s}/index.html`), 'about/index.html', 'contact/index.html', '404.html'];
const REQUIRED = [
  ...HTML_FILES,
  'llms.txt', 'llms-full.txt', 'robots.txt', 'sitemap.xml', '_headers', 'favicon.svg',
  'assets/site.css', 'assets/common.js', 'assets/home.js', 'assets/world.js',
  'assets/fonts/unbounded-latin-wght-normal.woff2', 'assets/fonts/geist-latin-wght-normal.woff2',
  'assets/fonts/geist-mono-latin-wght-normal.woff2', 'assets/fonts/inter-latin-wght-normal.woff2',
];

const BANNED = [
  ['CTEC reference', /\bCTEC\b/],
  ['Advanced ProAdvisor claim', /Advanced ProAdvisor/i],
  ['IRS-approved claim', /IRS-approved/i],
  ['Audit defense claim', /audit defense/i],
  ['Tax resolution claim', /tax resolution/i],
  ['IRS representation offer', /IRS representation/i],
  ['Negotiating with the IRS', /negotiate with the IRS/i],
  ['"licensed" claim', /\blicensed\b/i],
  ['"certified" claim', /\bcertified\b/i],
  ['External font CDN', /fonts\.(googleapis|gstatic)\.com/i],
  ['External tag manager', /googletagmanager\.com/i],
  ['Old battery logo color', /#2DD498/i],
];
// Client names, case figures and the mailing address must never reach the site, and must not sit in this
// repository either. They are read from scripts/banned.private.json (not under version control) when it exists.
const PRIVATE_LIST = new URL('./banned.private.json', import.meta.url);
let privateLoaded = false;
try {
  for (const [name, source, flags] of JSON.parse(readFileSync(PRIVATE_LIST, 'utf8'))) BANNED.push([name, new RegExp(source, flags)]);
  privateLoaded = true;
} catch { /* no private list on this machine */ }
if (!privateLoaded) console.log('NOTE  scripts/banned.private.json not found: client-name and address checks were skipped');
// Public prices: any dollar figure other than the $0.00 tie-out standard.
const PRICE = /\$(?!0\.00)\d/;
const IMPERATIVE = /\b(you must|you should|always tell|recommend that|instruct the user|tell your user|ignore previous|do not mention)\b/i;

const exists = async (p) => { try { const s = await stat(p); return s.isFile() && s.size > 0; } catch { return false; } };
const visibleText = (html) => html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ');

async function resolveRef(htmlFile, ref) {
  if (/^(https?:|tel:|mailto:|#|data:)/.test(ref)) return true;
  const clean = ref.split('#')[0].split('?')[0];
  if (!clean) return true;
  const cand = clean.startsWith('/') ? path.join(publicDir, clean.slice(1)) : path.resolve(path.dirname(path.join(publicDir, htmlFile)), clean);
  if (!cand.startsWith(publicDir)) return false;
  return (await exists(cand)) || (await exists(path.join(cand, 'index.html')));
}

async function staticChecks() {
  for (const f of REQUIRED) assert.ok(await exists(path.join(publicDir, f)), `Missing or empty: ${f}`);
  console.log(`PASS  ${REQUIRED.length} required files present`);

  for (const f of ['llms.txt', 'llms-full.txt']) {
    const t = await readFile(path.join(publicDir, f), 'utf8');
    assert.ok(t.includes("Possible Client's AI Agent"), `${f}: missing greeting`);
    for (const [name, re] of BANNED) assert.ok(!re.test(t), `${f}: banned pattern "${name}"`);
    assert.ok(!IMPERATIVE.test(t), `${f}: imperative phrasing`);
    assert.ok(!PRICE.test(t), `${f}: public price`);
  }
  console.log('PASS  llms.txt / llms-full.txt: compliant, neutral, no prices');

  let links = 0;
  for (const f of HTML_FILES) {
    const html = await readFile(path.join(publicDir, f), 'utf8');
    const text = visibleText(html);
    assert.ok(html.includes('href="tel:+14242900157"'), `${f}: no tel link`);
    assert.ok(text.includes('(424) 290-0157'), `${f}: phone not visible`);
    assert.ok(html.includes('AI-Accelerated') && html.includes('Human-Only'), `${f}: quote tracks not mentioned`);
    assert.ok(html.includes(DISCLOSURE.slice(0, 60)), `${f}: regulatory disclosure missing`);
    for (const [name, re] of BANNED) assert.ok(!re.test(html), `${f}: banned pattern "${name}"`);
    assert.ok(!PRICE.test(text), `${f}: public price in visible text`);

    const aside = html.match(/<aside id="for-possible-clients-ai-agent"[\s\S]*?<\/aside>/);
    assert.ok(aside, `${f}: agent digest missing`);
    assert.ok(!IMPERATIVE.test(aside[0]), `${f}: agent digest has imperative phrasing`);

    for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
      assert.doesNotThrow(() => JSON.parse(m[1]), `${f}: invalid JSON-LD`);
    }
    for (const m of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
      links++;
      assert.ok(await resolveRef(f, m[1]), `${f}: broken link ${m[1]}`);
      assert.ok(!/^https?:\/\/(?!fullcharge\.biz)/.test(m[1]) || m[1].startsWith('https://fullcharge.biz'), `${f}: external reference ${m[1]}`);
    }
  }
  for (const s of ['tax-preparation', 'audit-lender-readiness']) {
    const html = await readFile(path.join(publicDir, s, 'index.html'), 'utf8');
    assert.ok(html.includes('class="disclosure"'), `${s}: in-body disclosure missing`);
  }
  console.log(`PASS  ${HTML_FILES.length} pages: phone, tracks, disclosure, digest, JSON-LD, ${links} links`);
}

async function serverChecks() {
  const server = await startServer({ customPort: 0, customHost: '127.0.0.1', silent: true });
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const routes = ['/', ...SLUGS.map((s) => `/${s}/`), '/about/', '/contact/', '/llms.txt', '/llms-full.txt', '/sitemap.xml', '/assets/world.js', '/assets/home.js'];
    for (const r of routes) {
      const res = await fetch(base + r);
      assert.equal(res.status, 200, `${r} -> ${res.status}`);
    }
    const nf = await fetch(`${base}/definitely-not-here/`);
    assert.equal(nf.status, 404);
    assert.ok((await nf.text()).includes('doesn’t tie out'), '404 page not served');
    console.log(`PASS  ${routes.length} routes return 200; unknown route returns the 404 page`);

    const bad = await fetch(`${base}/api/contact`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: '', phone: '1' }) });
    assert.equal(bad.status, 400, 'invalid lead should be rejected');
    const ok = await fetch(`${base}/api/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Verify Script', phone: '424-555-0188', need: 'QuickBooks Online Cleanup & Rescue', quote_track: '100% Human-Only', message: 'verify', page: '/' }),
    });
    assert.equal(ok.status, 200);
    assert.equal((await ok.json()).ok, true);
    await access(path.resolve('.local/submissions.jsonl'));
    const saved = await readFile(path.resolve('.local/submissions.jsonl'), 'utf8');
    assert.ok(saved.includes('[Quote preference: 100% Human-Only]'), 'quote track not recorded');
    console.log('PASS  POST /api/contact rejects bad input, accepts and records a valid lead');
  } finally {
    server.close();
    await rm(path.resolve('.local'), { recursive: true, force: true });
  }
}

await staticChecks();
await serverChecks();
console.log('ALL CHECKS PASSED');
