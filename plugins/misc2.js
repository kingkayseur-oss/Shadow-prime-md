const { cmd } = require('../system/commands');
const config = require('../config');
const viewOnce = require('../lib/cache').viewOnce;
const X = { cat: 'misc' };

cmd({ ...X, name: 'take', alias: ['wm'], wa: true, desc: 'Changer le nom d\'un sticker (take pack | auteur)' }, async m => {
  if (!/sticker/i.test(m.mediaType || '')) return m.reply(`📎 Réponds à un sticker : ${m.prefix}take pack | auteur`);
  const [pack, author] = (m.q || '').split('|').map(s => s.trim());
  const { Sticker } = require('wa-sticker-formatter');
  const s = new Sticker(await m.download(), { pack: pack || m.pushName || config.botName, author: author || config.botName, type: 'full', quality: 60 });
  m.send({ sticker: await s.toBuffer() });
});
cmd({ ...X, name: 'vv', alias: ['viewonce', 'reveal'], wa: true, desc: 'Ouvrir une photo/vidéo à vue unique et la renvoyer normalement' }, async m => {
  if (!m.quoted) return m.reply(`📎 Réponds à un message "vue unique" avec ${m.prefix}vv`);
  const t = m.quoted.type || '';
  if (!/image|video|audio/i.test(t)) return m.reply('Ce message n\'est ni une photo, ni une vidéo, ni un audio.');
  const orig = viewOnce.get(m.quoted.key.id); // WhatsApp vide la clé du média dans une réponse : on reprend le message d'origine
  let buf;
  try { buf = orig ? await m.downloadOf(orig) : await m.download(); }
  catch (e) {
    if (/media key/i.test(e.message)) return m.reply('😕 Je n\'ai pas reçu ce message en direct (bot hors ligne à ce moment-là, ou déjà ouvert). .vv marche seulement pour les "vue unique" reçues pendant que le bot est en ligne.');
    throw e;
  }
  if (/image/i.test(t)) return m.send({ image: buf, caption: m.quoted.text || '👁️ Vue unique ouverte' });
  if (/video/i.test(t)) return m.send({ video: buf, caption: m.quoted.text || '👁️ Vue unique ouverte' });
  return m.send({ audio: buf, mimetype: 'audio/ogg; codecs=opus', ptt: true });
});
cmd({ ...X, name: 'toimg', alias: ['toimage'], wa: true, desc: 'Sticker en image' }, async m => {
  if (!/sticker/i.test(m.mediaType || '')) return m.reply('📎 Réponds à un sticker avec cette commande.');
  const png = await require('sharp')(await m.download()).png().toBuffer();
  m.image(png, '🖼️');
});
cmd({ ...X, name: 'tourl', wa: true, desc: 'Image/vidéo/audio en lien (catbox)' }, async m => {
  const t = m.mediaType || '';
  if (!/image|video|audio|sticker/i.test(t)) return m.reply('📎 Envoie ou réponds à un média avec cette commande.');
  const ext = /image/i.test(t) ? 'jpg' : /video/i.test(t) ? 'mp4' : /audio/i.test(t) ? 'mp3' : 'webp';
  const fd = new FormData(); fd.append('reqtype', 'fileupload'); fd.append('fileToUpload', new Blob([await m.download()]), `file.${ext}`);
  const r = await fetch('https://catbox.moe/user/api.php', { method: 'POST', body: fd }), url = (await r.text()).trim();
  if (!/^https?:\/\//.test(url)) throw new Error('Envoi impossible');
  m.reply('🔗 ' + url);
});
cmd({ ...X, name: 'readmore', desc: 'Texte avec "Lire la suite" (readmore avant | après)' }, m => {
  const [a, b] = (m.q || '').split('|');
  if (!a || !b) return m.reply(`Usage : ${m.prefix}readmore texte visible | texte caché`);
  m.reply(a.trim() + '\u200e'.repeat(4001) + b.trim());
});
