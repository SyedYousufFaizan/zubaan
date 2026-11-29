const shellPath = /^\/(?:ux12v31(?:\/(?:worker|employer|caseworker|query-operator))?\/?)?$/;

export default {
  async fetch(request, env) {
    const route = new URL(request.url);
    if (route.pathname.startsWith('/api/')) return api(request, d1Store(env.DB), env);
    const path = shellPath.test(route.pathname) ? '/index.html' : route.pathname;
    const item = Object.hasOwn(publicAssets, path) ? publicAssets[path] : null;
    if (!item) return new Response('Zubaan — 404', { status: 404 });
    const [type, content, binary] = item;
    const data = binary ? Uint8Array.from(atob(content), character => character.charCodeAt(0)) : content;
    const headers = { 'Content-Type': type, 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff' };
    const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.get('Range') ?? '');
    if (type.startsWith('audio/')) {
      headers['Accept-Ranges'] = 'bytes';
      headers['Cache-Control'] = 'public, max-age=3600';
      if (range) {
        const start = Number(range[1]);
        const end = Math.min(range[2] ? Number(range[2]) : data.length - 1, data.length - 1);
        if (start > end) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${data.length}` } });
        return new Response(data.slice(start, end + 1), { status: 206, headers: { ...headers, 'Content-Range': `bytes ${start}-${end}/${data.length}` } });
      }
    }
    return new Response(request.method === 'HEAD' ? null : data, { headers });
  }
};
