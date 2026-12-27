import '../docs/app/prompts.js';
import { holen, lesen, eintraege, erlaubt, zahl, klar } from './seite.js';

const FERN = /(^|\.)(aliexpress|temu|banggood|shein|dhgate|gearbest|lightinthebox|wish|made-in-china|alibaba)\./i;
const AMAZON = /(^|\.)amazon\./i;
const KEINSHOP = /(^|\.)(youtube|facebook|instagram|pinterest|tiktok|reddit|wikipedia|x|twitter|linkedin|google|geizhals|idealo|billiger|willhaben|kleinanzeigen|ebay|ebay-kleinanzeigen|testberichte|chip|computerbild|check24|gutefrage|quora)\.\w+/i;
const TLD = { DE: 'de', AT: 'de', CH: 'de', LI: 'de', CZ: 'de', PL: 'pl', IT: 'it', FR: 'fr', BE: 'com.be', ES: 'es', PT: 'es', NL: 'nl', SE: 'se', IE: 'ie', GB: 'co.uk', TR: 'com.tr', US: 'com', CA: 'ca', MX: 'com.mx', BR: 'com.br', JP: 'co.jp', IN: 'in', AU: 'com.au', SG: 'sg', AE: 'ae', SA: 'sa', EG: 'eg', ZA: 'co.za' };
const APPS = ['https://localhost', 'capacitor://localhost'];
const kopf = req => { const o = req.headers.get('origin'); return APPS.includes(o) ? { 'access-control-allow-origin': o, 'access-control-allow-headers': 'content-type', vary: 'origin' } : {}; };
const antwort = (req, x, status = 200) => new Response(JSON.stringify(x), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...kopf(req) } });
const text = (x, n) => typeof x === 'string' ? x.trim().slice(0, n) : '';
const texte = (x, n, l) => Array.isArray(x) ? x.map(y => text(y, l)).filter(Boolean).slice(0, n) : [];
const norm = s => String(s).toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const wurzel = h => h.replace(/^www\d?\./, '').split('.').slice(-2 - /\.(co|com)\.\w\w$/.test(h)).join('.');

export default {
  async fetch(req, env, ctx) {
    const u = new URL(req.url);
    if (!u.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: kopf(req) });
    try {
      if (u.pathname === '/api/status') return antwort(req, { ok: true, denken: !!(env.ANTHROPIC_API_KEY || env.AI), suche: !!env.SERPER_API_KEY });
      if (u.pathname === '/api/bild') return await bild(u, env, ctx, req);
      if (req.method !== 'POST') return antwort(req, { fehler: 'nicht gefunden' }, 404);
      const herkunft = req.headers.get('origin');
      if (herkunft && herkunft !== u.origin && !APPS.includes(herkunft)) return antwort(req, { fehler: 'nicht erlaubt' }, 403);
      if (env.GRENZE && !(await env.GRENZE.limit({ key: req.headers.get('cf-connecting-ip') || 'x' })).success) return antwort(req, { fehler: 'rate_limited' }, 429);
      const roh = await req.text();
      if (roh.length > 40000) return antwort(req, { fehler: 'zu lang' }, 413);
      let d; try { d = JSON.parse(roh); } catch { return antwort(req, { fehler: 'kein JSON' }, 400); }
      if (u.pathname === '/api/denken') return await denken(req, d, env);
      if (u.pathname === '/api/angebote') return angebote(req, d, env, ctx);
      return antwort(req, { fehler: 'nicht gefunden' }, 404);
    } catch (e) { console.error(e); return antwort(req, { fehler: 'upstream_error' }, 502); }
  },
};

/* Die Antwort wird durchgereicht, während sie entsteht. So kann die App schon suchen, bevor sie fertig ist.
   Mit eigenem Schlüssel denkt Claude, sonst ein offenes Modell auf Cloudflare. */
