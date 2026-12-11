const { cmd } = require('../system/commands');
const { getJson } = require('../lib/functions');
const T = { cat: 'tools' };

cmd({ ...T, name: 'ytsearch', alias: ['yts'], desc: 'Chercher sur YouTube (sans télécharger)' }, async m => {
  if (!m.q) return m.reply(`Usage : ${m.prefix}ytsearch <recherche>`);
  const l = (await require('yt-search')(m.q)).videos.slice(0, 6);
  if (!l.length) return m.reply('Aucun résultat.');
  m.reply('🔍 ' + l.map((v, i) => `${i + 1}. ${v.title} (${v.timestamp})\n${v.url}`).join('\n\n'));
});
cmd({ ...T, name: 'verse', alias: ['biblesearch'], desc: 'Verset biblique (verse jean 3:16)' }, async m => {
  if (!m.q) return m.reply(`Usage : ${m.prefix}verse jean 3:16`);
  const r = await getJson(`https://bible-api.com/${encodeURIComponent(m.q)}?translation=web`).catch(() => null);
  if (!r?.text) return m.reply('Référence introuvable. Exemple : verse john 3:16 (en anglais).');
  m.reply(`📖 *${r.reference}*\n\n${r.text.trim()}`);
});
