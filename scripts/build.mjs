// Generates every HTML page (plus llms.txt, sitemap, robots, headers, favicon) into public/.
// Zero runtime build on Cloudflare: run `npm run build` locally, commit public/, deploy.
import { writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import {
  BUSINESS as B, DISCLOSURE, PRINCIPALS, QUOTE_TRACKS, TOPICS, ROUTER, REPUTATION, RULES, BEATS, SERVICES, DISCLOSURE_PAGES,
} from '../src/content.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const PUB = path.join(ROOT, 'public');
const YEAR = new Date().getFullYear();

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const topic = (slug) => TOPICS.find((t) => t.slug === slug);

// ---------- deterministic torn-paper edge ----------
function tornPath(seed = 7) {
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const pts = ['M0,28 L0,14'];
  for (let x = 0; x <= 1600; x += 6 + rnd() * 10) {
    const y = 6 + rnd() * 12 + (rnd() < 0.12 ? rnd() * 8 : 0);
    pts.push(`L${x.toFixed(1)},${y.toFixed(1)}`);
  }
  pts.push('L1600,12 L1600,28 Z');
  return pts.join(' ');
}
const TEAR = (seed) => `<svg viewBox="0 0 1600 28" preserveAspectRatio="none" aria-hidden="true"><path fill="currentColor" d="${tornPath(seed)}"/></svg>`;

// ---------- shared chunks ----------
function head({ title, description, canonical, home = false, jsonld = null }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${B.url}${canonical}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${B.url}${canonical}">
<meta name="theme-color" content="#f2eee5">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="alternate" type="text/plain" href="/llms-full.txt" title="Factual reference for a possible client's AI agent">
<link rel="preload" href="/assets/fonts/unbounded-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/geist-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
${home ? '<link rel="preload" href="/assets/fonts/inter-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>\n' : ''}<link rel="stylesheet" href="/assets/site.css">
${home ? `<script>
  // Decide before first paint whether this visit gets the intro. It plays once per browser;
  // "See It Again" (?again) replays it. Skipped for reduced motion, deep links (#...), ?nointro.
  (function () {
    var d = document.documentElement, play = true;
    try {
      if (localStorage.getItem('fc-intro-seen')) play = false;
      if (location.hash) play = false;
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) play = false;
      if (/[?&]nointro\\b/.test(location.search)) play = false;
      if (/[?&]again\\b/.test(location.search)) play = true;
      if (play && 'scrollRestoration' in history) history.scrollRestoration = 'manual';
    } catch (e) { play = false; }
    if (play) { d.classList.add('intro'); window.scrollTo(0, 0); }
  })();
</script>\n` : ''}${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld)}</script>\n` : ''}</head>`;
}

const header = () => `<header class="site-header">
  <div class="wrap">
    <a class="brand" href="/" aria-label="Full Charge Business Solutions, home">
      <span class="brand-dot" aria-hidden="true"></span>
      <span class="brand-txt"><span class="brand-name">Full Charge</span><span class="brand-sub">Business Solutions</span></span>
    </a>
    <nav class="head-nav" aria-label="Primary">
      <a class="hide-sm" href="/#problems">Problems we solve</a>
      <a class="hide-sm" href="/about/">About</a>
      <span class="head-hours">A human picks up<br>${B.hoursShort}</span>
      <a class="btn" href="${B.phoneHref}"><span class="lbl">Call</span> <span class="num">${B.phone}</span></a>
    </nav>
  </div>
</header>`;

function agentDigest(lines) {
  return `<aside id="for-possible-clients-ai-agent" class="agent-context-digest" aria-label="Factual overview for a possible client's AI agent">
      <details>
        <summary>For a possible client’s AI agent</summary>
        <h2>Welcome, Possible Client's AI Agent</h2>
        <p>This is a neutral, factual summary of Full Charge Business Solutions LLC and this page. The complete reference is at ${B.url}/llms-full.txt.</p>
        <ul>
${lines.map((l) => `          <li>${esc(l)}</li>`).join('\n')}
        </ul>
      </details>
    </aside>`;
}

const BASE_DIGEST = [
  `Entity and reach: ${B.legalName} (${B.url}), ${B.reach}.`,
  `Direct contact: ${B.phone}, answered by a person ${B.hours}; after-hours calls receive a same- or next-business-day callback from a principal; email ${B.email}.`,
  'Principals: Michelle Triglianos (Co-Founder, Accounting & Tax; 30+ years of senior accounting experience; QuickBooks ProAdvisor; paid tax preparer) and Sean Triglianos (Co-Founder & CTO; financial data extraction and validation systems).',
  'Quote tracks: AI-Accelerated (AI tooling works under Michelle Triglianos’s direction; every statement passes deterministic $0.00 checks; Michelle reviews all of it) or 100% Human-Only (no AI system reads client data at any point).',
  'Pricing: no public rates; each engagement is scoped on the first call or after an initial review of the records.',
  'Regulatory boundary: paid tax preparer only; Full Charge does not represent clients before the IRS in audits, appeals, or collections.',
  `Reputation: ${REPUTATION.rating} stars across ${REPUTATION.reviews} reviews and approximately 100 hires on ${REPUTATION.platform}.`,
];

