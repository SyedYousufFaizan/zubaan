import { createClient } from '@libsql/client/web';
import { api } from './api.mjs';
import { tursoStore } from './turso.mjs';

const url = process.env.TURSO_DATABASE_URL;
const authToken = process.env.TURSO_AUTH_TOKEN;
const store = url && authToken ? tursoStore(createClient({ url, authToken })) : null;

export default {
  async fetch(request) {
    const path = new URL(request.url).pathname;
    if (path !== '/api/voice' && !store) {
      return Response.json({ error: 'unavailable' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
    }
    return api(request, store, process.env);
  }
};
