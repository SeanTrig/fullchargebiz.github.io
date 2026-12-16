# Full Charge Business Solutions — "The Last Boring Accounting Website"

Static site for Cloudflare Pages (`fullcharge.biz`). Real HTML text on every page; the WebGL is
decoration that loads after the intro and never holds content hostage.

## What happens on the home page

1. **The disguise.** A believable, slightly dull accounting-template homepage. Scroll is locked.
   The phone number in the top bar is live the whole time.
2. **The hijack (~2.6 s in).** Everything backspaces: first the paragraph they're reading, then the
   headline, buttons, cards, nav. Only the phone number survives.
3. **The punchline.** Typed in Unbounded at its final size and position, at human cadence:
   *No one visits accounting websites for fun.* (hold) *Something in your books is wrong.*
4. **"I can fix it."** A selection box grabs the headline; only colour and background change.
   The header slides in, "Tell us which part." types itself, and ten visitor statements appear.
   A sticky fork at the bottom offers the choice: pick a line, or scroll to see how we work.
5. **The story.** A pinned stage (WebGL + one card). Native scrolling picks one of twelve stops;
   each stop's animation then plays out on its own clock, so nothing scrubs and the card never
   moves while you read. One field of ~17,500 shapes (about 6,400 on phones), computed on the
   GPU, and one warm light: a dark storm → it stops and warms → the warmth gathers into a
   light that lifts the cloud and leads the shapes down into ruled pages → the light rakes
   across and everything wrong shows red → it visits each problem and puts it right → it brings
   two pieces up to the viewer → they go back, daylight comes up and the pages bind into a book
   → the upper pages take flight to show what clean books are for (matching the record,
   invoices out and money in, reports, ready for whoever asks) → the book closes in front of
   the viewer. A "Watch" button plays the stops in order by scrolling the page, holds on each
   card, and pauses the moment the visitor scrolls.
6. Quote tracks (drag the line), principals, Thumbtack record, house rules, and the
   **"Any questions?"** slide, which types the phone number and then tilts one degree.

The intro plays once per browser (a `fc-intro-seen` flag in localStorage). After that the page
opens on the questions, with a small **See It Again** button above "visits" that replays it
(`?again`). Skips: the small **Skip** button (visible from the first frame; it brightens if they
try to scroll), **Esc**, or any nav item in the disguise. Never played for
`prefers-reduced-motion`, deep links (`#…`), or `?nointro`. Reduced motion or no WebGL2 →
the story renders as plain text.

## Commands

```bash
npm install          # three + esbuild (dev only; nothing is fetched at runtime)
npm run build        # regenerate every page + llms files from src/, then bundle the WebGL
npm run serve        # http://127.0.0.1:4332 with a local /api/contact
npm run serve:lan    # same, reachable from a phone on your network
npm run verify       # files, compliance scan, agent digests, links, routes, contact endpoint
```

Run `npm run build && npm run verify` before every deploy, then commit `public/`.

## Where to edit

| What | File |
|---|---|
| Every fact and every line of copy: phone, hours, principals, quote tracks, the ten router lines, the twelve story stops (title and one line each), service pages, Thumbtack themes, house rules | `src/content.mjs` |
| Page templates, llms.txt / llms-full.txt, sitemap, headers | `scripts/build.mjs` |
| Intro timing (settle, holds, typing cadence) | `public/assets/home.js` → `runIntro()` |
| Story scene (shaders, camera path, tween speed; add `?nointro&fcdebug` and call `__fcWorld.setTarget(t, {instant:true})` in the console to jump to any point) | `src/world/world.js` → bundled to `public/assets/world.js` |
| Beat scroll distance (`--beat-h`) | `public/assets/site.css` → `.story` |
| Styles (disguise template + brand) | `public/assets/site.css` |

Verbatim client quotes: `REPUTATION.verbatimQuotes` in `src/content.mjs` is intentionally empty.

## Cloudflare Pages

- Framework preset: None · Build command: *(blank)* · Output directory: `public`
- `functions/api/contact.js` is picked up automatically (callback form → Google Apps Script →
  sheet + email). Set `APPS_SCRIPT_URL` and `FORM_SECRET` in Pages environment variables.
- Without those vars, the live form returns an error and tells the visitor to call or email.

## Guardrails enforced by `npm run verify`

No PMB address, no CTEC/licensed/certified/IRS-representation claims, no client names or case
stats, no public prices (only `$0.00`), regulatory disclosure on every page (and in-body on Tax and
Audit/Lender pages), neutral non-imperative agent digest on every page, no external CDNs.

## Fonts

Self-hosted, SIL Open Font License (licenses in `public/assets/fonts/`): Unbounded (display),
Geist (text), Geist Mono (numbers and labels), Inter (the disguise template only).
