/* Liest eine Produktseite: Name, Preis, Bild, Verfügbarkeit, Versand. Quelle sind die Daten, die der Shop selbst für Suchmaschinen angibt. */
const KENNUNG = 'Mozilla/5.0 (compatible; SelumeaBot/1.0; +https://github.com/FeierabendGespraeche/selumea)';
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', euro: '€', auml: 'ä', ouml: 'ö', uuml: 'ü', Auml: 'Ä', Ouml: 'Ö', Uuml: 'Ü', szlig: 'ß' };
export const klar = s => String(s ?? '').replace(/<[^>]*>/g, ' ').replace(/&(#x?[\da-f]+|\w+);/gi, (m, e) => { if (e[0] === '#') { const n = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1); return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : ''; } return ENT[e] ?? m; }).replace(/\s+/g, ' ').trim();
const liste = x => x == null ? [] : Array.isArray(x) ? x : [x];
const ist = (o, t) => liste(o?.['@type']).some(x => String(x).split('/').pop() === t);

/** Preis aus "1.299,00 €", "1,299.00", 49.9 */
export function zahl(x) {
  if (typeof x === 'number') return Number.isFinite(x) ? x : null;
  let s = String(x ?? '').replace(/[^\d.,]/g, '').replace(/^[.,]+|[.,]+$/g, '');
  if (!/\d/.test(s)) return null;
  const k = s.lastIndexOf(','), p = s.lastIndexOf('.');
  if (k > -1 && p > -1) s = k > p ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  else if (k > -1) s = /,\d{3}$/.test(s) && !/^0,/.test(s) ? s.replace(/,/g, '') : s.replace(',', '.');
  else if ((s.match(/\./g) || []).length > 1) s = s.replace(/\./g, '');
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** Nur öffentliche https-Adressen, keine IP-Adressen und keine internen Namen */
export function erlaubt(u) {
  try {
    const x = new URL(u);
    return x.protocol === 'https:' && !x.port && !x.username && /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(x.hostname) && !/(^|\.)(localhost|local|internal|lan|home|arpa)$/i.test(x.hostname) ? x : null;
  } catch { return null; }
}

export async function holen(url, { ms = 9000, max = 2_000_000, kopf = {}, art = /html/ } = {}) {
  let ziel = erlaubt(url);
  for (let i = 0; ziel && i < 5; i++) {
    const r = await fetch(ziel.href, { redirect: 'manual', signal: AbortSignal.timeout(ms), headers: { 'user-agent': KENNUNG, 'accept-language': 'de-AT,de;q=0.9,en;q=0.5', accept: 'text/html,*/*;q=0.5', ...kopf } });
    if (r.status >= 300 && r.status < 400) { ziel = erlaubt(new URL(r.headers.get('location') || '', ziel).href); continue; }
    if (r.status !== 200 || !art.test(r.headers.get('content-type') || '')) return null;
    const teile = []; let n = 0; const l = r.body.getReader();
    for (;;) { const { done, value } = await l.read(); if (done) break; n += value.length; teile.push(value); if (n > max) { await l.cancel(); break; } }
    const b = new Uint8Array(n); let o = 0; for (const t of teile) { b.set(t, o); o += t.length; }
    return { url: ziel.href, daten: b, typ: r.headers.get('content-type'), zuGross: n > max };
  }
  return null;
}

function ld(html) {
  const aus = [], lauf = x => { for (const o of liste(x)) if (o && typeof o === 'object') { aus.push(o); if (o['@graph']) lauf(o['@graph']); if (o.mainEntity) lauf(o.mainEntity); } };
  for (const m of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    const t = m[1].trim().replace(/^<!\[CDATA\[|\]\]>$/g, '').replace(/^<!--|-->$/g, '');
    try { lauf(JSON.parse(t)); } catch { try { lauf(JSON.parse(t.replace(/[\u0000-\u001f]+/g, ' ').replace(/,\s*([}\]])/g, '$1'))); } catch { /* unlesbar */ } }
  }
  return aus;
}
const meta = (html, ...n) => {
  for (const k of n) for (const m of html.matchAll(/<meta\b[^>]*>/gi)) {
    if (!new RegExp(`(?:property|name|itemprop)\\s*=\\s*["']${k}["']`, 'i').test(m[0])) continue;
    const c = m[0].match(/content\s*=\s*(?:"([^"]*)"|'([^']*)')/i), w = c && klar(c[1] ?? c[2]); if (w) return w;
  }
  return '';
};
const bildVon = x => { for (const b of liste(x)) { const u = typeof b === 'string' ? b : b?.contentUrl || (typeof b?.url === 'string' ? b.url : b?.url?.contentUrl); if (u) return u; } return ''; };
const tage = t => { const f = x => { const n = zahl(x?.maxValue ?? x?.value ?? x?.minValue); return n == null ? null : /HUR/i.test(x.unitCode || '') ? Math.ceil(n / 24) : n; }, a = f(t?.handlingTime), b = f(t?.transitTime); return a == null && b == null ? null : (a || 0) + (b || 0); };

/** Gibt ein Produkt zurück oder null, wenn die Seite keines mit Preis zeigt */
export function lesen(html, url, land = 'AT') {
  const O = ld(html), abs = u => { try { return new URL(klar(u), url).href.replace(/^http:/, 'https:'); } catch { return ''; } };
  let p = O.find(o => ist(o, 'Product') && o.offers) || O.find(o => ist(o, 'ProductGroup'));
  if (p && ist(p, 'ProductGroup')) { const V = liste(p.hasVariant).filter(v => v?.offers), v = V.find(v => liste(v.offers).some(o => o.url && abs(o.url) === url)) || V[0]; p = v ? { ...p, ...v, image: v.image || p.image, name: v.name || p.name } : p.offers ? p : null; }
  const aus = { url, name: '', preis: null, ab: false, waehrung: '', bild: '', marke: '', text: '', sterne: null, stimmen: null, lager: true, versand: null, tage: null };
  if (p) {
    let A = liste(p.offers).flatMap(o => ist(o, 'AggregateOffer') && o.offers ? liste(o.offers).map(x => ({ priceCurrency: o.priceCurrency, ...x })) : [o]);
    const da = o => !/OutOfStock|SoldOut|Discontinued/i.test(o?.availability || ''), pr = o => { const s = liste(o?.priceSpecification).find(x => x?.price != null); return zahl(o?.price ?? s?.price ?? o?.lowPrice); }, w = o => o?.priceCurrency || liste(o?.priceSpecification)[0]?.priceCurrency || '';
    A = A.filter(o => pr(o) > 0); const L = A.filter(da), o = (L.length ? L : A).sort((a, b) => pr(a) - pr(b))[0];
    if (o) {
      Object.assign(aus, { preis: pr(o), ab: o.price == null && o.lowPrice != null && zahl(o.highPrice) > pr(o) || new Set(L.map(pr)).size > 1, waehrung: w(o), lager: L.length > 0 });
      const V = liste(o.shippingDetails), s = V.find(x => liste(x?.shippingDestination).some(z => liste(z?.addressCountry).some(c => (c?.name || c) === land))) || (V.length === 1 && !V[0]?.shippingDestination ? V[0] : null);
      if (s) { aus.versand = zahl(s.shippingRate?.value ?? s.shippingRate?.maxValue); aus.tage = tage(s.deliveryTime); }
    }
    const r = p.aggregateRating;
    Object.assign(aus, { name: klar(p.name), bild: bildVon(p.image), marke: klar(typeof p.brand === 'object' ? liste(p.brand)[0]?.name : p.brand), text: klar(p.description).slice(0, 1500), stimmen: zahl(r?.reviewCount ?? r?.ratingCount) });
    const st = zahl(r?.ratingValue), best = zahl(r?.bestRating) || 5; if (st > 0 && best > 0) aus.sterne = Math.min(5, Math.round(st / best * 50) / 10);
  }
  if (aus.preis == null && !O.some(o => ist(o, 'ItemList') || ist(o, 'CollectionPage'))) {
    aus.preis = zahl(meta(html, 'product:price:amount', 'og:price:amount', 'price')); aus.waehrung = meta(html, 'product:price:currency', 'og:price:currency', 'priceCurrency');
    if (/out ?of ?stock|oos/i.test(meta(html, 'product:availability', 'og:availability'))) aus.lager = false;
  }
  aus.name ||= meta(html, 'og:title', 'twitter:title'); aus.bild ||= meta(html, 'og:image:secure_url', 'og:image', 'twitter:image'); aus.bild = aus.bild && abs(aus.bild); aus.name = aus.name.slice(0, 140);
  aus.waehrung = aus.waehrung.toUpperCase().slice(0, 3);
  return aus.name && aus.preis > 0 && /^[A-Z]{3}$/.test(aus.waehrung) ? aus : null;
}

/** Produktadressen einer Übersichtsseite */
export function eintraege(html, url) {
  const U = [];
  for (const o of ld(html)) if (ist(o, 'ItemList')) for (const e of liste(o.itemListElement)) { const u = e?.url || e?.item?.url || e?.item?.['@id'] || (typeof e?.item === 'string' ? e.item : ''); try { const x = new URL(u, url); if (x.hostname === new URL(url).hostname && x.href !== url) U.push(x.href); } catch { /* unbrauchbar */ } }
  return [...new Set(U)];
}
