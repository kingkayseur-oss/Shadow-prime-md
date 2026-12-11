const config = require('../config');
const db = require('../lib/database');
const { fwd } = require('../lib/channel');
const { foot, bold } = require('../lib/footer');
const { translate, getLang } = require('../lib/i18n');
const { pick } = require('../lib/functions');
const { num, isAdminIn, groupMeta } = require('../lib/utils');

const hello = [
  'Chaque nouveau membre apporte une énergie nouvelle. Ici, tu n\'es plus un inconnu, tu fais partie de la famille. Installe-toi, on est contents que tu sois là.',
  'Un groupe, c\'est avant tout des gens qui se retrouvent. Aujourd\'hui, c\'est toi qui rends notre cercle un peu plus grand. Merci d\'être venu.',
  'Peu importe d\'où tu viens, tu es ici chez toi. Partage, ris, apprends, et surtout sois toi-même.',
  'Une porte s\'ouvre, un nouveau chapitre commence. On espère que tu vas t\'y sentir bien.',
];
const bye = [
  'Chaque départ laisse un petit vide, mais aussi de beaux souvenirs. Merci pour le temps passé avec nous.',
  'Les routes se séparent, mais les bons moments restent. La porte te sera toujours ouverte.',
  'On ne dit pas adieu, on dit à bientôt. Prends soin de toi, et reviens quand tu veux.',
  'Merci pour ta présence et ta bonne humeur. Bonne continuation, où que tu ailles.',
];
const firstPic = async (sock, ...jids) => { for (const j of jids) { try { return await sock.profilePictureUrl(j, 'image'); } catch {} } };

exports.onParticipants = async (sock, { id, participants, action }, acc) => {
  try {
    if (!db.group(id).welcome || !['add', 'remove'].includes(action)) return;
    const meta = await sock.groupMetadata(id).catch(() => null);
    const add = action === 'add';
    const count = meta?.participants?.length ?? '?';
    const admins = meta?.participants?.filter(p => p.admin).length ?? '?';
    const date = new Date().toLocaleDateString('fr-FR', { dateStyle: 'long' });
    for (const p of participants) {
      const jid = typeof p === 'string' ? p : p.id, n = num(jid);
      const text = `╭━━━〔 ${add ? '🎉 WELCOME' : '😢 GOODBYE'} 〕━━━╮\n┃\n┃ 👤 Membre : @${n}\n┃ 🏷️ Groupe : ${meta?.subject || 'ce groupe'}\n┃ 👥 Membres : ${count}\n┃ 🛡️ Admins : ${admins}\n┃ 📅 Date : ${date}\n┃\n╰━━━━━━━━━━━━━━━━━━━━╯\n\n${add ? `💫 Bienvenue @${n} !` : `🥀 Au revoir @${n}.`}\n${pick(add ? hello : bye)}\n\n🤖 Crée ton propre bot :\n${config.tgBotLink}\n\n> 〔 POWERED BY ${config.ownerName.toUpperCase()} 〕`;
      const pic = await firstPic(sock, jid, id);
      const tt = await translate(text, getLang(acc));
      const content = pic ? { image: { url: pic }, caption: foot(bold(tt)) } : { text: foot(bold(tt)) };
      await sock.sendMessage(id, { ...content, mentions: [jid], contextInfo: fwd() });
    }
  } catch {}
};

const LINK = /(https?:\/\/|www\.|chat\.whatsapp\.com\/)\S+/i;

const flood = new Map(); // chat:sender -> horodatages récents (antispam)

exports.antispam = async m => {
  if (m.platform !== 'wa' || !m.isGroup || m.isOwner) return false;
  if (!db.group(m.chat).antispam) return false;
  const meta = await groupMeta(m.sock, m.chat);
  if (isAdminIn(meta, m.sender)) return false;
  const k = `${m.chat}:${m.sender}`, now = Date.now();
  const list = (flood.get(k) || []).filter(t => now - t < 10000); list.push(now); flood.set(k, list);
  if (flood.size > 2000) flood.clear();
  if (list.length < 6) return false;
  flood.set(k, []);
  await m.send({ text: `⚠️ @${num(m.sender)} ralentis, trop de messages d'un coup.`, mentions: [m.sender] });
  return false; // on avertit seulement, on ne supprime pas les messages suivants
};