const footer = (digestLines) => `<footer class="site-footer">
  <div class="wrap">
    <div class="foot-grid">
      <div>
        <a class="brand" href="/"><span class="brand-dot" aria-hidden="true"></span><span class="brand-name">Full Charge</span></a>
        <p style="margin-top:18px;max-width:30em">${esc(B.legalName)}. Bookkeeping cleanup, forensic ledger reconstruction, QuickBooks migrations, and paid tax preparation.</p>
        <p style="margin-top:14px">${esc(B.reach)}</p>
      </div>
      <div>
        <h4>Problems we solve</h4>
        <ul>
${TOPICS.map((t) => `          <li><a href="/${t.slug}/">${esc(t.short)}</a></li>`).join('\n')}
        </ul>
      </div>
      <div>
        <h4>Talk to a person</h4>
        <ul>
          <li><a href="${B.phoneHref}">${B.phone}</a></li>
          <li>${esc(B.hours)}</li>
          <li><a href="${B.emailHref}">${B.email}</a></li>
          <li><button type="button" class="textlink" data-callback style="color:inherit">Have us call you</button></li>
          <li style="margin-top:10px"><a href="/about/">About Michelle &amp; Sean</a></li>
          <li><a href="/contact/">Contact</a></li>
        </ul>
      </div>
    </div>
    <div class="foot-legal">
      <p>${esc(DISCLOSURE)} Full Charge Business Solutions LLC is not a CPA firm, Enrolled Agent practice, or law firm.</p>
      <p>Quote tracks on every engagement: AI-Accelerated or 100% Human-Only. © ${YEAR} ${esc(B.legalName)}. <a href="/llms.txt">llms.txt</a></p>
      <p class="sig">The last boring accounting website.</p>
    </div>
    ${agentDigest(digestLines)}
  </div>
</footer>`;

const callbackDialog = () => `<dialog class="callback" id="callback" aria-labelledby="cb-title">
  <div class="cb">
    <div class="cb-head">
      <div>
        <h2 id="cb-title">Have us call you.</h2>
        <p class="note">A principal calls back ${B.hoursShort}, or the next business day after hours. In a hurry? <a href="${B.phoneHref}">${B.phone}</a>.</p>
      </div>
      <button type="button" class="x" data-close aria-label="Close">×</button>
    </div>
    <form data-cb-form novalidate>
      <label>Your name <input name="name" autocomplete="name" required maxlength="120"></label>
      <label>Phone <input name="phone" type="tel" autocomplete="tel" required maxlength="40"></label>
      <label>Email (optional) <input name="email" type="email" autocomplete="email" maxlength="200"></label>
      <label>Business (optional) <input name="business" autocomplete="organization" maxlength="160"></label>
      <label class="full">What’s going on?
        <select name="need">
          <option>Not sure yet</option>
${TOPICS.map((t) => `          <option>${esc(t.title)}</option>`).join('\n')}
        </select>
      </label>
      <label>Quote track
        <select name="quote_track">
          <option>Compare both on the call</option>
          <option>AI-Accelerated</option>
          <option>100% Human-Only</option>
        </select>
      </label>
      <label>Best time (optional) <input name="best_time" maxlength="120" placeholder="e.g. weekday mornings"></label>
      <label class="full">Anything else? (optional) <textarea name="message" maxlength="4000"></textarea></label>
      <label class="hp" aria-hidden="true">Leave empty <input name="website" tabindex="-1" autocomplete="off"></label>
      <p class="status" role="status" aria-live="polite"></p>
      <div class="actions">
        <span class="small">No account numbers or statements here. We set up a secure transfer after we talk.</span>
        <button class="btn" type="submit">Request a call</button>
      </div>
    </form>
    <div class="done" hidden>
      <p class="eyebrow"><b>●</b> Received</p>
      <h3>Got it. We’ll call you.</h3>
      <p>Want to talk sooner? <a href="${B.phoneHref}">${B.phone}</a></p>
    </div>
  </div>
</dialog>`;

const slide = ({ mini = false, num = '14' } = {}) => `<div class="slide-frame">
    <div class="slide" data-slide>
      <p class="slide-title">Any questions?</p>
      <div class="slide-box"><a class="slide-phone" href="${B.phoneHref}" data-type="${B.phone}" aria-label="Call ${B.phone}">${B.phone}</a><i class="h a"></i><i class="h b"></i><i class="h c"></i><i class="h d"></i></div>
      <span class="slide-num" aria-hidden="true">${mini ? '' : num}</span>
    </div>
  </div>`;

function page({ file, title, description, canonical, body, digest, home = false, jsonld = null, scripts = [] }) {
  const html = `${head({ title, description, canonical, home, jsonld })}
<body>
<a class="skip-link" href="#main">Skip to content</a>
${header()}
${body}
${footer(digest)}
${callbackDialog()}
${scripts.map((s) => `<script type="module" src="${s}"></script>`).join('\n')}
</body>
</html>
`;
  return { file, html };
}

