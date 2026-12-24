// The visitor count: views and entries add up per day, bots and odd paths are not counted. Run: npm test
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startThrowaway } from './helpers/throwaway.mjs';

let t;
const UA = 'Mozilla/5.0 (Windows NT 10.0) Chrome/140';
const hit = async (body, ua = UA) => { const r = await fetch(`${t.baseUrl}/api/public/visit`, { method: 'POST', headers: { 'content-type': 'application/json', 'user-agent': ua, 'x-vercel-ip-country': 'GB' }, body: JSON.stringify(body) }); await r.text(); return r; };
const today = new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
const read = async (d) => (await fetch(`${t.baseUrl}/api/public/visits/${d}`)).json();
before(async () => { t = await startThrowaway(); });
after(async () => { await (t.stop ?? t.close)?.call(t); });

test('counts visits and pages, not bots, not odd paths', async () => {
    assert.deepEqual(await read(today), { day: today, visits: null, views: null });
    assert.equal((await hit({ path: '/', entry: true })).status, 204);
    assert.equal((await hit({ path: '/products' })).status, 204);
    await hit({ path: '/', entry: true });
    await hit({ path: '/', entry: true }, 'Googlebot/2.1');
    assert.equal((await hit({ path: '/x?email=a@b.c' })).status, 400);
    assert.deepEqual(await read(today), { day: today, visits: 2, views: 3 });
    const odd = await fetch(`${t.baseUrl}/api/public/visits/today`); await odd.text();
    assert.equal(odd.status, 404);
});