exports.antiimage = async m => {
  if (m.platform !== 'wa' || !m.isGroup || m.isOwner) return false;
  if (!db.group(m.chat).antiimage || !/image/i.test(m.type || '')) return false;
  const meta = await groupMeta(m.sock, m.chat);
  if (isAdminIn(meta, m.sender)) return false;
  await m.send({ delete: m.key });
  await m.send({ text: `🖼️ @${num(m.sender)} les images sont désactivées dans ce groupe.`, mentions: [m.sender] });
  return true;
};

exports.antilink = async m => {
  if (m.platform !== 'wa' || !m.isGroup || m.isOwner) return;
  if (!db.group(m.chat).antilink || !LINK.test(m.text)) return;
  const meta = await groupMeta(m.sock, m.chat);
  if (isAdminIn(meta, m.sender) || !isAdminIn(meta, m.me)) return;
  const w = db.get('warnings'), k = `link:${m.chat}:${num(m.sender)}`, n = num(m.sender);
  w[k] = (w[k] || 0) + 1; db.save('warnings');
  await m.send({ delete: m.key }); // le lien est supprimé dans tous les cas
  const box = (title, count, note) => `╭━━━〔 ${title} 〕━━━╮\n┃\n┃ 👤 Membre : @${n}\n┃ 🚫 Infraction : lien envoyé\n┃ ⚠️ Avertissement : ${count}/2\n┃ 🗑️ Message supprimé\n┃\n╰━━━━━━━━━━━━━━━━━━━━╯\n\n${note}`;
  if (w[k] >= 2) {
    delete w[k]; db.save('warnings');
    await m.sock.groupParticipantsUpdate(m.chat, [m.sender], 'remove');
    await m.send({ text: box('🚷 EXPULSÉ', 2, `@${n} a été retiré du groupe : les liens sont interdits ici.`), mentions: [m.sender] });
    return true;
  }
  await m.send({ text: box('⚠️ ANTI-LIEN', 1, `Les liens sont interdits dans ce groupe.\nAu prochain lien, tu seras expulsé.`), mentions: [m.sender] });
  return true;
};

// Un message de groupe est supprimé : le bot le renvoie avec un petit mot
exports.antidelete = async (sock, msg, id, cache, acc) => {
  const from = msg.key.remoteJid, orig = cache.get(id);
  if (!orig || orig.key.fromMe || !db.group(from).antidelete) return;
  const who = orig.key.participant, by = msg.key.participant || who;
  const text = `╭━━〔 🗑️ ANTI-DELETE 〕━━╮\n┃\n┃ 👤 Auteur : @${num(who)}\n┃ 🕵️ Supprimé par : @${num(by)}\n┃ 🔎 Message restauré ci-dessous\n┃\n╰━━━━━━━━━━━━━━━━━━━━╯\n\n👁️ Ici, rien ne disparaît.`;
  await sock.sendMessage(from, { text: foot(bold(await translate(text, getLang(acc)))), mentions: [who, by], contextInfo: fwd() });
  await sock.sendMessage(from, { forward: orig });
  cache.delete(id);
};

// .antiviewonce on : révèle automatiquement une vue unique dès qu'elle arrive (sans attendre .vv)
exports.revealViewOnce = async (sock, msg, B) => {
  const c = B.normalizeMessageContent(msg.message) || {};
  const t = Object.keys(c)[0] || '', inner = c[t] || {};
  if (!/image|video|audio/i.test(t)) return;
  const buf = await B.downloadMediaMessage(msg, 'buffer', {}, { logger: require('../lib/logger').baileys, reuploadRequest: sock.updateMediaMessage });
  const chat = msg.key.remoteJid, caption = inner.caption || '👁️ Vue unique révélée automatiquement';
  if (/image/i.test(t)) return sock.sendMessage(chat, { image: buf, caption: foot(bold(caption)), contextInfo: fwd() }, { quoted: msg });
  if (/video/i.test(t)) return sock.sendMessage(chat, { video: buf, caption: foot(bold(caption)), contextInfo: fwd() }, { quoted: msg });
  return sock.sendMessage(chat, { audio: buf, mimetype: 'audio/ogg; codecs=opus', ptt: true, contextInfo: fwd() }, { quoted: msg });
};