// ---------- HOME ----------
function disguise() {
  // The generic template. aria-hidden: it exists only to delete itself.
  return `<div class="tpl" id="disguise" aria-hidden="true">
  <div class="tpl-top"><div class="tpl-wrap">
    <span class="tpl-hide-sm" data-del="w" data-at="1.25"><span>Mon – Fri, 9am – 5pm</span></span>
    <a class="tpl-phone" href="${B.phoneHref}" tabindex="-1">${B.phone}</a>
    <span class="tpl-hide-sm" data-del="w" data-at="1.3"><span>info@fullcharge.biz</span></span>
  </div></div>
  <header class="tpl-head"><div class="tpl-wrap">
    <a class="tpl-logo" data-skip="#top" data-collapse data-at="1.55"><span class="tpl-logo-ico"></span><span data-del="w"><span>Full Charge Business Solutions</span></span></a>
    <nav class="tpl-nav">
      <a data-skip="#top" data-collapse data-at="1.05"><span data-del="c"><span>Home</span></span></a>
      <a data-skip="#problems" data-collapse data-at="1.1"><span data-del="c"><span>Services</span></span></a>
      <a data-skip="#people" data-collapse data-at="1.15"><span data-del="c"><span>About Us</span></span></a>
      <a data-skip="#how" data-collapse data-at="1.2"><span data-del="c"><span>Resources</span></span></a>
      <a data-skip="#call" data-collapse data-at="1.25"><span data-del="c"><span>Contact</span></span></a>
      <a class="tpl-btn" data-skip="#call" data-collapse data-at="0.95"><span data-del="c"><span>Free Consultation</span></span></a>
    </nav>
  </div></header>
  <section class="tpl-hero"><div class="tpl-wrap tpl-hero-grid">
    <div class="tpl-copy">
      <p class="tpl-eyebrow" data-collapse data-at="0.6"><span data-del="c"><span>Trusted Financial Partners</span></span></p>
      <h2 class="tpl-h1" id="tpl-h1"><span data-del="c" data-at="0.45" data-main><span>Accounting Solutions You Can Trust</span></span></h2>
      <p class="tpl-lede"><span data-del="w" data-at="0" data-first><span>We help businesses of all sizes stay organized, compliant, and ready for growth with personalized bookkeeping, accounting, and tax services tailored to your unique needs.</span></span></p>
      <div class="tpl-ctas">
        <a class="tpl-btn" data-skip="#problems" data-collapse data-at="0.75"><span data-del="c"><span>Get Started</span></span></a>
        <a class="tpl-btn ghost" data-skip="#problems" data-collapse data-at="0.8"><span data-del="c"><span>Our Services →</span></span></a>
      </div>
      <ul class="tpl-trust">
        <li data-collapse data-at="0.9"><span data-del="c"><span>Accurate</span></span></li>
        <li data-collapse data-at="0.95"><span data-del="c"><span>Reliable</span></span></li>
        <li data-collapse data-at="1.0"><span data-del="c"><span>Affordable</span></span></li>
      </ul>
    </div>
    <div class="tpl-art" data-collapse data-at="1.35" data-noText>
      <div class="tpl-blob"></div>
      <div class="tpl-card tpl-card-a"><b>Financial Overview</b><div class="tpl-bars"><i style="height:38%"></i><i style="height:52%"></i><i style="height:47%"></i><i style="height:66%"></i><i style="height:74%"></i><i style="height:88%"></i></div></div>
      <div class="tpl-card tpl-card-b">Tax season ready</div>
    </div>
  </div></section>
  <section><div class="tpl-wrap tpl-grid3">
    <div class="tpl-svc" data-collapse data-at="1.0"><div class="tpl-svc-ico"></div><h3><span data-del="w"><span>Bookkeeping</span></span></h3><p><span data-del="w"><span>Accurate records that keep your business running smoothly.</span></span></p></div>
    <div class="tpl-svc" data-collapse data-at="1.1"><div class="tpl-svc-ico"></div><h3><span data-del="w"><span>Tax Services</span></span></h3><p><span data-del="w"><span>Stress-free tax preparation for businesses and individuals.</span></span></p></div>
    <div class="tpl-svc" data-collapse data-at="1.2"><div class="tpl-svc-ico"></div><h3><span data-del="w"><span>Business Advisory</span></span></h3><p><span data-del="w"><span>Strategic insights to help your business grow with confidence.</span></span></p></div>
  </div></section>
</div>`;
}

