const { cmd } = require('../system/commands');
const db = require('../lib/database');
const conn = require('../system/connection');
const channels = require('../system/channels');
const { runtime, sleep } = require('../lib/functions');
const { target, num } = require('../lib/utils');
const O = { cat: 'owner', owner: true };
const uidOf = m => { const t = m.platform === 'wa' ? target(m) : m.quoted?.sender; return t && (m.platform === 'wa' ? num(t) : 'tg' + t); };

cmd({ ...O, name: 'stats', desc: 'Statistiques du bot' }, m => {
  const config = require('../config'), mb = (process.memoryUsage().rss / 1048576).toFixed(0);
  m.reply(`📊 Comptes : ${conn.list().length}/${config.maxAccounts}\n👤 Utilisateurs : ${Object.keys(db.get('users')).length}\n👥 Groupes : ${Object.keys(db.get('groups')).length}\n⏱️ Uptime : ${runtime(process.uptime())}\n💾 RAM utilisée : ${mb} Mo${config.maxRamMb ? ` / limite ${config.maxRamMb} Mo` : ' (pas de limite réglée)'}\n\nℹ️ Pour fixer une limite de sécurité, mets MAX_RAM_MB dans .env (regarde ce chiffre après quelques heures d'utilisation normale, et mets une valeur un peu en dessous de la RAM totale de ton serveur).`);
});
cmd({ ...O, name: 'mode', desc: '*Mode public ou self*' }, m => {
  const v = (m.args[0] || '').toLowerCase();
  if (!['public', 'self'].includes(v)) return m.reply(`*Usage : ${m.prefix}mode public|self*`);
  db.get('settings').mode = v; db.save('settings'); m.reply(`*✅ Mode ${v}*`);
});
cmd({ ...O, name: 'setprefix', desc: '*Changer le préfixe*' }, m => {
  if (!m.args[0]) return m.reply('*Usage : setprefix <symbole>*');
  db.get('settings').prefix = m.args[0]; db.save('settings'); m.reply(`*✅ Préfixe :* ${m.args[0]}`);
});
cmd({ ...O, name: 'ban', desc: '*Bannir un utilisateur*' }, m => {
  const id = uidOf(m); if (!id) return m.reply('*❗ Mentionne ou réponds à quelqu\'un.*');
  db.user(id).banned = true; db.save('users'); m.reply('*🔨 Utilisateur banni.*');
});
cmd({ ...O, name: 'unban', desc: 'Débannir un utilisateur' }, m => {
  const id = uidOf(m); if (!id) return m.reply('*❗ Mentionne ou réponds à quelqu\'un.*');
  db.user(id).banned = false; db.save('users'); m.reply('*✅ Utilisateur débanni.*');
});
cmd({ ...O, name: 'broadcast', alias: ['bc'], wa: true, desc: 'Annonce dans tous les groupes' }, async m => {
  if (!m.q) return m.reply('*Usage : broadcast <message>*');
  const gs = Object.keys(await m.sock.groupFetchAllParticipating());
  for (const id of gs) { await m.sock.sendMessage(id, { text: `📢 *Annonce*\n\n${m.q}` }); await sleep(1500); }
  m.reply(`*✅ Envoyé dans ${gs.length} groupes.*`);
});

cmd({ ...O, name: 'autoview', alias: ['autostatus'], wa: true, desc: '*Voir automatiquement les statuts (on/off)*' }, m => {
  const v = (m.args[0] || '').toLowerCase();
  if (!['on', 'off'].includes(v)) return m.reply(`Usage : ${m.prefix}autoview on|off\nÉtat actuel : ${db.get('settings').autoview === false ? 'off' : 'on'}`);
  db.get('settings').autoview = v === 'on'; db.save('settings');
  m.reply(`👁️ Vue automatique des statuts : ${v}`);
});
cmd({ ...O, name: 'keys', alias: ['key', 'checkkeys'], desc: 'Tester les API (IA, téléchargements, clés)' }, async m => {
  const api = require('../lib/api'), env = process.env, out = [];
  await m.reply('🔎 Test en cours (peut prendre un moment)…');
  for (const n of ['AI_API_URL', 'AI_API_URL_2', 'POLLINATIONS_KEY', 'RAPIDAPI_KEY']) { // adresses d'IA
    if (!api.isUrl(env[n])) continue;
    try { out.push(`✅ ${n} (IA) : ${(await api.askEndpoint(env[n], 'Réponds seulement par : ok')).replace(/\s+/g, ' ').slice(0, 40)}`); }
    catch (e) { out.push(`❌ ${n} (IA) : ${e.message}`); }
  }
  const real = v => v && !api.isUrl(v) && !/^</.test(v);
  if (real(env.RAPIDAPI_KEY)) {
    const r = await fetch('https://youtube-mp36.p.rapidapi.com/dl?id=dQw4w9WgXcQ', { headers: { 'x-rapidapi-key': env.RAPIDAPI_KEY, 'x-rapidapi-host': 'youtube-mp36.p.rapidapi.com' } }).catch(() => ({ status: 0 }));
    out.push(r.status && r.status < 300 ? '✅ RAPIDAPI_KEY : valide et abonnée à youtube-mp36' : r.status === 401 ? '❌ RAPIDAPI_KEY : clé invalide (401)' : r.status === 403 ? '❌ RAPIDAPI_KEY : clé valide, mais pas abonné à youtube-mp36 (403)' : `❌ RAPIDAPI_KEY : erreur ${r.status}`);
  }
  if (real(env.POLLINATIONS_KEY)) {
    const r = await fetch('https://gen.pollinations.ai/v1/chat/completions', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.POLLINATIONS_KEY}` }, body: JSON.stringify({ model: 'openai', max_tokens: 5, messages: [{ role: 'user', content: 'hi' }] }) }).catch(() => ({ status: 0 }));
    out.push(r.status && r.status < 300 ? '✅ POLLINATIONS_KEY : valide' : r.status === 401 ? '❌ POLLINATIONS_KEY : clé invalide (401)' : r.status === 402 ? '❌ POLLINATIONS_KEY : solde épuisé (402)' : `❌ POLLINATIONS_KEY : erreur ${r.status}`);
  }
  if (!out.length) out.push('⚪ Aucune API d\'IA configurée (AI_API_URL)');
  for (const [n, label] of [['DL_YT_MP3_HOST', 'YouTube MP3'], ['DL_YTMP4_HOST', 'YouTube MP4'], ['DL_SOCIAL_HOST', 'Instagram / Twitter'], ['DL_FACEBOOK_HOST', 'Facebook'], ['DL_SPOTIFY_HOST', 'Spotify'], ['IMAGE_API_URL', 'Images (.imagine)']])
    out.push(`${env[n] ? (api.isUrl(env[n]) ? '🔗' : '🔑') : '⚪'} ${label} : ${env[n] ? (api.isUrl(env[n]) ? 'adresse d\'API configurée' : 'clé RapidAPI') : 'vide'}`);
  m.reply(out.join('\n'));
});
