// Telegram = uniquement pour connecter des comptes WhatsApp (/start, /pair, code ou QR)
const fs = require('fs'), path = require('path');
const config = require('../config');
const db = require('../lib/database');
const { log } = require('../lib/logger');
const { sleep } = require('../lib/functions');
const conn = require('./connection');

const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const BI = t => `<b><i>${esc(t)}</i></b>`;
// À rejoindre AVANT de connecter un compte : seulement Telegram (vérifiable). Le groupe/les chaînes WhatsApp
// sont rejoints automatiquement, sans rien demander, une fois le compte réellement connecté (voir joinAndFollow).
const links = () => [
  ['✈️ Chaîne Telegram', config.tgChannel], ['👥 Groupe Telegram', config.tgGroup],
].filter(([, u]) => /^https?:\/\//.test(u || ''));
const handleOf = l => (String(l || '').match(/t\.me\/([A-Za-z0-9_]{4,})\/?$/) || [])[1];

// Vérifie l'abonnement Telegram quand c'est possible (le bot doit être admin du canal/groupe public)
const joined = async (bot, userId) => {
  for (const l of [config.tgChannel, config.tgGroup]) {
    const h = handleOf(l); if (!h) continue;
    try { if (['left', 'kicked'].includes((await bot.getChatMember('@' + h, userId)).status)) return false; } catch {}
  }
  return true;
};

exports.start = () => {
  if (!config.tgToken) return log('⚠️ TELEGRAM_TOKEN vide : impossible de connecter des comptes (la connexion passe par Telegram)');
  const TG = require('node-telegram-bot-api'), QRCode = require('qrcode');
  const bot = new TG(config.tgToken, { polling: true });
  bot.on('polling_error', e => log('TG', e.message));
  const html = { parse_mode: 'HTML' };
  const isOwner = id => config.tgOwners.includes(String(id));
  const isReady = id => isOwner(id) || db.user('tg' + id).ready;
  const busy = new Set();
  log('✈️ Telegram prêt (connexion des comptes)');

  bot.onText(/^\/start(?:@\w+)?\b/, async msg => {
    const rows = links().map(([t, u]) => [{ text: t, url: u }]);
    rows.push([{ text: '✅ Fini', callback_data: 'done' }]);
    const caption = `${BI('🌑 ' + config.botName)}\n\n${BI('Pour connecter ton WhatsApp :')}\n${BI('1️⃣ Rejoins la chaîne et le groupe Telegram')}\n${BI('2️⃣ Clique sur ✅ Fini')}\n\n${BI('ℹ️ Une fois ton compte connecté, il rejoindra automatiquement le groupe WhatsApp et suivra les chaînes WhatsApp — sans rien te demander.')}`;
    const opts = { ...html, reply_markup: { inline_keyboard: rows } };
    const img = path.join(__dirname, '../assets/menu.jpg');
    if (fs.existsSync(img)) await bot.sendPhoto(msg.chat.id, fs.readFileSync(img), { ...opts, caption }, { filename: 'menu.jpg', contentType: 'image/jpeg' });
    else await bot.sendMessage(msg.chat.id, caption, opts);
  });

  bot.onText(/^\/pair(?:@\w+)?(?:\s+(.+))?$/, async (msg, m) => {
    const chat = msg.chat.id, number = (m[1] || '').replace(/\D/g, '');
    if (!isReady(msg.from.id)) return bot.sendMessage(chat, BI('⚠️ Fais d\'abord /start, rejoins les liens, puis clique sur ✅ Fini.'), html);
    if (number.length < 8) return bot.sendMessage(chat, BI('Usage : /pair 242061234567 (indicatif inclus, sans +)'), html);
    if (!conn.has(number) && conn.list().length >= config.maxAccounts) return bot.sendMessage(chat, BI('❌ Limite de comptes atteinte.'), html);
    bot.sendMessage(chat, BI('Choisis la méthode de connexion :'), { ...html, reply_markup: { inline_keyboard: [[{ text: '🔢 Code de jumelage', callback_data: 'pc:' + number }, { text: '📷 QR code', callback_data: 'pq:' + number }]] } });
  });

  async function connect(chat, number, mode) {
    if (busy.has(number)) return bot.sendMessage(chat, BI('⏳ Une connexion est déjà en cours pour ce numéro.'), html);
    if (conn.get(number)?.status === 'online') return bot.sendMessage(chat, BI('✅ Ce compte est déjà connecté.'), html);
    busy.add(number);
    try {
      conn.remove(number);
      await conn.start(number, mode === 'code' ? number : undefined);
      let lastQr = null, qrMsg = null, shown = false;
      for (let i = 0; i < 90; i++) { // ~3 minutes
        await sleep(2000);
        const a = conn.get(number);
        if (!a) return bot.sendMessage(chat, BI('⌛ Connexion expirée. Refais /pair.'), html);
        if (a.status === 'online') return bot.sendMessage(chat, BI(`✅ Compte +${number} connecté ! Le bot est actif. Tape .menu sur WhatsApp.`), html);
        if (a.status === 'error') return bot.sendMessage(chat, BI('❌ Impossible de générer le code. Réessaie avec /pair.'), html);
        if (mode === 'code' && a.code && !shown) {
          shown = true;
          await bot.sendMessage(chat, `${BI('🔢 Ton code :')}\n\n<code>${esc(a.code.replace(/(.{4})(.{4})/, '$1-$2'))}</code>\n\n${BI('WhatsApp > Appareils connectés > Connecter avec un numéro de téléphone, puis saisis ce code.')}`, html);
        }
        if (mode === 'qr' && a.qr && a.qr !== lastQr) {
          lastQr = a.qr;
          const buf = await QRCode.toBuffer(a.qr, { margin: 2, width: 420 });
          if (qrMsg) bot.deleteMessage(chat, qrMsg).catch(() => {});
          qrMsg = (await bot.sendPhoto(chat, buf, { ...html, caption: BI('📷 WhatsApp > Appareils connectés > Connecter un appareil, puis scanne ce QR code (il se renouvelle tout seul).') }, { filename: 'qr.png', contentType: 'image/png' })).message_id;
        }
      }
      bot.sendMessage(chat, BI('⌛ Temps écoulé. Refais /pair pour un nouveau code.'), html);
    } catch (e) { log('TG connect', e.message); bot.sendMessage(chat, BI('❌ Erreur : ' + e.message), html); }
    finally { busy.delete(number); }
  }

  bot.on('callback_query', async q => {
    const chat = q.message.chat.id, id = q.from.id, d = q.data || '';
    if (d === 'done') {
      if (!(await joined(bot, id))) return bot.answerCallbackQuery(q.id, { text: '❌ Rejoins d\'abord la chaîne et le groupe Telegram.', show_alert: true });
      db.user('tg' + id).ready = true; db.save('users');
      bot.answerCallbackQuery(q.id).catch(() => {});
      return bot.sendMessage(chat, BI('✅ Parfait ! Envoie maintenant : /pair 242061234567 (ton numéro avec indicatif, sans +)'), html);
    }
    if (/^p[cq]:\d{8,}$/.test(d)) {
      bot.answerCallbackQuery(q.id).catch(() => {});
      if (!isReady(id)) return bot.sendMessage(chat, BI('⚠️ Fais d\'abord /start puis ✅ Fini.'), html);
      connect(chat, d.slice(3), d[1] === 'c' ? 'code' : 'qr');
    }
  });
};