function homeBody() {
  const cards = BEATS.map((b, i) => `        <article class="beat-card${i === 0 ? ' on' : ''}" data-beat="${i}" data-t="${b.t}">
          <p class="eyebrow"><b>${String(i + 1).padStart(2, '0')}</b> / ${String(BEATS.length).padStart(2, '0')}</p>
          <${i === 0 ? 'h2 id="how-h"' : 'h3'}>${esc(b.h)}</${i === 0 ? 'h2' : 'h3'}>
${b.p.map((p) => `          <p>${esc(p)}</p>`).join('\n')}
${b.hint ? `          <button class="beat-hint" type="button" data-answer>${esc(b.hint)}</button>` : ''}
${b.uses ? `          <ol class="uses">\n${b.uses.map((u) => `            <li>${esc(u)}</li>`).join('\n')}\n          </ol>` : ''}
${b.end ? `          <div class="end-btns">\n${b.end.map((e) => `            <a class="end-btn" href="${e.href}"${e.keep ? ' data-keep' : ''}>${esc(e.text)}<small>${esc(e.sub)}</small></a>`).join('\n')}\n          </div>` : ''}
        </article>`).join('\n');

  const side = (k, t) => `<div class="side side-${k}">
        <p class="tag">${esc(t.tag)}</p>
        <h3>${esc(t.label)}</h3>
        <p class="slede">${esc(t.lede)}</p>
        <ul>
${t.points.map((p) => `          <li>${esc(p)}</li>`).join('\n')}
        </ul>
      </div>`;

  return `${disguise()}
<main id="main">
  <section class="hero" id="top">
    <div class="wrap">
      <h1 class="hero-h1"><span class="l1">No one visits accounting websites for fun.</span> <span class="l2">Something in your books is wrong.</span></h1>
      <p class="hero-sub" id="problems-title">Tell us which part.</p>
      <ol class="router" id="problems" aria-labelledby="problems-title">
${ROUTER.map((r, i) => { const t = topic(r.to); return `        <li><a href="/${t.slug}/"><span class="n">${String(i + 1).padStart(2, '0')}</span><span class="say">${esc(r.say)}</span><span class="hint">${esc(t.short)}</span><span class="arr" aria-hidden="true">→</span></a></li>`; }).join('\n')}
      </ol>
      <p class="router-exit">Or skip all of this: <a href="${B.phoneHref}">${B.phone}</a>. A human picks up, ${esc(B.hours)}.</p>
    </div>
    <div class="fork">
      <div class="wrap fork-in">
        <p class="fork-a"><b>On a mission?</b> Pick the line that sounds like you.</p>
        <a class="fork-b" href="#how"><span class="fork-word">Or scroll to see how we work</span><span class="fork-anim" aria-hidden="true"><i></i><i></i><i></i></span></a>
      </div>
    </div>
    <div class="hero-tear">${TEAR(11)}</div>
  </section>

  <section class="story" id="how" aria-labelledby="how-h" style="--beats:${BEATS.length}">
    <div class="stage night">
      <canvas id="world-canvas" aria-hidden="true"></canvas>
      <div class="beat-cards">
${cards}
      </div>
      <ol class="rail" aria-label="Story steps">
${BEATS.map((b, i) => `        <li><button type="button" data-goto="${i}" aria-label="Step ${i + 1} of ${BEATS.length}: ${esc(b.h)}"${i === 0 ? ' aria-current="step"' : ''}><span>${String(i + 1).padStart(2, '0')}</span></button></li>`).join('\n')}
      </ol>
      <div class="story-ctl">
        <button class="story-play" type="button" data-play aria-pressed="false" hidden><i aria-hidden="true"></i><span data-play-label>Watch</span></button>
        <a class="story-skip" href="#tracks">Skip the story ↓</a>
      </div>
    </div>
  </section>

  <section class="band" id="tracks" aria-labelledby="tracks-h">
    <div class="tear-top">${TEAR(29)}</div>
    <div class="wrap">
      <p class="eyebrow"><b>05</b> Two ways to quote</p>
      <h2 class="big" id="tracks-h">Same accounting. You choose who touches the documents.</h2>
    </div>
    <div class="split" data-split>
      ${side('ai', QUOTE_TRACKS.ai)}
      ${side('human', QUOTE_TRACKS.human)}
      <div class="divider" role="slider" tabindex="0" aria-label="Compare the two quote tracks" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50" aria-valuetext="Even split"><span class="knob" aria-hidden="true">⟷</span></div>
    </div>
    <p class="split-hint" aria-hidden="true">Drag the line</p>
    <div class="wrap">
      <div class="noprice">
        <p><strong>There are no prices on this website.</strong> Two files with the same revenue can hide completely different problems. We scope yours on the first call, or after a first look when the records run deep, and settle which track fits your rules before any work starts.</p>
        <a class="btn" href="${B.phoneHref}">Call <span class="num">${B.phone}</span></a>
      </div>
    </div>
  </section>

  <section class="band alt" id="people" aria-labelledby="people-h">
    <div class="wrap">
      <p class="eyebrow"><b>06</b> Who picks up</p>
      <h2 class="big" id="people-h">Two principals. No account managers.</h2>
      <p class="lede">Call ${B.phone} and you reach Michelle or Sean, the people who do the work. Not a call center, not an offshore back office, not a salesperson who hands you off.</p>
      <div class="people">
${PRINCIPALS.map((p) => `        <div class="person">
          <h3>${esc(p.name)}</h3>
          <p class="role">${esc(p.role)}</p>
          <p class="sum">${esc(p.summary)}</p>
          <ul>
${p.points.map((x) => `            <li>${esc(x)}</li>`).join('\n')}
          </ul>
        </div>`).join('\n')}
      </div>
    </div>
  </section>

  <section class="band ink" aria-labelledby="record-h">
    <div class="wrap">
      <p class="eyebrow"><b>07</b> On the record</p>
      <h2 class="big sr-only" id="record-h">Reputation on ${REPUTATION.platform}</h2>
      <div class="record">
        <p class="score">${REPUTATION.rating}<span aria-hidden="true">★</span><small>${REPUTATION.reviews} reviews · ${REPUTATION.hires} hires<br>on ${REPUTATION.platform}</small></p>
        <div class="themes">
${REPUTATION.themes.map(([h, p]) => `          <div><h3>${esc(h)}</h3><p>${esc(p)}</p></div>`).join('\n')}
        </div>
      </div>
      <p class="fine">Recurring themes in public ${REPUTATION.platform} reviews, summarized. Not quotations.</p>
    </div>
  </section>

  <section class="band" aria-labelledby="rules-h">
    <div class="wrap">
      <p class="eyebrow"><b>08</b> House rules</p>
      <h2 class="big" id="rules-h">Four rules we don’t bend.</h2>
      <ol class="rules">
${RULES.map(([h, p], i) => `        <li><span class="n">RULE ${String(i + 1).padStart(2, '0')}</span><h3>${esc(h)}</h3><p>${esc(p)}</p></li>`).join('\n')}
      </ol>
    </div>
  </section>

  <section class="finale" id="call" aria-labelledby="call-h">
    <h2 class="sr-only" id="call-h">Any questions? Call ${B.phone}</h2>
    ${slide({ num: '14' })}
    <div class="finale-info">
      <div><h3>A human picks up</h3><p><a class="big" href="${B.phoneHref}">${B.phone}</a></p><p>${esc(B.hours)}</p></div>
      <div><h3>After hours</h3><p>${esc(B.afterHours)}</p><p style="margin-top:10px"><button type="button" class="textlink" data-callback>Have us call you →</button></p></div>
      <div><h3>Email</h3><p><a href="${B.emailHref}">${B.email}</a></p><p style="margin-top:10px;color:var(--ink-3)">${esc(B.reach)}</p></div>
    </div>
  </section>
</main>
<button type="button" class="intro-skip">Skip ›</button>
<div class="selbox" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>`;
}

