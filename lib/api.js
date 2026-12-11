// APIs configurées par ADRESSE dans le .env (ex : https://exemple.com/ai/claude ou .../ytmp3?url={url})
const enc = encodeURIComponent;
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124 Safari/537.36';
const isUrl = v => /^https?:\/\//i.test(String(v || '').trim());
const TEXTKEYS = ['q', 'query', 'search', 'text', 'prompt', 'message', 'content', 'question', 'input', 'ask'];
const URLKEYS = ['url', 'link', 'u', 'src'];
const junk = v => v === '' || /;|\buse\b|\.\.\./i.test(v); // valeurs d'exemple copiées de la documentation

// Remplit l'adresse : {url} {q} {prompt}, ou remplace les paramètres d'exemple (url=..., q=...)
function fill(tpl, { url, q, prompt } = {}) {
  tpl = String(tpl).trim();
  if (/\{(url|q|prompt)\}/.test(tpl)) {
    const out = tpl
      .replace(/\{url\}/g, (_, off) => (tpl.slice(0, off).includes('?') ? enc(url ?? '') : String(url ?? '').split('?')[0]))
      .replace(/\{q\}/g, enc(q ?? ''))
      .replace(/\{prompt\}/g, enc(prompt ?? q ?? ''));
    return out.replace(/([?&])[^=&]+=(?=&|$)/g, '$1').replace(/\?&/, '?').replace(/&&+/g, '&').replace(/[?&]$/, ''); // paramètres vides retirés
  }
  const u = new URL(tpl);
  for (const [k, v] of [...u.searchParams]) {
    const kl = k.toLowerCase();
    if (URLKEYS.includes(kl)) url ? u.searchParams.set(k, url) : u.searchParams.delete(k);
    else if (TEXTKEYS.includes(kl)) (q ?? prompt) != null ? u.searchParams.set(k, q ?? prompt) : u.searchParams.delete(k);
    else if (junk(v)) u.searchParams.delete(k);
  }
  if (url && ![...u.searchParams.keys()].some(k => URLKEYS.includes(k.toLowerCase()))) u.searchParams.set('url', url);
  return u.toString();
}

const raw = async (u, o = {}) => {
  try { return await fetch(u, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(o.ms || 30000), ...o }); }
  catch (e) { throw new Error(`Connexion impossible à ${new URL(u).host} (${e.cause?.code || e.name})`); }
};
async function getJson(u, o) {
  const r = await raw(u, o), t = await r.text();
  let j = null; try { j = JSON.parse(t); } catch {}
  if (!r.ok) throw new Error(`HTTP ${r.status}${String(j?.message || j?.error || t || '').slice(0, 80) ? ' : ' + String(j?.message || j?.error || t).slice(0, 80).replace(/\s+/g, ' ') : ''}`);
  return j ?? { text: t };
}

// ----- IA : trouve la réponse dans n'importe quel format de réponse
const ANS = ['result', 'response', 'answer', 'reply', 'message', 'text', 'content', 'output', 'data', 'completion'];
const pickAnswer = (x, d = 0) => {
  if (x == null || d > 5) return null;
  if (typeof x === 'string') return x.trim() || null;
  if (Array.isArray(x)) { for (const i of x) { const a = pickAnswer(i, d + 1); if (a) return a; } return null; }
  if (typeof x !== 'object') return null;
  if (x.status === false || x.success === false || x.error) return null;
  if (x.choices?.[0]?.message?.content) return String(x.choices[0].message.content).trim();
  for (const k of ANS) if (k in x) { const a = pickAnswer(x[k], d + 1); if (a) return a; }
  return null;
};
const good = {}; // adresse -> nom du paramètre qui marche
async function askEndpoint(tpl, prompt) {
  const direct = /\{(q|prompt)\}/.test(tpl) || [...new URL(tpl.replace(/\{[a-z]+\}/g, 'x')).searchParams.keys()].some(k => TEXTKEYS.includes(k.toLowerCase()));
  if (direct) {
    const a = pickAnswer(await getJson(fill(tpl, { q: prompt, prompt })));
    if (!a) throw new Error('Réponse vide');
    return a;
  }
  const names = good[tpl] ? [good[tpl], ...TEXTKEYS.filter(n => n !== good[tpl])] : TEXTKEYS;
  let last;
  for (const n of names) { // l'adresse n'indique pas le nom du paramètre : on essaie les noms courants
    const u = new URL(tpl); u.searchParams.set(n, prompt);
    try {
      const a = pickAnswer(await getJson(u.toString()));
      if (a && !(a.length < 90 && /missing|required|parameter|invalid|manquant/i.test(a))) { good[tpl] = n; return a; }
      last = new Error('Réponse vide');
    } catch (e) { if (/^Connexion impossible/.test(e.message)) throw e; last = e; }
  }
  throw last || new Error('Aucune réponse');
}

// ----- Téléchargements : cherche le lien du média dans la réponse
const KEYS = ['downloadUrl', 'download_url', 'download', 'dl', 'link', 'url', 'play', 'video', 'audio', 'mp3', 'mp4', 'hd', 'sd', 'src', 'media'];
const isMedia = u => typeof u === 'string' && /^https?:\/\//.test(u) && !/^https?:\/\/(([\w-]+\.)?(facebook|instagram|twitter|youtube|tiktok|spotify)\.com|x\.com|youtu\.be|fb\.watch)\//i.test(u);
const findLink = (x, d = 0) => {
  if (!x || d > 5) return;
  if (typeof x === 'string') return isMedia(x) ? x : undefined;
  if (typeof x !== 'object') return;
  if (Array.isArray(x)) { const w = x.find(i => i && i.hasAudio === true && isMedia(i.url)); if (w) return w.url; }
  if (x.links && typeof x.links === 'object' && !Array.isArray(x.links)) {
    const es = Object.entries(x.links).filter(([, v]) => isMedia(v)), best = es.find(([k]) => /high|hd|best/i.test(k)) || es[0];
    if (best) return best[1];
  }
  for (const k of KEYS) if (isMedia(x[k])) return x[k];
  for (const [k, v] of Object.entries(x)) { if (/thumb|avatar|image|cover|channel|poster|icon/i.test(k)) continue; const r = findLink(v, d + 1); if (r) return r; }
};
const titleOf = r => r?.title || r?.data?.title || r?.result?.title || r?.result?.metadata?.title || r?.metadata?.title || '';

module.exports = { isUrl, fill, raw, getJson, askEndpoint, pickAnswer, findLink, isMedia, titleOf, TEXTKEYS };
