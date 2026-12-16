// Shared contact-form handling for the Cloudflare Pages Function (production)
// and scripts/serve.mjs (local review). Same validation, same payload, same destination.

const LIMITS = {
  name: 120,
  phone: 40,
  email: 200,
  business: 160,
  need: 120,
  quote_track: 80,
  message: 4000,
  best_time: 120,
  page: 200,
};

export function clean(input) {
  if (!input || typeof input !== 'object') return { error: 'bad_request' };
  // Honeypot: bots fill every field. Pretend success so they don't retry.
  if (typeof input.website === 'string' && input.website.trim() !== '') return { spam: true };

  const out = {};
  for (const [key, max] of Object.entries(LIMITS)) {
    const v = typeof input[key] === 'string' ? input[key].trim() : '';
    out[key] = v.slice(0, max);
  }

  if (!out.name) return { error: 'name_required' };
  if (out.phone.replace(/\D/g, '').length < 7) return { error: 'phone_required' };
  if (out.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(out.email)) out.email = '';

  // Preserve quote_track inside message as well so 9-column Google Sheets deployments record it automatically.
  if (out.quote_track && !out.message.startsWith('[Quote preference:')) {
    const prefix = `[Quote preference: ${out.quote_track}]`;
    out.message = (out.message ? `${prefix} ${out.message}` : prefix).slice(0, LIMITS.message);
  }

  out.submitted_at = new Date().toISOString();
  return { lead: out };
}

// Forward to the Google Apps Script web app, which appends a row to the leads
// sheet and emails info@fullcharge.biz. Apps Script answers POST with a 302 to
// the result URL; fetch follows it.
export async function forward(lead, { url, secret }) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ secret, lead }),
    redirect: 'follow',
  });
  const text = await res.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    body = { ok: false, raw: text.slice(0, 200) };
  }
  if (!res.ok || !body.ok) {
    throw new Error(`apps_script_failed: ${res.status} ${JSON.stringify(body)}`);
  }
  return body;
}
