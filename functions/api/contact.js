// Cloudflare Pages Function: POST /api/contact
// Env vars (set in the Pages project settings): APPS_SCRIPT_URL, FORM_SECRET
import { clean, forward } from '../_lib/contact.js';

const json = (status, obj) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

export async function onRequestPost({ request, env }) {
  let input;
  try {
    input = await request.json();
  } catch {
    return json(400, { ok: false, error: 'bad_request' });
  }
  const { lead, spam, error } = clean(input);
  if (spam) return json(200, { ok: true });
  if (error) return json(400, { ok: false, error });
  try {
    await forward(lead, { url: env.APPS_SCRIPT_URL, secret: env.FORM_SECRET });
    return json(200, { ok: true });
  } catch (e) {
    console.error(String(e));
    return json(502, { ok: false, error: 'delivery_failed' });
  }
}