async function denken(req, { art, daten }, env) {
  if (!env.ANTHROPIC_API_KEY && !env.AI) return antwort(req, { fehler: 'not_granted' }, 503);
  if (!['verstehen', 'ding'].includes(art) || typeof daten !== 'object' || !daten) return antwort(req, { fehler: 'invalid_request' }, 400);
  daten = { ...daten, marken: texte(daten.marken, 8, 40), log: Array.isArray(daten.log) ? daten.log : [] };
  const messages = [{ role: 'user', content: globalThis.SelumeaPrompts[art](daten) }]; let strom;
  if (env.ANTHROPIC_API_KEY) {
    const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', signal: AbortSignal.any([req.signal, AbortSignal.timeout(90000)]), headers: { 'content-type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' }, body: JSON.stringify({ model: env.CLAUDE_MODELL || 'claude-haiku-5-5', max_tokens: 6000, stream: true, messages }) });
    if (!r.ok) { console.error('Claude', r.status, (await r.text()).slice(0, 300)); return antwort(req, { fehler: r.status === 429 || r.status === 529 ? 'rate_limited' : 'upstream_error' }, r.status === 429 ? 429 : 502); }
    strom = r.body;
  } else {
    try { strom = await env.AI.run(env.KI_MODELL || '@cf/google/gemma-4-26b-a4b-it', { messages, stream: true, max_tokens: 6000, chat_template_kwargs: { enable_thinking: false } }); }
    catch (e) { console.error('Workers AI', String(e).slice(0, 300)); return antwort(req, { fehler: /429|3036|neurons|capacity/i.test(String(e)) ? 'rate_limited' : 'upstream_error' }, 502); }
  }
  return new Response(strom.pipeThrough(nurText()), { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...kopf(req) } });
}

/* Holt aus dem Ereignisstrom (Claude oder Cloudflare) nur den geschriebenen Text */
export function nurText() {
  const auf = new TextDecoder(), zu = new TextEncoder(); let rest = '';
  const zeile = (z, c) => { if (!z.startsWith('data:')) return; try { const x = JSON.parse(z.slice(5)), t = x.delta?.text ?? x.choices?.[0]?.delta?.content ?? x.response; if (typeof t === 'string' && t) c.enqueue(zu.encode(t)); } catch { /* [DONE] und Leerzeilen */ } };
  return new TransformStream({ transform(b, c) { rest += auf.decode(b, { stream: true }); const Z = rest.split('\n'); rest = Z.pop(); for (const z of Z) zeile(z.trim(), c); }, flush(c) { zeile(rest.trim(), c); } });
}

async function google(env, art, q) {
  const r = await fetch('https://google.serper.dev/' + art, { method: 'POST', signal: AbortSignal.timeout(15000), headers: { 'x-api-key': env.SERPER_API_KEY, 'content-type': 'application/json' }, body: JSON.stringify({ hl: 'de', ...q }) });
  if (!r.ok) throw new Error(`Serper ${art} ${r.status}`);
  return r.json();
}

/* Wechselkurse der EZB, Euro ist 1 */
async function kurse() {
  try { const r = await fetch('https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml', { cf: { cacheTtl: 21600 }, signal: AbortSignal.timeout(6000) }), K = { EUR: 1 }; for (const m of (await r.text()).matchAll(/currency='([A-Z]{3})'\s+rate='([\d.]+)'/g)) K[m[1]] = +m[2]; return K; } catch { return { EUR: 1 }; }
}

async function siegel(env, u) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode('bild:' + env.SERPER_API_KEY), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(u)))].slice(0, 12).map(b => b.toString(16).padStart(2, '0')).join('');
}

