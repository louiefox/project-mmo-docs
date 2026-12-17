const base = '/mmo/docs/';
const origin = 'https://louiefox.github.io/project-mmo-docs/';
const files = new Set(['', 'style.css', 'docs.js', 'llms-full.txt']);

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === '/mmo/docs' || url.pathname === base + 'index.html') {
      url.pathname = base;
      return Response.redirect(url.href, 308);
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
    }
    const path = url.pathname.slice(base.length);
    if (!url.pathname.startsWith(base) || !files.has(path)) {
      return new Response('Not found', { status: 404 });
    }

    // Fetch only public assets, without forwarding game cookies or authorization.
    const page = await fetch(origin + path, { method: request.method, redirect: 'error' });
    const headers = new Headers(page.headers);
    headers.delete('Set-Cookie');
    headers.set('Cache-Control', page.ok ? 'public, max-age=60' : 'no-store');
    return new Response(page.body, { status: page.status, headers });
  }
};
