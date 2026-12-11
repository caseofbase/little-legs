// Talks to OpenAI's Responses API through your own relay on Cloudflare (worker/ in this repo). OpenAI
// refuses requests from a web page that carry a key, so the relay holds the key and the phone holds only
// a passcode for the relay. One streaming request and a small reader for the server-sent events, so
// there is no SDK to download. If you fork this, point AI_URL at your own relay.
export const RELAY = 'https://reidtravel-ask.reidtravel.workers.dev';
export const AI_URL = RELAY + '/v1/responses';

// The trip's booking details (check-in times, seats, notes), kept on the relay behind the same passcode.
// Throws an Error with .status (401 means the passcode is wrong).
export async function getDetails({ passcode, fetchFn = fetch }) {
  const r = await fetchFn(RELAY + '/v1/trip', { headers: { 'X-Passcode': passcode }, cache: 'no-store' });
  if (!r.ok) throw Object.assign(new Error(`The relay returned ${r.status}`), { status: r.status });
  return r.json();
}

// Sends one request and streams it. onEvent sees every event (text deltas, new output items).
// Resolves with the finished response object; throws an Error with .status/.code on failure.
export async function respond({ passcode, body, signal, onEvent, url = AI_URL, fetchFn = fetch }) {
  const r = await fetchFn(url, {
    method: 'POST', signal,
    headers: { 'Content-Type': 'application/json', 'X-Passcode': passcode },
    body: JSON.stringify({ ...body, stream: true }),
  });
  if (!r.ok) {
    let j = null; try { j = await r.json(); } catch { /* not JSON */ }
    throw Object.assign(new Error(j?.error?.message || `OpenAI returned ${r.status}`), { status: r.status, code: j?.error?.code || j?.error?.type });
  }
  let final = null;
  const handle = chunk => {
    const data = chunk.split('\n').map(l => l.replace(/\r$/, '')).filter(l => l.startsWith('data:')).map(l => l.slice(5).replace(/^ /, '')).join('\n');
    if (!data || data === '[DONE]') return;
    let ev; try { ev = JSON.parse(data); } catch { return; }
    if (ev.type === 'error') throw Object.assign(new Error(ev.message || ev.error?.message || 'OpenAI reported an error'), { code: ev.code || ev.error?.code });
    if (ev.type === 'response.failed') throw Object.assign(new Error(ev.response?.error?.message || 'OpenAI couldn’t finish that answer'), { code: ev.response?.error?.code });
    if (ev.type === 'response.completed' || ev.type === 'response.incomplete') final = ev.response;
    onEvent?.(ev);
  };
  const rd = r.body.getReader(), dec = new TextDecoder();
  let buf = '';
  for (;;) {
    const { value, done } = await rd.read();
    if (value) buf += dec.decode(value, { stream: true });
    let i; while ((i = buf.indexOf('\n\n')) >= 0) { handle(buf.slice(0, i)); buf = buf.slice(i + 2); }
    if (done) { buf += dec.decode(); if (buf.trim()) handle(buf); break; }
  }
  if (!final) throw new Error('The connection closed before the answer finished.');
  return final;
}
