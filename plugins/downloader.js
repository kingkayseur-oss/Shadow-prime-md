const { cmd } = require('../system/commands');
const config = require('../config');
const { getJson, getBuf, sleep } = require('../lib/functions');
const { isUrl } = require('../lib/utils');
const api = require('../lib/api');
const free = require('../lib/freedl');
const D = { cat: 'downloader' };
const env = process.env;

// Appel RapidAPI générique (clé = RAPIDAPI_KEY dans .env)
const rapid = async (host, query) => {
  if (!config.rapidKey || api.isUrl(config.rapidKey)) throw new Error('RAPIDAPI_KEY manquante dans .env (voir README)');
  const r = await fetch(`https://${host}${query}`, { headers: { 'x-rapidapi-key': config.rapidKey, 'x-rapidapi-host': host } });
  if (!r.ok) {
    const msg = (await r.json().catch(() => ({}))).message || '';
    if (r.status === 401 || r.status === 403) throw new Error(`RapidAPI refuse l'accès (${r.status}). ${msg || 'Abonne-toi à cette API (plan gratuit) avec le compte de ta clé.'}`);
    if (r.status === 429) throw new Error('Quota RapidAPI atteint, réessaie plus tard.');
    throw new Error(`RapidAPI ${r.status} ${msg}`.trim());
  }
  return r.json();
};
const KEYS = ['downloadUrl', 'download_url', 'download', 'link', 'url', 'play', 'video', 'audio'];
const isMedia = u => typeof u === 'string' && /^https?:\/\//.test(u) && !/^https?:\/\/(([\w-]+\.)?(facebook|instagram|twitter|youtube|tiktok|spotify)\.com|x\.com|youtu\.be|fb\.watch)\//i.test(u);
const findLink = (x, d = 0) => {
  if (!x || d > 4) return;
  if (typeof x === 'string') return isMedia(x) ? x : undefined;
  if (typeof x !== 'object') return;
  if (Array.isArray(x)) { const w = x.find(i => i && i.hasAudio === true && isMedia(i.url)); if (w) return w.url; }
  if (x.links && typeof x.links === 'object' && !Array.isArray(x.links)) {
    const es = Object.entries(x.links).filter(([, v]) => isMedia(v));
    const best = es.find(([k]) => /high|hd|best/i.test(k)) || es[0];
    if (best) return best[1];
  }
  for (const k of KEYS) if (isMedia(x[k])) return x[k];
  for (const [k, v] of Object.entries(x)) { if (/thumb|avatar|image|cover|channel/i.test(k)) continue; const r = findLink(v, d + 1); if (r) return r; }
};
const title = r => r?.title || r?.data?.title || r?.result?.title || '';
const ytId = free.ytId;

