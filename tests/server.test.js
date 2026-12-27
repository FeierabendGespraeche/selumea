import test from 'node:test';
import assert from 'node:assert/strict';
import { lesen, zahl, erlaubt, eintraege } from '../server/seite.js';
import server from '../server/index.js';

const ld = o => `<html><head><script type="application/ld+json">${JSON.stringify(o)}</script></head></html>`;
const matte = (preis, mehr = {}) => ld({ '@context': 'https://schema.org', '@type': 'Product', name: 'Hängematte Sorrento &amp; Gurte', image: ['/img/matte.jpg'], brand: { name: 'Siesta' }, description: 'Aus Baumwolle, 200 cm', aggregateRating: { ratingValue: '4,4', reviewCount: 12 }, offers: { '@type': 'Offer', price: preis, priceCurrency: 'EUR', availability: 'https://schema.org/InStock', ...mehr } });

test('Preise in allen üblichen Schreibweisen', () => {
  for (const [a, b] of [['1.299,00 €', 1299], ['1,299.00', 1299], ['23,99', 23.99], ['1.299.000', 1299000], ['49.9', 49.9], [15, 15], ['EUR 1,299', 1299], ['0,999', 0.999], ['gratis', null], ['', null]]) assert.equal(zahl(a), b, String(a));
});

test('nur öffentliche Adressen werden geöffnet', () => {
  for (const u of ['http://shop.at/a', 'https://127.0.0.1/', 'https://[::1]/', 'https://localhost/', 'https://a.internal/', 'https://shop.at:8443/', 'https://x@shop.at/', 'file:///etc/passwd', 'https://2130706433/']) assert.equal(erlaubt(u), null, u);
  assert.ok(erlaubt('https://www.hornbach.at/p/1'));
});

test('liest Name, Preis, Bild und Bewertung von der Produktseite', () => {
  const p = lesen(matte('23.99'), 'https://shop.at/p/1');
  assert.deepEqual([p.name, p.preis, p.waehrung, p.bild, p.marke, p.sterne, p.lager], ['Hängematte Sorrento & Gurte', 23.99, 'EUR', 'https://shop.at/img/matte.jpg', 'Siesta', 4.4, true]);
});

test('Varianten, Versand, ausverkauft und Seiten ohne Produkt', () => {
  const v = lesen(ld({ '@graph': [{ '@type': 'ProductGroup', name: 'Matte', hasVariant: [{ '@type': 'Product', name: 'Matte rot', image: 'https://c.at/rot.jpg', offers: { price: 30, priceCurrency: 'EUR', url: 'https://c.at/rot' } }, { '@type': 'Product', name: 'Matte blau', image: 'https://c.at/blau.jpg', offers: { price: 35, priceCurrency: 'EUR', url: 'https://c.at/blau' } }] }] }), 'https://c.at/blau');
  assert.deepEqual([v.name, v.preis, v.bild], ['Matte blau', 35, 'https://c.at/blau.jpg']);
  const s = lesen(matte('20', { shippingDetails: { shippingDestination: { addressCountry: 'AT' }, shippingRate: { value: 4.9 }, deliveryTime: { handlingTime: { maxValue: 1 }, transitTime: { maxValue: 3 } } } }), 'https://shop.at/p/1');
  assert.deepEqual([s.versand, s.tage], [4.9, 4]);
  assert.equal(lesen(matte('20', { availability: 'OutOfStock' }), 'https://shop.at/p/1').lager, false);
  assert.equal(lesen('<title>Startseite</title><meta property="og:title" content="Shop">', 'https://shop.at/'), null);
  const m = lesen('<meta content="Matte" property="og:title"><meta property="og:image" content="//cdn.at/m.jpg"><meta property="product:price:amount" content="19,90"><meta property="product:price:currency" content="eur">', 'https://shop.at/m');
  assert.deepEqual([m.preis, m.waehrung, m.bild], [19.9, 'EUR', 'https://cdn.at/m.jpg']);
  assert.deepEqual(eintraege(ld({ '@type': 'ItemList', itemListElement: [{ url: '/p/1' }, { item: { url: 'https://shop.at/p/2' } }, { url: 'https://fremd.com/x' }] }), 'https://shop.at/liste'), ['https://shop.at/p/1', 'https://shop.at/p/2']);
});

const env = { SERPER_API_KEY: 'geheim', ANTHROPIC_API_KEY: 'geheim2', ASSETS: { fetch: () => new Response('seite') } };
const html = t => new Response(t, { headers: { 'content-type': 'text/html; charset=utf-8' } });
const json = x => new Response(JSON.stringify(x), { headers: { 'content-type': 'application/json' } });
const lauf = async (pfad, d, kopf = {}) => { const W = []; const r = await server.fetch(new Request('https://selumea.test' + pfad, d ? { method: 'POST', body: JSON.stringify(d), headers: kopf } : { headers: kopf }), env, { waitUntil: p => W.push(p) }); return [r, W]; };

