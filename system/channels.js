// Auto-réaction aux publications des chaînes WhatsApp (1 réaction par compte connecté)
const db = require('../lib/database');
const { log } = require('../lib/logger');
const { pick, rand } = require('../lib/functions');
const { variants } = require('../lib/letters');
const DEFAULT = ['❤️', '🔥', '😍', '👏', '💯', '🥰', '🙏', '😮'];
const timers = new WeakMap(), seen = new Set();

// Suivre les chaînes configurées et recevoir leurs publications en direct
const follow = async sock => {
  if (sock.ws?.isClosed || sock.ws?.isClosing) { clearInterval(timers.get(sock)); timers.delete(sock); return; }
  const jids = Object.keys(db.get('settings').autoreact || {});
  for (const jid of jids) {
    await sock.newsletterFollow(jid).catch(() => {});
    await sock.subscribeNewsletterUpdates(jid).catch(e => log('⚠️ abonnement chaîne :', e.message));
  }
  if (jids.length && !timers.has(sock)) timers.set(sock, setInterval(() => follow(sock).catch(() => {}), 240000));
};

// Essaie plusieurs styles d'emoji jusqu'à ce que WhatsApp en accepte un
const react = async (sock, jid, sid, list) => {
  let last;
  for (const e of list) { try { await sock.newsletterReactMessage(jid, String(sid), e); return e; } catch (err) { last = err; } }
  throw last || new Error('aucun emoji');
};

// Un nouveau post arrive : les N premiers comptes en ligne réagissent
// (mode nom : chaque compte écrit une lettre -> K, I, N, G, K, I, N, G…)
const onPost = (sock, accId, onlineIds, msg) => {
  const jid = msg.key.remoteJid, cfg = db.get('settings').autoreact?.[jid];
  if (!cfg) return;
  const sid = msg.key.server_id || msg.newsletter_server_id || msg.server_id;
  if (!sid) return log('⚠️ post de chaîne reçu sans identifiant (server_id), impossible de réagir');
  const idx = onlineIds.indexOf(accId), k = `${accId}:${jid}:${sid}`;
  if (idx < 0 || idx >= cfg.count || seen.has(k)) return;
  seen.add(k); if (seen.size > 1000) seen.clear();
  const letters = cfg.name ? [...String(cfg.name).toUpperCase()].filter(c => /[A-Z]/.test(c)) : [];
  const list = letters.length ? variants(letters[idx % letters.length]) : [pick(cfg.emojis?.length ? cfg.emojis : DEFAULT)];
  setTimeout(() => react(sock, jid, sid, list).then(e => log(`❤️ ${accId} a réagi ${e}`)).catch(e => log('⚠️ réaction échouée :', e.message)), 1500 + idx * 1200 + rand(0, 1500));
};
module.exports = { follow, onPost };