/* Reicht nur Bilder durch, deren Adresse der Server selbst ausgegeben hat */
async function bild(u, env, ctx, req) {
  const q = u.searchParams.get('u') || '';
  if (!env.SERPER_API_KEY || u.searchParams.get('s') !== await siegel(env, q)) return antwort(req, { fehler: 'nicht erlaubt' }, 403);
  const lager = globalThis.caches?.default, alt = await lager?.match(req.url); if (alt) return alt;
  const b = await holen(q, { max: 6_000_000, art: /^image\/(jpeg|png|webp|gif|avif)/i, kopf: { accept: 'image/webp,image/*' } });
  if (!b || b.zuGross) return new Response(null, { status: 404 });
  const r = new Response(b.daten, { headers: { 'content-type': b.typ, 'cache-control': 'public, max-age=86400', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'" } });
  if (lager) ctx.waitUntil(lager.put(req.url, r.clone()));
  return r;
}

function angebote(req, d, env, ctx) {
  if (!env.SERPER_API_KEY) return antwort(req, { fehler: 'web_search_unavailable' }, 503);
  const f = { suche: text(d.suche, 90), begriffe: texte(d.begriffe, 6, 60), marken: texte(d.marken, 6, 40), merkmale: texte(d.merkmale, 8, 40), max: zahl(d.max), ort: text(d.ort, 80), land: /^[A-Z]{2}$/.test(d.land) ? d.land : 'AT', nur: ['eck', 'eu', 'fern'].includes(d.nur) ? d.nur : null };
  if (!f.suche) return antwort(req, { fehler: 'invalid_request' }, 400);
  const { readable, writable } = new TransformStream(), w = writable.getWriter(), z = x => w.write(new TextEncoder().encode(JSON.stringify(x) + '\n')).catch(() => {});
  ctx.waitUntil(sammeln(f, env, z).catch(e => { console.error(e); return z({ typ: 'fehler', fehler: 'upstream_error' }); }).finally(() => w.close().catch(() => {})));
  return new Response(readable, { headers: { 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store', ...kopf(req) } });
}

export async function sammeln(f, env, z) {
  let rest = 42; // Der kostenlose Tarif von Cloudflare erlaubt 50 Abrufe je Anfrage
  const gl = f.land.toLowerCase(), was = [f.marken.length === 1 ? f.marken[0] : '', f.suche].filter(Boolean).join(' '), will = g => !f.nur || f.nur === g, sicher = p => p.catch(e => { console.error(String(e)); return {}; });
  const [a, b, am, fe, pl, K] = await Promise.all([
    will('eu') || will('eck') ? sicher(google(env, 'search', { q: was + ' kaufen', gl })) : {},
    will('eu') || will('eck') ? sicher(google(env, 'search', { q: (f.begriffe.find(x => norm(x) !== norm(f.suche)) ? [f.marken[0], f.begriffe.find(x => norm(x) !== norm(f.suche))].filter(Boolean).join(' ') : was) + ' Preis', gl })) : {},
    will('eu') ? sicher(google(env, 'search', { q: `${was} site:amazon.${TLD[f.land] || 'com'}`, gl })) : {},
    will('fern') ? sicher(google(env, 'search', { q: `${was} site:aliexpress.com`, gl })) : {},
    will('eck') ? sicher(google(env, 'places', { q: `${was} Geschäft ${f.ort}`, gl })) : {}, kurse()]);
  rest -= 6;
  const filialen = new Map(); for (const p of pl.places || []) { const x = erlaubt(String(p.website || '').replace(/^http:/, 'https:')); if (x) { const k = wurzel(x.hostname); if (!filialen.has(k)) filialen.set(k, { name: klar(p.title), adresse: klar(p.address) }); } }
  const treffer = [...(a.organic || []), ...(b.organic || [])].map(o => erlaubt(o.link)).filter(x => x && !KEINSHOP.test(x.hostname) && !AMAZON.test(x.hostname) && !FERN.test(x.hostname));
  for (const p of filialen.keys()) if (!treffer.some(t => wurzel(t.hostname) === p) && rest > 30) { rest--; const s = await sicher(google(env, 'search', { q: `${was} site:${p}`, gl })); treffer.push(...(s.organic || []).slice(0, 2).map(o => erlaubt(o.link)).filter(Boolean)); if (treffer.length > 30) break; }
  const gesehen = new Set(), jeShop = {}, worte = [f.suche, ...f.begriffe].flatMap(x => norm(x).split(/[^a-z0-9]+/)).filter(w => w.length > 3).map(w => w.length > 6 ? w.slice(0, -2) : w);
  const passt = p => { const n = norm(p.name + ' ' + p.marke); return (!f.marken.length || f.marken.some(m => n.includes(norm(m)))) && (!f.max || p.euro <= f.max) && worte.some(w => norm(p.name + ' ' + p.text.slice(0, 200)).includes(w)); };
  const melden = async (p, s) => {
    const k = K[p.waehrung]; if (!k || !p.lager) return; p.euro = Math.round(p.preis / k * 100) / 100; if (!passt(p)) return;
    const h = wurzel(new URL(p.url).hostname), F = filialen.get(h), g = s || (F ? 'eck' : 'eu'); if (!will(g) || (jeShop[h] = (jeShop[h] || 0) + 1) > 4) return;
    const t = norm(p.name + ' ' + p.text);
    await z({ typ: 'angebot', gruppe: g, produkt: p.name, marke: p.marke, haendler: F?.name || h, ort: F?.adresse || '', preis_eur: p.euro, ab: p.ab, versand_eur: p.versand == null ? null : Math.round(p.versand / k * 100) / 100, tage_min: p.tage, tage_max: p.tage, bewertung: p.sterne, anzahl: p.stimmen, merkmale: f.merkmale.filter(m => norm(m).split(/[^a-z0-9]+/).filter(w => w.length > 3).every(w => t.includes(w.length > 6 ? w.slice(0, -2) : w))), url: p.url, bild: p.bild && erlaubt(p.bild) ? `/api/bild?u=${encodeURIComponent(p.bild)}&s=${await siegel(env, p.bild)}` : null, hinweis: p.waehrung === 'EUR' ? '' : `Originalpreis ${p.preis} ${p.waehrung}`, geprueft: true });
  };
  const oeffnen = async (x, tief, s) => {
    const k = x.origin + x.pathname; if (gesehen.has(k) || rest <= 0) return; gesehen.add(k); rest--;
    try { const r = await holen(x.href); if (!r) return; const html = new TextDecoder().decode(r.daten), p = lesen(html, r.url, f.land); if (p) return await melden(p, s); if (!tief) for (const u of eintraege(html, r.url).slice(0, 4)) { const y = erlaubt(u); if (y) await oeffnen(y, true, s); } } catch (e) { console.log('übersprungen', x.hostname, String(e).slice(0, 80)); }
  };
  /* Amazon erlaubt das Auslesen nicht. Darum nur der Link, ohne Preis und Bild. */
  for (const o of (am.organic || []).filter(o => /\/(dp|gp\/product)\/[A-Z0-9]{10}/.test(o.link)).slice(0, 4)) { const n = klar(o.title).replace(/\s*[:|-]\s*Amazon\.[\s\S]*$/i, ''); if (erlaubt(o.link) && (!f.marken.length || f.marken.some(m => norm(n).includes(norm(m))))) await z({ typ: 'angebot', gruppe: 'eu', produkt: n, haendler: 'Amazon', ort: '', preis_eur: null, url: o.link, merkmale: [], hinweis: 'Preis und Bild siehst du direkt bei Amazon.', geprueft: false }); }
  const Q = [...treffer.map(x => [x, false]), ...(fe.organic || []).filter(o => /\/item\//.test(o.link)).slice(0, 6).map(o => [erlaubt(o.link), true, 'fern']).filter(x => x[0])];
  await Promise.all(Array.from({ length: 6 }, async () => { while (Q.length) await oeffnen(...Q.shift()); }));
  await z({ typ: 'ende' });
}
