// ReidTravel's travel-agent relay. OpenAI refuses requests from a web page that carry a real key, so the
// app sends Ask's questions here with a passcode instead, and this Worker adds the OpenAI key on the way.
// The key and the passcode live only in this Worker's secrets (OPENAI_API_KEY, PASSCODE), set with
// `npx wrangler secret put`. Nothing is logged or stored: each request is passed straight through.
// It also serves the trip's booking details (check-in times, seats, notes) to the app, behind the same
// passcode. They live only in this Worker's KV store (binding TRIP, key "details"), never in the repo.

const SITE = 'https://caseofbase.github.io';
const LOCAL = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/; // for trying the app on a computer
const MODEL = 'gpt-6-luna'; // the cheapest model; anything else is refused
const MAX_OUT = 16000;
const MAX_CHARS = 4 << 20;
const TOOL_TYPES = new Set(['function', 'web_search']);

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    const cors = origin === SITE || LOCAL.test(origin) ? {
      'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-Passcode', 'Access-Control-Max-Age': '86400', Vary: 'Origin',
    } : { Vary: 'Origin' };
    const fail = (status, code, message) => Response.json({ error: { code, message } }, { status, headers: { ...cors, 'Cache-Control': 'no-store' } });

    const path = new URL(req.url).pathname;
    if (path !== '/v1/responses' && path !== '/v1/trip') return fail(404, 'not_found', 'Not found');
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (!env.PASSCODE) return fail(500, 'not_set_up', 'The relay is missing its passcode');
    if (!(await same(req.headers.get('X-Passcode') || '', env.PASSCODE))) return fail(401, 'bad_passcode', 'Wrong passcode');

    if (path === '/v1/trip') {
      if (req.method !== 'GET') return fail(405, 'method_not_allowed', 'Use GET');
      const details = await env.TRIP?.get('details');
      if (!details) return fail(404, 'no_details', 'No booking details stored yet');
      return new Response(details, { headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
    }

    if (req.method !== 'POST') return fail(405, 'method_not_allowed', 'Use POST');
    if (!env.OPENAI_API_KEY) return fail(500, 'not_set_up', 'The relay is missing its OpenAI key');

    const text = await req.text();
    if (text.length > MAX_CHARS) return fail(413, 'too_large', 'This conversation is too long. Start a new chat.');
    let body; try { body = JSON.parse(text); } catch { return fail(400, 'bad_json', 'Not JSON'); }
    // Only the cheap model, only the app's own kinds of tools, a cap on answer length, and nothing kept at OpenAI.
    if (body?.model !== MODEL) return fail(400, 'model_not_allowed', `Only ${MODEL} is allowed`);
    if (!Array.isArray(body.tools ?? []) || (body.tools ?? []).some(t => !TOOL_TYPES.has(t?.type))) return fail(400, 'tool_not_allowed', 'Only function and web search tools are allowed');
    for (const k of ['service_tier', 'background', 'previous_response_id', 'conversation', 'prompt']) delete body[k];
    body.store = false;
    body.max_output_tokens = Math.min(Math.max(+body.max_output_tokens || MAX_OUT, 1), MAX_OUT);

    const r = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.OPENAI_API_KEY}` },
      body: JSON.stringify(body),
    });
    return new Response(r.body, { status: r.status, headers: { ...cors, 'Content-Type': r.headers.get('Content-Type') || 'application/json', 'Cache-Control': 'no-store' } });
  },
};

// Checks the passcode without revealing how much of it matched: hash both, then compare in constant time.
async function same(a, b) {
  const enc = new TextEncoder();
  const [x, y] = await Promise.all([a, b].map(s => crypto.subtle.digest('SHA-256', enc.encode(s))));
  return crypto.subtle.timingSafeEqual(x, y);
}
