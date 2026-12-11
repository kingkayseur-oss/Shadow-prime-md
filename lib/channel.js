// Fait apparaître « Transféré » + nom de la chaîne + bouton « Voir la chaîne » sur les messages du bot
const config = require('../config');
const { log } = require('./logger');
const state = { info: null, busy: false };

const resolve = async sock => {
  if (state.info || state.busy) return;
  state.busy = true;
  try {
    let jid = config.channelJid;
    if (!jid) {
      const code = config.channelLink.split('?')[0].split('/').filter(Boolean).pop();
      jid = (await sock.newsletterMetadata('invite', code)).id;
    }
    state.info = { jid, name: config.channelName };
    log(`📢 Chaîne liée : ${jid}`);
  } catch (e) { log('⚠️ Chaîne introuvable :', e.message, '(tu peux mettre CHANNEL_JID dans .env)'); }
  state.busy = false;
};
const fwd = () => state.info ? {
  isForwarded: true, forwardingScore: 999,
  forwardedNewsletterMessageInfo: { newsletterJid: state.info.jid, newsletterName: state.info.name, serverMessageId: 143 },
} : undefined;
module.exports = { state, resolve, fwd };
