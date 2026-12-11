// Téléchargement automatique : un lien envoyé seul (sans commande) est téléchargé
const config = require('../config');
const db = require('../lib/database');
const dl = require('../plugins/downloader');
const rules = [
  [/(tiktok\.com)/i, 'tiktok'], [/(youtube\.com|youtu\.be)/i, 'youtube'], [/instagram\.com/i, 'SOCIAL'],
  [/(facebook\.com|fb\.watch)/i, 'FACEBOOK'], [/(twitter\.com|x\.com)\//i, 'SOCIAL'], [/spotify\.com/i, 'SPOTIFY'],
];
module.exports = async m => {
  const t = (m.text || '').trim();
  if (!/^https?:\/\/\S+$/i.test(t)) return false;
  if (m.isGroup && db.group(m.chat).autodl === false) return false;
  const hit = rules.find(([re]) => re.test(t));
  if (!hit) return false;
  const kind = hit[1], cap = title => `${title ? title + '\n\n' : ''}🌑 ${config.botName}`;
  try {
    await m.react('⏳');
    if (kind === 'tiktok') { const r = await dl.tiktok(t); await m.video(r.url, cap(r.title)); }
    else if (kind === 'youtube') {
      let done = false;
      if (process.env.DL_YTMP4_HOST) { try { const r = await dl.generic('YTMP4', t); await m.video(r.url, cap(r.title)); done = true; } catch {} }
      if (!done) { const r = await dl.ytmp3(t); await m.audio(r.url); await m.reply(`🎵 ${r.title || 'Audio'}\n🌑 ${config.botName}`); }
    }
    else if (kind === 'SPOTIFY') { const r = await dl.generic('SPOTIFY', t); await m.audio(r.url); await m.reply(`🎵 ${r.title || 'Audio'}\n🌑 ${config.botName}`); }
    else { const r = await dl.generic(kind, t); await m.video(r.url, cap(r.title)); }
  } catch (e) {
    if (!m.isGroup) await m.reply('❌ ' + e.message); // en groupe on reste silencieux
  }
  return true;
};
