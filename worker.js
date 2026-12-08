// Proxy para Cloudflare Workers. Navegadores não conseguem chamar as APIs do Roblox/Rolimon's
// diretamente (bloqueio CORS), então o index.html chama este proxy.
// Uso: https://SEU-WORKER.workers.dev/users.roblox.com/v1/users/1
const ALLOWED = new Set(['users.roblox.com', 'friends.roblox.com', 'thumbnails.roblox.com',
  'inventory.roblox.com', 'api.rolimons.com']);
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET,POST,OPTIONS',
  'access-control-allow-headers': 'content-type', 'access-control-expose-headers': 'retry-after' };

export default {
  async fetch(req) {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    const url = new URL(req.url);
    const m = url.pathname.match(/^\/([^/]+)(\/.*)?$/);
    if (!m || !ALLOWED.has(m[1]))
      return new Response(JSON.stringify({ error: 'host não permitido' }), { status: 403, headers: { ...CORS, 'content-type': 'application/json' } });
    if (req.method !== 'GET' && req.method !== 'POST')
      return new Response('método não permitido', { status: 405, headers: CORS });
    const target = `https://${m[1]}${m[2] || '/'}${url.search}`;
    const init = { method: req.method, headers: { accept: 'application/json', 'user-agent': 'Mozilla/5.0 (compatible; RareFinder/1.0)' } };
    if (req.method === 'POST') { init.body = await req.text(); init.headers['content-type'] = 'application/json'; }
    const r = await fetch(target, init);
    const h = new Headers(CORS);
    h.set('content-type', r.headers.get('content-type') || 'application/json');
    if (r.headers.get('retry-after')) h.set('retry-after', r.headers.get('retry-after'));
    return new Response(r.body, { status: r.status, headers: h });
  }
};