// YouTube MP3/MP4 : d'abord des services publics SANS clé, puis l'API configurée (adresse ou RapidAPI) en secours
const ytmp3 = async url => {
  try { return await free.ytAudio(url); } catch (eFree) {
    if (api.isUrl(env.DL_YT_MP3_HOST)) {
      const r = await api.getJson(api.fill(env.DL_YT_MP3_HOST, { url })), link = api.findLink(r);
      if (link) return { url: link, title: api.titleOf(r) };
      throw new Error('Aucun lien dans la réponse de l\'API ytmp3');
    }
    if (config.rapidKey && !api.isUrl(config.rapidKey)) {
      const id = ytId(url); if (!id) throw new Error('Lien YouTube invalide');
      const host = env.DL_YT_MP3_HOST || 'youtube-mp36.p.rapidapi.com';
      for (let i = 0; i < 15; i++) {
        const r = await rapid(host, `/dl?id=${id}`);
        if (r.status === 'ok' && r.link) return { url: r.link, title: r.title };
        if (r.status === 'fail') throw new Error(r.msg || 'Conversion échouée');
        await sleep(1500);
      }
      throw new Error('Conversion trop longue, réessaie.');
    }
    throw new Error(`Services gratuits indisponibles pour le moment (${eFree.message.slice(0, 160)})`);
  }
};
const ytmp4 = async url => {
  try { return await free.ytVideo(url); } catch (eFree) {
    if (api.isUrl(env.DL_YTMP4_HOST)) { const r = await api.getJson(api.fill(env.DL_YTMP4_HOST, { url })), link = api.findLink(r); if (link) return { url: link, title: api.titleOf(r) }; }
    if (env.DL_YTMP4_HOST && !api.isUrl(env.DL_YTMP4_HOST) && config.rapidKey) return generic('YTMP4', url);
    throw new Error(`Services gratuits indisponibles pour le moment (${eFree.message.slice(0, 160)})`);
  }
};
// Groupes configurables : DL_<GROUPE>_HOST / _PATH / _PARAM (adresse d'API complète, ou RapidAPI avec _HOST/_PATH/_PARAM)
const idFor = (url, param) => (/id$/i.test(param) ? ytId(url) || (url.match(/track\/(\w+)/) || [])[1] || url : url);
const generic = async (group, url) => {
  if (group === 'FACEBOOK' && !env.DL_FACEBOOK_HOST) group = 'SOCIAL';
  const host = env[`DL_${group}_HOST`];
  if (!host) throw new Error(`DL_${group}_HOST non configuré dans .env (voir README)`);
  if (api.isUrl(host)) {
    const r = await api.getJson(api.fill(host, /^https?:\/\//.test(url) ? { url } : { q: url })), link = api.findLink(r);
    if (!link) throw new Error('Aucun lien trouvé dans la réponse de l\'API');
    return { url: link, title: api.titleOf(r) };
  }
  const path = env[`DL_${group}_PATH`] || '/', param = env[`DL_${group}_PARAM`] || 'url';
  const inPath = path.match(/^(.*?\/)(https?:\/\/.*|\{url\})$/);
  const r = await rapid(host, inPath ? inPath[1] + url.split('?')[0] : `${path}${path.includes('?') ? '&' : '?'}${param}=${encodeURIComponent(idFor(url, param))}`);
  const link = findLink(r);
  if (!link) throw new Error('Aucun lien trouvé dans la réponse de l\'API');
  return { url: link, title: title(r) };
};

cmd({ ...D, name: 'tiktok', alias: ['tt'], desc: 'Vidéo TikTok sans filigrane (gratuit)' }, async m => {
  if (!isUrl(m.q)) return m.reply(`Usage : ${m.prefix}tiktok <lien>`);
  await m.react('⏳');
  const r = await free.tiktok(m.q);
  m.video(r.url, r.title);
});
cmd({ ...D, name: 'ytmp3', desc: 'YouTube en MP3 (gratuit)' }, async m => {
  if (!isUrl(m.q)) return m.reply(`Usage : ${m.prefix}ytmp3 <lien>`);
  await m.react('⏳'); const r = await ytmp3(m.q); m.audio(r.url);
});
cmd({ ...D, name: 'ytmp4', desc: 'YouTube en MP4 (gratuit)' }, async m => {
  if (!isUrl(m.q)) return m.reply(`Usage : ${m.prefix}ytmp4 <lien>`);
  await m.react('⏳'); const r = await ytmp4(m.q); m.video(r.url, r.title);
});
cmd({ ...D, name: 'instagram', alias: ['ig'], desc: 'Vidéo/reel Instagram (gratuit)' }, async m => {
  if (!isUrl(m.q)) return m.reply(`Usage : ${m.prefix}instagram <lien>`);
  await m.react('⏳');
  try { const r = await free.instagram(m.q); return m.video(r.url, r.title); }
  catch (eFree) { if (env.DL_SOCIAL_HOST) { const r = await generic('SOCIAL', m.q); return m.video(r.url, r.title); } throw eFree; }
});
cmd({ ...D, name: 'facebook', alias: ['fb'], desc: 'Vidéo Facebook (gratuit)' }, async m => {
  if (!isUrl(m.q)) return m.reply(`Usage : ${m.prefix}facebook <lien>`);
  await m.react('⏳');
  try { const r = await free.cobalt(m.q); return m.video(r.url); }
  catch (eFree) { if (env.DL_FACEBOOK_HOST) { const r = await generic('FACEBOOK', m.q); return m.video(r.url, r.title); } throw eFree; }
});
cmd({ ...D, name: 'twitter', alias: ['x'], desc: 'Vidéo Twitter / X (gratuit)' }, async m => {
  if (!isUrl(m.q)) return m.reply(`Usage : ${m.prefix}twitter <lien>`);
  await m.react('⏳');
  try { const r = await free.cobalt(m.q); return m.video(r.url); }
  catch (eFree) { if (env.DL_SOCIAL_HOST) { const r = await generic('SOCIAL', m.q); return m.video(r.url, r.title); } throw eFree; }
});
cmd({ ...D, name: 'spotify', desc: 'Musique Spotify' }, async m => {
  if (!m.q) return m.reply(`Usage : ${m.prefix}spotify <lien ou titre>`);
  if (!env.DL_SPOTIFY_HOST) return m.reply(`⚠️ Spotify n'a pas de service gratuit fiable intégré. Mets une API dans DL_SPOTIFY_HOST (.env), ou utilise ${m.prefix}play <titre> (gratuit, via YouTube).`);
  await m.react('⏳'); const r = await generic('SPOTIFY', m.q); m.audio(r.url);
});

const { ask } = require('../lib/prompts');
// Carte d'infos (image + titre/durée/chaîne) avant de télécharger, comme sur ta capture
const infoCard = async (m, v) => {
  const caption = `\u2063🎵 ${v.title}\n⏱️ ${v.timestamp || '?'}\n👤 ${v.author?.name || '?'}\n👁️ ${(v.views || 0).toLocaleString('fr-FR')} vues`;
  if (v.thumbnail) await m.image(v.thumbnail, caption); else await m.reply(caption);
};
const searchYT = async q => { const v = (await require('yt-search')(q)).videos[0]; if (!v) throw new Error('Aucun résultat YouTube'); return v; };

cmd({ ...D, name: 'play', desc: 'Musique : infos puis choix audio ou clip (sans clé)' }, async m => {
  if (!m.q) return m.reply(`Usage : ${m.prefix}play <titre ou artiste>`);
  await m.react('⏳');
  let v;
  try { v = await searchYT(m.q); }
  catch (e) {
    await m.reply(`⚠️ YouTube indisponible pour le moment (${e.message.slice(0, 150)})\n🔎 Recherche sur Audius…`);
    try { const audius = require('./music'), t = await audius.searchOne(m.q); return await audius.send(m, t); }
    catch (e2) { throw new Error(`Aucune source disponible pour « ${m.q} ».\nYouTube : ${e.message.slice(0, 100)}\nAudius : ${e2.message.slice(0, 100)}`); }
  }
  await infoCard(m, v);
  const choice = await ask(m, '⬇️ Télécharger en :\n1️⃣ Audio\n2️⃣ Clip vidéo\n\nRéponds 1 ou 2.');
  if (choice == null) return;
  const wantVideo = /^\s*2|clip|vid/i.test(choice);
  await m.reply('⏳ Téléchargement…');
  try {
    if (wantVideo) await m.video((await ytmp4(v.url)).url, v.title);
    else await m.audio((await ytmp3(v.url)).url);
  } catch (e) { throw new Error(`Téléchargement impossible : ${e.message.slice(0, 200)}`); }
});
cmd({ ...D, name: 'video', desc: 'Chercher et télécharger une vidéo (sans clé)' }, async m => {
  if (!m.q) return m.reply(`Usage : ${m.prefix}video <titre ou lien>`);
  await m.react('⏳');
  const v = isUrl(m.q) ? { url: m.q, title: m.q, thumbnail: null } : await searchYT(m.q);
  await infoCard(m, v);
  await m.reply('⏳ Téléchargement…');
  await m.video((await ytmp4(v.url)).url, v.title);
});
cmd({ ...D, name: 'audius', desc: 'Musique d\'artistes indépendants (sans clé, audio uniquement)' }, async m => {
  if (!m.q) return m.reply(`Usage : ${m.prefix}audius <titre ou artiste>`);
  await m.react('⏳');
  const audius = require('./music'), t = await audius.searchOne(m.q);
  await audius.send(m, t);
});

module.exports = { ytmp3, ytmp4, generic };