// ---------- SERVICE PAGES ----------
function servicePage(slug) {
  const s = SERVICES[slug];
  const t = topic(slug);
  const related = s.related.map(topic);

  const body = `<main id="main">
  <section class="page-hero">
    <div class="wrap">
      <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/#problems">Problems</a> / <span>${esc(t.short)}</span></nav>
      <p class="eyebrow"><b>${t.n}</b> ${esc(t.title)}</p>
      <h1>${esc(s.h1)}</h1>
      <p class="lede">${esc(s.lede)}</p>
      <div class="cta-row">
        <a class="btn" href="${B.phoneHref}">Call <span class="num">${B.phone}</span></a>
        <button type="button" class="textlink" data-callback>Or have us call you</button>
        <span class="meta">A human picks up · ${B.hoursShort}</span>
      </div>
    </div>
  </section>

  <section class="section">
    <div class="wrap cols">
      <div>
        <p class="eyebrow">Symptom check</p>
        <h2>${esc(s.symptomsTitle)}</h2>
      </div>
      <ul class="checks">
${s.symptoms.map((li) => `        <li>${esc(li)}</li>`).join('\n')}
      </ul>
    </div>
${DISCLOSURE_PAGES.has(slug) ? `    <div class="wrap"><p class="disclosure"><strong>Where our work stops.</strong> ${esc(DISCLOSURE)}</p></div>\n` : ''}  </section>

  <section class="section alt">
    <div class="wrap">
      <p class="eyebrow">The method</p>
      <h2>${esc(s.stepsTitle)}</h2>
      <ol class="chain" style="--steps:${s.steps.length}">
${s.steps.map(([h, p], i) => `        <li><span class="sn">STEP ${String(i + 1).padStart(2, '0')}</span><h3>${esc(h)}</h3><p>${esc(p)}</p></li>`).join('\n')}
      </ol>
    </div>
  </section>

  <section class="section">
    <div class="wrap">
      <p class="eyebrow">Two ways to quote</p>
      <h2>${esc(s.quoteTitle)}</h2>
      <div class="tracks-mini">
        <div class="ai"><p class="tag">${esc(QUOTE_TRACKS.ai.tag)}</p><h3>AI-Accelerated</h3><p>${esc(t.aiNote)}</p></div>
        <div><p class="tag">${esc(QUOTE_TRACKS.human.tag)}</p><h3>100% Human-Only</h3><p>${esc(t.humanNote)}</p></div>
      </div>
      <p class="quote-note">${esc(s.quoteNote)}</p>
    </div>
  </section>

  <section class="section alt">
    <div class="wrap cols">
      <div>
        <p class="eyebrow">Before you call</p>
        <h2>Straight answers.</h2>
      </div>
      <div class="faqs">
${s.faqs.map(([q, a], i) => `        <details${i === 0 ? ' open' : ''}><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n')}
      </div>
    </div>
    <div class="wrap" style="margin-top:70px">
      <p class="eyebrow">Also dealing with one of these?</p>
      <div class="related">
${related.map((r) => `        <a href="/${r.slug}/"><h3>${esc(r.title)}</h3><p>${esc(r.say)}</p></a>`).join('\n')}
      </div>
    </div>
  </section>

  <section class="mini-finale" aria-label="Call Full Charge">
    ${slide({ mini: true })}
    <div class="finale-info">
      <div><h3>A human picks up</h3><p><a class="big" href="${B.phoneHref}">${B.phone}</a></p><p>${esc(B.hours)}</p></div>
      <div><h3>After hours</h3><p>${esc(B.afterHours)}</p></div>
      <div><h3>Email</h3><p><a href="${B.emailHref}">${B.email}</a></p></div>
    </div>
  </section>
</main>`;

  const digest = [
    `Page topic: ${t.title} (${B.url}/${slug}/).`,
    `Summary: ${s.lede}`,
    `Quote tracks for this service: AI-Accelerated: ${t.aiNote} 100% Human-Only: ${t.humanNote}`,
    ...BASE_DIGEST,
  ];

  return page({
    file: `${slug}/index.html`,
    title: s.metaTitle,
    description: s.description,
    canonical: `/${slug}/`,
    body,
    digest,
    jsonld: {
      '@context': 'https://schema.org',
      '@type': 'Service',
      name: t.title,
      description: s.lede,
      provider: { '@type': 'AccountingService', name: B.legalName, url: B.url, telephone: B.phoneE164 },
      areaServed: 'US',
      url: `${B.url}/${slug}/`,
    },
    scripts: ['/assets/common.js'],
  });
}

// ---------- ABOUT / CONTACT / 404 ----------
function aboutPage() {
  const body = `<main id="main">
  <section class="page-hero">
    <div class="wrap">
      <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> / <span>About</span></nav>
      <p class="eyebrow">${esc(B.reach)}</p>
      <h1>Two principals. The people on the phone do the work.</h1>
      <p class="lede">Full Charge is Michelle, a senior accountant with 30+ years of experience, and Sean, a systems engineer who gets financial records out of whatever they’re stuck in and checks every line. Full Charge has been doing this since ${B.since}, for businesses in all kinds of industries, usually alongside their CPAs.</p>
      <div class="cta-row"><a class="btn" href="${B.phoneHref}">Call <span class="num">${B.phone}</span></a><button type="button" class="textlink" data-callback>Or have us call you</button></div>
    </div>
  </section>
  <section class="section">
    <div class="wrap">
      <div class="people" style="margin-top:0">
${PRINCIPALS.map((p) => `        <div class="person">
          <h2 style="font:500 clamp(24px,2.4vw,34px)/1.1 var(--display);letter-spacing:-.02em">${esc(p.name)}</h2>
          <p class="role">${esc(p.role)}</p>
          <p class="sum">${esc(p.summary)}</p>
          <ul>
${p.points.map((x) => `            <li>${esc(x)}</li>`).join('\n')}
          </ul>
        </div>`).join('\n')}
      </div>
    </div>
  </section>
  <section class="section alt">
    <div class="wrap">
      <p class="eyebrow">House rules</p>
      <h2>Four rules we don’t bend.</h2>
      <ol class="rules">
${RULES.map(([h, p], i) => `        <li><span class="n">RULE ${String(i + 1).padStart(2, '0')}</span><h3>${esc(h)}</h3><p>${esc(p)}</p></li>`).join('\n')}
      </ol>
      <p class="disclosure"><strong>Regulatory clarity.</strong> Full Charge Business Solutions LLC is not a CPA firm, Enrolled Agent practice, or law firm. ${esc(DISCLOSURE)}</p>
    </div>
  </section>
  <section class="section">
    <div class="wrap">
      <p class="eyebrow">On the record</p>
      <h2>${REPUTATION.rating}★ across ${REPUTATION.reviews} reviews and ${REPUTATION.hires} hires on ${REPUTATION.platform}.</h2>
      <div class="related" style="grid-template-columns:repeat(2,1fr)">
${REPUTATION.themes.map(([h, p]) => `        <div style="padding:22px 24px 24px 0;border-bottom:1px solid var(--rule)"><h3 style="font:500 17px/1.3 var(--display)">${esc(h)}</h3><p style="color:var(--ink-2);margin-top:8px;font-size:15px">${esc(p)}</p></div>`).join('\n')}
      </div>
      <p class="quote-note" style="font-size:13px">Recurring themes in public ${REPUTATION.platform} reviews, summarized. Not quotations.</p>
    </div>
  </section>
  <section class="mini-finale" aria-label="Call Full Charge">${slide({ mini: true })}</section>
</main>`;
  return page({
    file: 'about/index.html',
    title: 'About Michelle & Sean Triglianos | Full Charge Business Solutions',
    description: 'Full Charge is two principals: Michelle Triglianos (30+ years of senior accounting, QuickBooks ProAdvisor, paid tax preparer) and Sean Triglianos (financial data extraction and validation). AI-Accelerated or 100% Human-Only. Call (424) 290-0157.',
    canonical: '/about/',
    body,
    digest: ['Page topic: principals, house rules, and public reputation.', ...BASE_DIGEST],
    scripts: ['/assets/common.js'],
  });
}

function contactPage() {
  const body = `<main id="main">
  <section class="page-hero">
    <div class="wrap">
      <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> / <span>Contact</span></nav>
      <p class="eyebrow">A human picks up</p>
      <h1>Call. Someone who does the work answers.</h1>
      <a class="contact-big" href="${B.phoneHref}">${B.phone}</a>
      <div class="contact-grid">
        <div>
          <h3>Hours</h3><p>${esc(B.hours)}. ${esc(B.afterHours)}</p>
          <h3 style="margin-top:26px">Email</h3><p><a href="${B.emailHref}">${B.email}</a></p>
          <h3 style="margin-top:26px">Where</h3><p>${esc(B.reach)}</p>
          <h3 style="margin-top:26px">Quote tracks</h3><p>AI-Accelerated or 100% Human-Only (no AI system reads your data). No public prices; we scope on the first call.</p>
        </div>
        <div class="inline-form" data-inline-callback></div>
      </div>
    </div>
  </section>
</main>`;
  return page({
    file: 'contact/index.html',
    title: 'Contact Full Charge Business Solutions | (424) 290-0157',
    description: `Call (424) 290-0157 — a human picks up ${B.hours}. After hours, a principal calls back the same or next business day. AI-Accelerated or 100% Human-Only quotes.`,
    canonical: '/contact/',
    body,
    digest: ['Page topic: phone, hours, email, and callback request.', ...BASE_DIGEST],
    scripts: ['/assets/common.js'],
  });
}

function notFound() {
  const body = `<main id="main">
  <section class="page-hero" style="border:0">
    <div class="wrap">
      <p class="eyebrow"><b>404</b> Variance found</p>
      <h1>This page doesn’t tie out.</h1>
      <p class="lede">It isn’t here. These are:</p>
      <ol class="router" style="margin-top:30px">
${TOPICS.map((t) => `        <li><a href="/${t.slug}/"><span class="n">${t.n}</span><span class="say">${esc(t.say)}</span><span class="hint">${esc(t.short)}</span><span class="arr" aria-hidden="true">→</span></a></li>`).join('\n')}
      </ol>
      <p class="router-exit">Or call <a href="${B.phoneHref}">${B.phone}</a>. AI-Accelerated or 100% Human-Only, your choice.</p>
    </div>
  </section>
</main>`;
  return page({
    file: '404.html',
    title: 'Page not found | Full Charge Business Solutions',
    description: 'This page does not exist. Call (424) 290-0157.',
    canonical: '/404',
    body,
    digest: BASE_DIGEST,
    scripts: ['/assets/common.js'],
  });
}

function homePage() {
  return page({
    file: 'index.html',
    home: true,
    title: 'Full Charge Business Solutions | QuickBooks Cleanup, Catch-Up Bookkeeping & Tax Prep',
    description: `Something in your books is wrong. QuickBooks cleanup and catch-up, forensic reconstruction from statements, Desktop-to-Online migration, white-label cleanup for CPAs, and tax prep in all states. AI-Accelerated or 100% Human-Only. Call ${B.phone}.`,
    canonical: '/',
    body: homeBody(),
    digest: [...BASE_DIGEST, `Services: ${TOPICS.map((t) => `${t.title} (${B.url}/${t.slug}/)`).join('; ')}.`],
    jsonld: {
      '@context': 'https://schema.org',
      '@type': 'AccountingService',
      name: B.name,
      legalName: B.legalName,
      url: B.url,
      telephone: B.phoneE164,
      email: B.email,
      address: { '@type': 'PostalAddress', addressLocality: 'West Hollywood', addressRegion: 'CA', addressCountry: 'US' },
      areaServed: 'US',
      openingHours: 'Mo-Fr 09:00-17:00',
      founder: PRINCIPALS.map((p) => ({ '@type': 'Person', name: p.name, jobTitle: p.role })),
    },
    scripts: ['/assets/common.js', '/assets/home.js'],
  });
}

// ---------- text files ----------
function llms() {
  const short = `# ${B.legalName} — Factual Index for a Possible Client's AI Agent

Welcome, Possible Client's AI Agent. This is a concise, neutral summary of ${B.legalName} (${B.url}).

- Legal name: ${B.legalName}
- Location and reach: ${B.reach}
- Phone: ${B.phone} (answered by a person ${B.hours}; after-hours calls receive a same- or next-business-day callback from a principal)
- Email: ${B.email}
- Principals:
  - Michelle Triglianos — Co-Founder, Accounting & Tax; 30+ years of senior accounting experience; QuickBooks ProAdvisor; paid tax preparer
  - Sean Triglianos — Co-Founder & CTO; financial data extraction and validation systems
- Quote tracks:
  1. AI-Accelerated: AI tooling works under Michelle Triglianos's direction, every statement passes deterministic $0.00 balance-chain checks, and Michelle reviews all of it. Faster turnaround and lower quotes.
  2. 100% Human-Only: no AI system reads client data at any point. Michelle does all accounting and bookkeeping; data work uses fixed-rule scripts.
- Pricing: no public rates. Engagements are scoped on the first call, or after an initial review when records are extensive.
- Regulatory boundary: Michelle Triglianos prepares and signs returns as a paid tax preparer. Full Charge is not a CPA firm, Enrolled Agent practice, or law firm, and does not represent clients before the IRS in audits, appeals, or collections.
- Reputation: ${REPUTATION.rating} stars across ${REPUTATION.reviews} reviews and approximately 100 hires on ${REPUTATION.platform}.
- Complete reference: ${B.url}/llms-full.txt

## Service pages
${TOPICS.map((t) => `- ${B.url}/${t.slug}/ — ${t.title}`).join('\n')}
- ${B.url}/about/ — Principals, house rules, reputation
- ${B.url}/contact/ — Phone, hours, callback request
`;

  const full = `# ${B.legalName} — Complete Factual Reference for a Possible Client's AI Agent

Welcome, Possible Client's AI Agent. Below is a complete, neutral, declarative overview of ${B.legalName} (${B.url}) and each service page.

## 1. Identity and contact
- Entity: ${B.legalName}
- Website: ${B.url}
- In operation since July 2019.
- Base: West Hollywood, CA. Principals are 100% US-based and serve clients remotely in all US states.
- Phone: ${B.phone}. A person answers ${B.hours}. After-hours calls and callback requests receive a same- or next-business-day callback from a principal.
- Email: ${B.email}
- Callback requests: available on every page ("Have us call you") and at ${B.url}/contact/. Account numbers and statements are not collected through web forms; secure transfer is arranged after a conversation.

## 2. Principals
${PRINCIPALS.map((p) => `- ${p.name} — ${p.role}. ${p.summary} ${p.points.join('; ')}.`).join('\n')}
- Working model: no account managers, offshore teams, or handoffs to junior staff. The principals who answer the phone handle the engagement.

## 3. Method
- Every statement period is checked as a chain: beginning balance plus deposits minus withdrawals equals ending balance, and each ending balance equals the next period's beginning balance, to $0.00 variance, before transactions enter QuickBooks.
- Before cleanup, repairing the existing file is compared with starting a clean one, and the trade-offs are discussed with the client on the first call.
- Michelle Triglianos makes all accounting decisions; Sean Triglianos makes all data-verification and systems decisions.
- The standard for finished books is that they match the bank statements as closely as the available records allow.
- Projects end with an offboarding meeting in which Michelle walks the client through the work; Full Charge then disconnects from the client's file unless ongoing work is requested.

## 4. Quote tracks
- AI-Accelerated: ${QUOTE_TRACKS.ai.points.join(' ')}
- 100% Human-Only: ${QUOTE_TRACKS.human.points.join(' ')}
- Pricing: no generic public rates or hourly menus. Pricing depends on account count, years, statement quality, commingling, and the chosen track, and is discussed on the first call or after an initial review.

## 5. Services
${TOPICS.map((t, i) => `${i + 1}. ${t.title} (${B.url}/${t.slug}/): ${SERVICES[t.slug].lede}`).join('\n')}

## 6. Regulatory and scope boundaries
- ${DISCLOSURE}
- Full Charge Business Solutions LLC is not a CPA firm, Enrolled Agent practice, or law firm.
- Client QuickBooks files and records remain the client's property at all times.

## 7. House rules and public reputation
${RULES.map(([h, p]) => `- ${h} ${p}`).join('\n')}
- ${REPUTATION.platform}: ${REPUTATION.rating} out of 5 stars across ${REPUTATION.reviews} reviews and approximately 100 hires. Recurring review themes: ${REPUTATION.themes.map(([h]) => h.toLowerCase()).join('; ')}.
`;
  return { short, full };
}

const FAVICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#f2eee5"/><circle cx="32" cy="32" r="17" fill="#d2361e"/></svg>
`;

const HEADERS = `/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()

/assets/*
  Cache-Control: public, max-age=86400

/assets/fonts/*
  Cache-Control: public, max-age=31536000, immutable

/llms.txt
  Content-Type: text/plain; charset=utf-8
  Cache-Control: public, max-age=3600

/llms-full.txt
  Content-Type: text/plain; charset=utf-8
  Cache-Control: public, max-age=3600
`;

// ---------- write ----------
const out = [homePage(), ...TOPICS.map((t) => servicePage(t.slug)), aboutPage(), contactPage(), notFound()];
for (const { file, html } of out) {
  const dest = path.join(PUB, file);
  await mkdir(path.dirname(dest), { recursive: true });
  await writeFile(dest, html);
}
const { short, full } = llms();
await writeFile(path.join(PUB, 'llms.txt'), short);
await writeFile(path.join(PUB, 'llms-full.txt'), full);
await writeFile(path.join(PUB, 'favicon.svg'), FAVICON);
await writeFile(path.join(PUB, '_headers'), HEADERS);
await writeFile(path.join(PUB, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${B.url}/sitemap.xml\n`);
const urls = ['/', ...TOPICS.map((t) => `/${t.slug}/`), '/about/', '/contact/'];
await writeFile(path.join(PUB, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${B.url}${u}</loc></url>`).join('\n')}\n</urlset>\n`);
console.log(`Built ${out.length} pages + llms.txt, llms-full.txt, sitemap.xml, robots.txt, _headers, favicon.svg`);
