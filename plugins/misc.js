const { cmd } = require('../system/commands');
const config = require('../config');
const { getBuf } = require('../lib/functions');
const { num, target } = require('../lib/utils');
const X = { cat: 'misc' };

cmd({ ...X, name: 'sticker', alias: ['s'], wa: true, desc: 'Image/vidéo en sticker' }, async m => {
  if (!/image|video|sticker/i.test(m.mediaType || '')) return m.reply('📎 Envoie ou réponds à une image/vidéo avec cette commande.');
  const { Sticker } = require('wa-sticker-formatter');
  const s = new Sticker(await m.download(), { pack: config.botName, author: 'Shadow', type: 'full', quality: 60 });
  m.send({ sticker: await s.toBuffer() }, { quoted: undefined });
});
cmd({ ...X, name: 'pp', wa: true, desc: 'Photo de profil' }, async m => {
  const u = await m.sock.profilePictureUrl(target(m) || m.sender, 'image').catch(() => null);
  u ? m.image(u, '🖼️ Photo de profil') : m.reply('Aucune photo disponible.');
});
cmd({ ...X, name: 'wame', desc: 'Lien wa.me' }, m => m.reply(`https://wa.me/${m.platform === 'wa' ? num(target(m) || m.sender) : m.q.replace(/\D/g, '')}`));
cmd({ ...X, name: 'say', desc: 'Faire répéter le bot' }, m => m.q ? m.reply(m.q) : m.reply('Usage : say <texte>'));
cmd({ ...X, name: 'tts', desc: 'Synthèse vocale (tts fr bonjour)' }, async m => {
  const lang = /^[a-z]{2}$/.test(m.args[0] || '') ? m.args[0] : 'fr';
  const t = (/^[a-z]{2}$/.test(m.args[0] || '') ? m.args.slice(1) : m.args).join(' ');
  if (!t) return m.reply('Usage : tts <langue> <texte>');
  m.audio(await getBuf(`https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${lang}&q=${encodeURIComponent(t.slice(0, 200))}`));
});
cmd({ ...X, name: 'del', alias: ['delete'], wa: true, desc: 'Supprimer un message (réponds-y)' }, async m => {
  if (!m.quoted) return m.reply('Réponds au message à supprimer.');
  await m.send({ delete: m.quoted.key });
});
