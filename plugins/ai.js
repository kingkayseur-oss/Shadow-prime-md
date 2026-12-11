const { cmd } = require('../system/commands');
const { getBuf } = require('../lib/functions');
const api = require('../lib/api');
const A = { cat: 'ai' };
const SYS = 'Tu es SHADOW PRIME MD, un assistant utile et concis. Réponds dans la langue de l\'utilisateur.';

// Adresses d'API d'IA du .env (AI_API_URL, AI_API_URL_2, ou une adresse mise dans POLLINATIONS_KEY / RAPIDAPI_KEY)
const endpoints = () => [['AI_API_URL', process.env.AI_API_URL], ['AI_API_URL_2', process.env.AI_API_URL_2], ['POLLINATIONS_KEY', process.env.POLLINATIONS_KEY], ['RAPIDAPI_KEY', process.env.RAPIDAPI_KEY]].filter(([, v]) => api.isUrl(v));
const legacyKey = () => { const k = process.env.POLLINATIONS_KEY; return k && !api.isUrl(k) && !/^</.test(k) ? k : null; };
const fail = s => new Error(s === 402 ? 'Solde Pollinations épuisé (402).' : s === 401 ? 'Clé Pollinations invalide (401).' : `IA indisponible (${s})`);
let lastGood = 0;

async function legacyAsk(prompt, sys) {
  const r = await fetch('https://gen.pollinations.ai/v1/chat/completions', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${legacyKey()}` },
    body: JSON.stringify({ model: process.env.AI_MODEL || 'openai', messages: [{ role: 'system', content: sys }, { role: 'user', content: prompt }] }),
  });
  if (!r.ok) throw fail(r.status);
  return (await r.json()).choices?.[0]?.message?.content?.trim() || 'Pas de réponse.';
}
const ask = async (prompt, sys = SYS) => {
  const eps = endpoints(), errs = [];
  for (let k = 0; k < eps.length; k++) { // on essaie d'abord l'adresse qui a marché la dernière fois
    const [name, url] = eps[(lastGood + k) % eps.length];
    try { const a = await api.askEndpoint(url, `${sys}\n\n${prompt}`); lastGood = (lastGood + k) % eps.length; return a; }
    catch (e) { errs.push(`${name} : ${e.message}`); }
  }
  if (legacyKey()) { try { return await legacyAsk(prompt, sys); } catch (e) { errs.push(e.message); } }
  throw new Error(errs.length ? errs.join(' | ') : 'Aucune API d\'IA configurée : mets l\'adresse de ton API dans AI_API_URL (.env)');
};
const txt = m => m.q || m.quoted?.text || '';
const mk = (name, desc, sys, alias = []) => cmd({ ...A, name, alias, desc }, async m => {
  if (!txt(m)) return m.reply(`Usage : ${m.prefix}${name} <texte>`);
  m.reply(await ask(txt(m), sys));
});
mk('ai', 'Discuter avec l\'IA', SYS, ['gpt', 'chatgpt', 'ask']);
mk('code', 'Aide au code', 'Tu es un développeur expert. Réponds avec du code commenté, sans blabla.');
mk('summarize', 'Résumer un texte', 'Résume le texte de façon claire en quelques points.', ['resume']);
mk('explain', 'Expliquer simplement', 'Explique le sujet simplement, avec un exemple.');
mk('rewrite', 'Corriger et reformuler', 'Corrige l\'orthographe et reformule le texte proprement. Renvoie uniquement le texte.');

// Images : adresse d'API dans IMAGE_API_URL (avec {prompt}), sinon Pollinations avec clé
cmd({ ...A, name: 'imagine', alias: ['img'], desc: 'Générer une image' }, async m => {
  if (!m.q) return m.reply(`Usage : ${m.prefix}imagine <description>`);
  const tpl = process.env.IMAGE_API_URL;
  if (!api.isUrl(tpl) && !legacyKey()) throw new Error('Aucune API d\'images : mets son adresse dans IMAGE_API_URL (.env), avec {prompt} à la place du texte.');
  await m.reply('🎨 Création en cours…');
  let buf;
  if (api.isUrl(tpl)) {
    const r = await api.raw(api.fill(tpl, { prompt: m.q, q: m.q }), { ms: 120000 });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    if (/^image\//i.test(r.headers.get('content-type') || '')) buf = Buffer.from(await r.arrayBuffer());
    else { let j; try { j = JSON.parse(await r.text()); } catch {} const link = api.findLink(j); if (!link) throw new Error('Aucune image dans la réponse de l\'API'); buf = await getBuf(link); }
  } else {
    buf = await getBuf(`https://gen.pollinations.ai/image/${encodeURIComponent(m.q)}?model=flux&width=1024&height=1024&nologo=true`, { headers: { Authorization: `Bearer ${legacyKey()}` } })
      .catch(e => { throw /^HTTP/.test(e.message) ? fail(+e.message.match(/\d+/)[0]) : e; });
  }
  m.image(buf, `🎨 ${m.q}`);
});
module.exports = { ask, endpoints };
