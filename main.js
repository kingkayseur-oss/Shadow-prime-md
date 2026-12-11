const config = require('./config');
const db = require('./lib/database');
const { get } = require('./system/commands');
const { antilink, antispam, antiimage } = require('./system/events');
const autodl = require('./system/autodl');
const prompts = require('./lib/prompts');
const { isAdminIn, groupMeta } = require('./lib/utils');
const { isSudo } = require('./lib/sudo');
const { log } = require('./lib/logger');

exports.handle = async m => {
  try {
    const user = db.user(m.uid);
    if (m.pushName) user.name = m.pushName;
    if (await antilink(m)) return;
    if (await antiimage(m)) return;
    await antispam(m);
    if (prompts.feed(m)) return; // réponse à une question posée par le bot
    const text = (m.text || '').trim();
    if (!user.banned && (db.get('settings').mode !== 'self' || m.isOwner) && await autodl(m)) return;
    const prefix = db.get('settings').prefix || config.prefix;
    const pre = [prefix, ...(m.platform === 'tg' ? ['/'] : [])].find(p => text.startsWith(p));
    if (!pre) return;
    const [raw, ...args] = text.slice(pre.length).trim().split(/\s+/);
    const c = get((raw || '').toLowerCase().split('@')[0]);
    if (!c) return;
    if (user.banned && !m.isOwner) return;
    if (db.get('settings').mode === 'self' && !m.isOwner) return;
    Object.assign(m, { args, q: args.join(' '), prefix: pre, command: c.name });
    if (c.owner && !m.isOwner && !isSudo(m)) return m.reply('*⛔ Réservé au propriétaire.*');
    if (c.wa && m.platform !== 'wa') return m.reply('*⚠️ Disponible uniquement sur WhatsApp.*');
    if (c.group && !m.isGroup) return m.reply('*👥 Commande réservée aux groupes.*');
    if (c.admin || c.botAdmin) {
      const meta = await groupMeta(m.sock, m.chat);
      if (c.admin && !m.isOwner && !isAdminIn(meta, m.sender)) return m.reply('*🛡️ Réservé aux admins du groupe.*');
      if (c.botAdmin && !isAdminIn(meta, m.me)) return m.reply('*🤖 Je dois être admin pour faire ça.*');
    }
    user.count++;
    db.save('users');
    if (m.platform === 'wa') { // options du propriétaire : lecture auto, "écrit..."
      const st = db.get('settings');
      if (st.autoread) m.sock.readMessages([m.key]).catch(() => {});
      if (st.autotyping) m.sock.sendPresenceUpdate('composing', m.chat).catch(() => {});
      if (st.autorecording) m.sock.sendPresenceUpdate('recording', m.chat).catch(() => {});
    }
    await c.fn(m);
  } catch (e) {
    log('ERR', m.command, e.message);
    m.reply('*❌ Erreur :* ' + e.message).catch(() => {});
  }
};
