const config = require('../config');
const { num } = require('./utils');
const { baileys: logger } = require('./logger');
const { fwd } = require('./channel');
const { foot, bold } = require('./footer');
const { getLang, translate } = require('./i18n');
const buf = u => (typeof u === 'string' ? { url: u } : u);

exports.fromWa = (B, sock, msg, acc) => {
  const chat = msg.key.remoteJid;
  const c = B.normalizeMessageContent(msg.message) || {};
  const type = Object.keys(c)[0] || '';
  const inner = c[type] || {};
  const ci = inner.contextInfo || {};
  const isGroup = chat.endsWith('@g.us');
  const lang = getLang(acc);
  const me = B.jidNormalizedUser(sock.user.id);
  const sender = msg.key.fromMe ? me : B.jidNormalizedUser(isGroup ? msg.key.participant : chat);
  const qm = ci.quotedMessage ? B.normalizeMessageContent(ci.quotedMessage) : null;
  const qt = qm ? Object.keys(qm)[0] : '';
  const quoted = qm ? {
    type: qt, sender: ci.participant, text: qm.conversation || qm[qt]?.text || qm[qt]?.caption || '',
    key: { remoteJid: chat, id: ci.stanzaId, participant: ci.participant, fromMe: num(ci.participant) === num(me) },
    message: ci.quotedMessage,
  } : null;
  return {
    platform: 'wa', acc, lang: getLang(acc), sock, me, key: msg.key, chat, isGroup, sender, uid: num(sender),
    pushName: msg.pushName || '', text: c.conversation || inner.text || inner.caption || '', type,
    mediaType: quoted ? quoted.type : type, quoted, mentions: ci.mentionedJid || [],
    ts: Number(msg.messageTimestamp || 0) * 1000 || Date.now(),
    isOwner: !!msg.key.fromMe || config.owners.includes(num(sender)),
    send: async (content, opts) => {
      const special = content.delete || content.react || content.sticker || content.poll || content.forward;
      const c = { ...content };
      if (!special && c.text) c.text = foot(bold(await translate(c.text, lang)));
      if (!special && c.caption) c.caption = foot(bold(await translate(c.caption, lang)));
      return sock.sendMessage(chat, special ? content : { ...c, contextInfo: { ...fwd(), ...content.contextInfo } }, opts);
    },
    reply: async (text, mentions) => sock.sendMessage(chat, { text: foot(bold(await translate(text, lang))), mentions, contextInfo: fwd() }, { quoted: msg }),
    image: async (u, caption, mentions) => sock.sendMessage(chat, { image: buf(u), caption: foot(bold(await translate(caption, lang))), mentions, contextInfo: fwd() }, { quoted: msg }),
    video: async (u, caption, mentions, gif) => sock.sendMessage(chat, { video: buf(u), caption: foot(bold(await translate(caption, lang))), mentions, gifPlayback: !!gif, contextInfo: fwd() }, { quoted: msg }),
    audio: u => sock.sendMessage(chat, { audio: buf(u), mimetype: 'audio/mpeg', contextInfo: fwd() }, { quoted: msg }),
    react: e => sock.sendMessage(chat, { react: { text: e, key: msg.key } }),
    downloadOf: m2 => B.downloadMediaMessage(m2, 'buffer', {}, { logger, reuploadRequest: sock.updateMediaMessage }),
    download: () => B.downloadMediaMessage(quoted ? { key: quoted.key, message: quoted.message } : msg, 'buffer', {}, { logger, reuploadRequest: sock.updateMediaMessage }),
  };
};

exports.fromTg = (bot, tm) => {
  const chat = tm.chat.id, sender = String(tm.from.id), rq = tm.reply_to_message;
  return {
    platform: 'tg', acc: 'telegram', bot, chat, isGroup: tm.chat.type !== 'private', sender, uid: 'tg' + sender,
    pushName: tm.from.first_name || '', text: tm.text || tm.caption || '', mentions: [],
    quoted: rq ? { sender: String(rq.from.id), text: rq.text || rq.caption || '' } : null,
    ts: tm.date * 1000, isOwner: config.tgOwners.includes(sender),
    reply: t => bot.sendMessage(chat, foot(t, true), { reply_to_message_id: tm.message_id }),
    image: (u, c) => bot.sendPhoto(chat, u, { caption: foot(c, true) }),
    video: (u, c) => bot.sendVideo(chat, u, { caption: foot(c, true) }),
    audio: u => bot.sendAudio(chat, u),
    react: async () => {},
  };
};
