// Musique gratuite SANS clé API : Audius (artistes indépendants, titres complets)
const { cmd } = require('../system/commands');
const { getJson, getBuf, pick } = require('../lib/functions');
const { ask } = require('../lib/prompts');
const M = { cat: 'music' };
const base = 'https://api.audius.co/v1', app = 'SHADOW-PRIME-MD', enc = encodeURIComponent;
const dur = d => `${Math.floor((d || 0) / 60)}:${String((d || 0) % 60).padStart(2, '0')}`;
const search = async (q, n = 10) => (await getJson(`${base}/tracks/search?query=${enc(q)}&limit=${n}&app_name=${app}`)).data || [];
const art = t => t.artwork?.['480x480'] || t.artwork?.['1000x1000'] || t.artwork?.['150x150'] || null;
const send = async (m, t) => {
  const caption = `\u2063🎵 ${t.title}\n\u2063👤 ${t.user?.name || '?'}\n⏱️ ${dur(t.duration)}\n🎧 Audius (artiste indépendant, pas de clip vidéo disponible)`;
  const a = art(t);
  if (a) await m.image(a, caption); else await m.reply(caption);
  await m.audio(await getBuf(`${base}/tracks/${t.id}/stream?app_name=${app}`, { signal: AbortSignal.timeout(120000) }));
};
const choose = async (m, list, title) => {
  if (!list.length) return m.reply('Aucun résultat.');
  const a = await ask(m, `${title}\n\n${list.map((t, i) => `${i + 1}. ${t.title} - ${t.user?.name || '?'} (${dur(t.duration)})`).join('\n')}\n\nRéponds avec le numéro.`);
  if (a == null) return;
  const t = list[parseInt(a) - 1];
  return t ? send(m, t) : m.reply('❌ Numéro invalide.');
};
exports.searchOne = async q => { const l = await search(q, 1); if (!l[0]) throw new Error('Aucun résultat sur Audius (artistes indépendants seulement)'); return l[0]; };
exports.send = send;
for (const [name, q, label] of [['funk', 'funk', 'Funk'], ['afro', 'afrobeats', 'Afrobeats'], ['hiphop', 'hip hop', 'Hip-hop'], ['lofi', 'lofi', 'Lo-fi'], ['jazz', 'jazz', 'Jazz'], ['electro', 'electronic', 'Électro']]) {
  cmd({ ...M, name, desc: `Une musique ${label} au hasard (sans clé)` }, async m => {
    const l = await search(q, 15);
    if (!l.length) return m.reply('Aucun résultat.');
    await send(m, pick(l));
  });
}
cmd({ ...M, name: 'trending', desc: 'Musiques du moment (sans clé)' }, async m => choose(m, (await getJson(`${base}/tracks/trending?limit=10&time=week&app_name=${app}`)).data || [], '🔥 Tendances de la semaine'));
cmd({ ...M, name: 'artist', desc: 'Titres d\'un artiste (sans clé)' }, async m => {
  if (!m.q) return m.reply(`Usage : ${m.prefix}artist <nom>`);
  const u = (await getJson(`${base}/users/search?query=${enc(m.q)}&limit=1&app_name=${app}`)).data?.[0];
  if (!u) return m.reply('Artiste introuvable.');
  return choose(m, (await getJson(`${base}/users/${u.id}/tracks?limit=10&app_name=${app}`)).data || [], `🎤 ${u.name}`);
});