test('ganze Suche: nur geprüfte Angebote, richtiger Preis und richtiges Bild', async () => {
  const echt = globalThis.fetch, offen = [];
  globalThis.fetch = async (u, o) => {
    u = String(u); offen.push(u);
    if (u.includes('serper.dev/places')) return json({ places: [{ title: 'Hornbach Wien', address: 'Wien 21', website: 'https://www.hornbach.at/' }] });
    if (u.includes('serper.dev')) { const q = JSON.parse(o.body).q; return json({ organic: q.includes('amazon') ? [{ title: 'Hängematte XL : Amazon.de: Garten', link: 'https://www.amazon.de/dp/B012345678' }] : q.includes('aliexpress') ? [] : [{ link: 'https://www.hornbach.at/p/1' }, { link: 'https://shop.de/alt' }, { link: 'https://shop.de/weg' }, { link: 'https://shop.de/kissen' }, { link: 'https://laden.ch/liste' }, { link: 'https://www.youtube.com/watch' }] }); }
    if (u.includes('ecb.europa.eu')) return new Response("<Cube currency='CHF' rate='0.95'/>");
    if (u === 'https://www.hornbach.at/p/1') return html(matte('23.99'));
    if (u === 'https://shop.de/alt') return new Response(null, { status: 301, headers: { location: '/neu' } });
    if (u === 'https://shop.de/neu') return html(matte('19.50'));
    if (u === 'https://shop.de/weg') return new Response('weg', { status: 404 });
    if (u === 'https://shop.de/kissen') return html(matte('9').replace(/Hängematte|Baumwolle/g, 'Kissen'));
    if (u === 'https://laden.ch/liste') return html(ld({ '@type': 'ItemList', itemListElement: [{ url: '/p/7' }] }));
    if (u === 'https://laden.ch/p/7') return html(matte('95').replace('"EUR"', '"CHF"'));
    if (u === 'https://shop.at/x' || u.endsWith('/img/matte.jpg')) return new Response(new Uint8Array([1, 2, 3]), { headers: { 'content-type': 'image/jpeg' } });
    throw new Error('unerwartet ' + u);
  };
  try {
    const [r, W] = await lauf('/api/angebote', { suche: 'Hängematte', begriffe: ['Hammock'], merkmale: ['Baumwolle', 'mit Moskitonetz'], marken: [], ort: 'Wien', land: 'AT' });
    const Z = (await r.text()).trim().split('\n').map(x => JSON.parse(x)); await Promise.all(W);
    assert.equal(Z.at(-1).typ, 'ende');
    const A = Object.fromEntries(Z.filter(x => x.typ === 'angebot').map(x => [x.url, x]));
    assert.deepEqual(Object.keys(A).sort(), ['https://laden.ch/p/7', 'https://shop.de/neu', 'https://www.amazon.de/dp/B012345678', 'https://www.hornbach.at/p/1']);
    const h = A['https://www.hornbach.at/p/1'];
    assert.deepEqual([h.gruppe, h.haendler, h.preis_eur, h.geprueft, h.merkmale], ['eck', 'Hornbach Wien', 23.99, true, ['Baumwolle']]);
    assert.equal(A['https://laden.ch/p/7'].preis_eur, 100);
    assert.deepEqual([A['https://www.amazon.de/dp/B012345678'].preis_eur, A['https://www.amazon.de/dp/B012345678'].geprueft], [null, false]);
    assert.ok(!offen.some(u => /amazon\.de\/dp|youtube/.test(u)), 'Amazon und YouTube dürfen nicht geöffnet werden');
    const [b] = await lauf(h.bild); assert.deepEqual([b.status, b.headers.get('content-type')], [200, 'image/jpeg']);
    const [f] = await lauf('/api/bild?u=https%3A%2F%2Fshop.at%2Fx&s=falsch'); assert.equal(f.status, 403);
  } finally { globalThis.fetch = echt; }
});

test('Schutz: fremde Seiten, fehlende Schlüssel, Aufträge an Claude', async () => {
  assert.equal((await lauf('/api/angebote', { suche: 'x' }, { origin: 'https://fremd.com' }))[0].status, 403);
  assert.equal((await lauf('/api/denken', { art: 'constructor', daten: {} }))[0].status, 400);
  const r = await server.fetch(new Request('https://selumea.test/api/status'), {}, {}); assert.deepEqual(await r.json(), { ok: true, denken: false, suche: false });
  const echt = globalThis.fetch; let auftrag; const sse = (...x) => new Response(x.map(y => 'data: ' + JSON.stringify(y) + '\n\n').join('') + 'data: [DONE]\n\n'), d = { art: 'verstehen', daten: { text: 'Liegemöglichkeit zum Aufspannen', ort: 'Wien', heute: 'heute', marken: ['Bosch'] } };
  globalThis.fetch = async (u, o) => { auftrag = JSON.parse(o.body); return sse({ type: 'message_start' }, { type: 'content_block_delta', delta: { type: 'text_delta', text: '{"art":"produkt",' } }, { type: 'content_block_delta', delta: { type: 'text_delta', text: '"suche":"Hängematte"}' } }); };
  try { const [a] = await lauf('/api/denken', d); assert.equal(JSON.parse(await a.text()).suche, 'Hängematte'); assert.match(auftrag.messages[0].content, /Liegemöglichkeit zum Aufspannen/); assert.ok(auftrag.stream && !JSON.stringify(auftrag).includes('geheim')); } finally { globalThis.fetch = echt; }
  /* Ohne Schlüssel von Anthropic denkt das Modell von Cloudflare */
  const ohne = { AI: { run: async (m, o) => { auftrag = o; return sse({ choices: [{ delta: { reasoning_content: 'hm' } }] }, { choices: [{ delta: { content: '{"suche":' } }] }, { choices: [{ delta: { content: '"Hängematte"}' } }] }).body; } } };
  assert.deepEqual(await (await server.fetch(new Request('https://selumea.test/api/status'), ohne, {})).json(), { ok: true, denken: true, suche: false });
  const a = await server.fetch(new Request('https://selumea.test/api/denken', { method: 'POST', body: JSON.stringify(d) }), ohne, {}); assert.equal(JSON.parse(await a.text()).suche, 'Hängematte');
  const voll = await server.fetch(new Request('https://selumea.test/api/denken', { method: 'POST', body: JSON.stringify(d) }), { AI: { run: async () => { throw new Error('3036: neurons used up'); } } }, {}); assert.equal((await voll.json()).fehler, 'rate_limited');
});
