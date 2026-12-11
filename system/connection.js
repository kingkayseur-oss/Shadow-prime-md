const fs = require('fs'), path = require('path');
const config = require('../config');
const { baileys: logger, log } = require('../lib/logger');
const { fromWa } = require('../lib/message');
const events = require('./events');
const channel = require('../lib/channel');
const i18n = require('../lib/i18n');
const channels = require('./channels');
const { rand, sleep, pick } = require('../lib/functions');
const db = require('../lib/database');
const { foot, bold } = require('../lib/footer');
const { all } = require('./commands');
const { handle } = require('../main');

const { peekMeta, dropMeta } = require('../lib/utils');
const accounts = new Map();
const cache = new Map();
const viewOnceCache = require('../lib/cache').viewOnce;
const isViewOnce = (B, raw) => { if (!raw) return false; if (raw.viewOnceMessage || raw.viewOnceMessageV2 || raw.viewOnceMessageV2Extension) return true; const c = B.normalizeMessageContent(raw) || {}; return !!c[Object.keys(c)[0]]?.viewOnce; }; // derniers messages de groupe (pour l'anti-suppression)
let B;
const load = async () => {
  if (B) return B;
  const mod = await import('@whiskeysockets/baileys');
  return (B = { ...(mod.default && typeof mod.default === 'object' ? mod.default : {}), ...mod });
};

let versionP;
const getVersion = B => (versionP ||= Promise.resolve(B.fetchLatestBaileysVersion()).then(r => r.version).catch(() => { versionP = null; return undefined; })); // demandée UNE fois, pas à chaque compte
const BASE = +(process.env.RECONNECT_BASE_MS || 2000);
const cleanup = s => { try { s?.ev?.removeAllListeners(); } catch {} try { s?.end?.(undefined); } catch {} }; // libère l'ancienne connexion (sinon elle reste en mémoire)

// Avant de connecter un nouveau compte : mémoire et nombre de comptes déjà présents
function canAddAccount(id) {
  if (!accounts.has(id) && accounts.size >= config.maxAccounts) return `Limite de ${config.maxAccounts} comptes atteinte.`;
  if (config.maxRamMb > 0) { // désactivé par défaut ; actif seulement si TOI tu as mis MAX_RAM_MB dans .env
    const mb = process.memoryUsage().rss / 1048576;
    if (mb > config.maxRamMb) return `Mémoire presque pleine (${mb.toFixed(0)} Mo utilisés, limite ${config.maxRamMb} Mo) : impossible de connecter un nouveau compte pour le moment.`;
  }
  return null;
}

async function start(id, phone) {
  const B = await load();
  const dir = path.join(config.sessionDir, id);
  const prev = accounts.get(id);
  if (prev) { clearTimeout(prev.timer); prev.timer = null; if (prev.sock) cleanup(prev.sock); }
  const { state, saveCreds } = await B.useMultiFileAuthState(dir);
  const version = await getVersion(B);
  const sock = (B.makeWASocket || B.default)({
    ...(version ? { version } : {}), auth: state, logger, browser: B.Browsers.ubuntu('Chrome'),
    markOnlineOnConnect: false, syncFullHistory: false, shouldSyncHistoryMessage: () => false, generateHighQualityLinkPreview: false,
    keepAliveIntervalMs: 25000, connectTimeoutMs: 60000, defaultQueryTimeoutMs: 60000,
    cachedGroupMetadata: async jid => peekMeta(jid), getMessage: async () => undefined,
  });
  const acc = prev || { id };
  // Avant le jumelage, une reconnexion silencieuse (pas une nouvelle demande de l'utilisateur) garde le code/QR déjà affiché : WhatsApp ferme la connexion juste après avoir émis le code, c'est normal, et il reste valable.
  const keep = prev && !prev.registered && !phone;
  Object.assign(acc, { sock, status: 'connecting', code: keep ? prev.code : null, qr: keep ? prev.qr : null, mode: phone ? 'code' : (prev?.mode || 'qr'), since: Date.now(), registered: !!state.creds.registered });
  accounts.set(id, acc);
  if (!state.creds.registered) acc.justPaired = true; // nouvelle connexion : on enverra le message de bienvenue

  if (!state.creds.registered && phone) {
    setTimeout(async () => {
      try { acc.code = await sock.requestPairingCode(phone); acc.status = 'pairing'; }
      catch (e) { acc.status = 'error'; log(`❌ ${id} pairing:`, e.message); }
    }, 3000);
  }
  sock.ev.on('creds.update', saveCreds);
  sock.ev.on('connection.update', ({ connection, lastDisconnect, qr }) => {
    if (acc.sock !== sock) return; // événement d'une ancienne connexion
    if (qr && acc.mode === 'qr' && !state.creds.registered) Object.assign(acc, { qr, status: 'qr' });
    if (connection === 'open') {
      const number = B.jidNormalizedUser(sock.user.id).split('@')[0];
      Object.assign(acc, { status: 'online', code: null, qr: null, number, fails: 0, since: Date.now(), registered: true });
      for (const [oid, o] of accounts) if (oid !== id && o.number === number) remove(oid); // même numéro déjà connecté ailleurs
      log(`✅ ${id} connecté (${number})`);
      channels.follow(sock).catch(() => {});
      if (acc.justPaired) { acc.justPaired = false; setTimeout(() => joinAndFollow(sock, id), 8000); channel.resolve(sock).finally(() => setTimeout(() => announce(sock, number), 2500)); setTimeout(() => askLanguage(sock, id, number), 20000); }
      else channel.resolve(sock);
    }
    if (connection === 'close') {
      if (accounts.get(id) !== acc) return;
      const code = lastDisconnect?.error?.output?.statusCode, R = B.DisconnectReason;
      cleanup(sock);
      if (code === R.loggedOut) return remove(id);
      if (!state.creds.registered) {
        // Pas encore jumelé : une coupure ici est normale (WhatsApp ferme la connexion après avoir émis le code/QR).
        // On NE supprime PAS la session : on se reconnecte en silence pour que le code déjà affiché reste valable.
        acc.unregFails = (acc.unregFails || 0) + 1;
        if (acc.unregFails > 10) { log(`❌ ${id} : jumelage non terminé après plusieurs essais`); return remove(id); }
        acc.since = Date.now();
        acc.timer = setTimeout(() => start(id).catch(e => log(id, e.message)), 1200);
        return;
      }
      if (code === R.connectionReplaced) { // le même compte est connecté ailleurs : on ne se bat pas avec l'autre connexion
        acc.status = 'replaced'; acc.since = Date.now();
        log(`⚠️ ${id} : compte ouvert ailleurs (440). Nouvel essai dans 15 min.`);
        acc.timer = setTimeout(() => start(id).catch(e => log(id, e.message)), 15 * 60000);
        return;
      }
      const fast = code === R.restartRequired; // 515 : normal après un jumelage, on repart tout de suite
      acc.fails = fast ? 0 : (acc.fails || 0) + 1;
      acc.status = 'reconnecting'; acc.since = Date.now();
      const delay = fast ? 300 : Math.min(60000, BASE * 2 ** Math.min(acc.fails, 5)) + rand(0, 800); // attente progressive : 2 s, 4 s, 8 s… max 1 min
      log(`🔄 ${id} déconnecté (${code || '?'}), reconnexion dans ${Math.round(delay / 1000)} s`);
      acc.timer = setTimeout(() => start(id).catch(e => { log(id, e.message); acc.status = 'reconnecting'; }), delay);
    }
  });
  sock.ev.on('messages.upsert', ({ messages, type }) => {
    for (const msg of messages) {
      const from = msg.key.remoteJid;
      if (isViewOnce(B, msg.message)) {
        viewOnceCache.set(msg.key.id, msg); if (viewOnceCache.size > 150) viewOnceCache.delete(viewOnceCache.keys().next().value);
        if (!msg.key.fromMe && db.get('settings').antiviewonce) events.revealViewOnce(sock, msg, B).catch(() => {}); // révèle automatiquement, sans attendre .vv
      }
      const pm = msg.message && B.normalizeMessageContent(msg.message)?.protocolMessage;
      if (pm && pm.type === 0 && pm.key?.id && from?.endsWith('@g.us')) { events.antidelete(sock, msg, pm.key.id, cache, id).catch(() => {}); continue; } // message supprimé
      if (from?.endsWith('@g.us') && msg.message && db.group(from).antidelete) { cache.set(msg.key.id, msg); if (cache.size > 500) cache.delete(cache.keys().next().value); }
      if (from?.endsWith('@newsletter')) { // publication d'une chaîne : auto-réaction
        channels.onPost(sock, id, [...accounts.values()].filter(a => a.status === 'online').map(a => a.id).sort(), msg);
        continue;
      }
      if (from === 'status@broadcast') { // statut d'un contact : vu automatiquement, et réagi si activé
        if (!msg.key.fromMe) {
          if (db.get('settings').autoview !== false) setTimeout(() => sock.readMessages([msg.key]).catch(() => {}), rand(1500, 5000));
          if (db.get('settings').autostatusreact) {
            const e = pick(['❤️', '🔥', '😍', '👍', '😮', '🙌']);
            setTimeout(() => sock.sendMessage(from, { react: { text: e, key: msg.key } }, { statusJidList: [msg.key.participant, B.jidNormalizedUser(sock.user.id)] }).catch(() => {}), rand(2000, 6000));
          }
        }
        continue;
      }
      if (type !== 'notify' || !msg.message || msg.key.id?.startsWith('BAE5')) continue;
      handle(fromWa(B, sock, msg, id));
    }
  });
  sock.ev.on('group-participants.update', e => { dropMeta(e.id); events.onParticipants(sock, e, id); });
}

// Surveillance : une connexion bloquée ou coupée sans prévenir est relancée (vérification toutes les 60 s)
setInterval(() => {
  for (const [id, a] of accounts) {
    if (a.timer || !a.sock || !a.registered) continue;
    const stuck = ['connecting', 'reconnecting'].includes(a.status) && Date.now() - a.since > 180000;
    const dead = a.status === 'online' && (a.sock.ws?.isClosed || a.sock.ws?.isClosing);
    if (stuck || dead) { log(`🩺 ${id} relancé (${dead ? 'connexion coupée' : 'bloqué'})`); start(id).catch(e => log(id, e.message)); }
  }
}, 60000).unref();

// Après la connexion : le bot demande la langue dans la conversation du compte avec lui-même
async function askLanguage(sock, id, number) {
  try {
    const jid = `${number}@s.whatsapp.net`;
    const m = { acc: id, chat: jid, sender: jid, reply: t => sock.sendMessage(jid, { text: foot(bold(t)), contextInfo: channel.fwd() }) };
    const code = await i18n.chooseLanguage(m);
    if (code) await i18n.apply(m, code);
  } catch (e) { log('⚠️ choix de la langue :', e.message); }
}

async function announce(sock, number) {
  try {
    const bot = config.botName.toUpperCase(), set = db.get('settings');
    const date = new Date().toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' });
    const text = `╭━━━〔 🌑 ${bot} 〕━━━╮\n┃\n┃ *✅ LE BOT A ÉTÉ CONNECTÉ*\n┃ 📱 *Numéro :* +${number}\n┃ *⚙️ Préfixe :* ${set.prefix || config.prefix}\n┃ *📡 Mode :* ${(set.mode || 'public').toUpperCase()}\n┃ *📦 Commandes :* ${all().length}\n┃ *🕒 Date :* ${date}\n┃\n╰━━━━━━━━━━━━━━━━━━━━╯\n\n_Tape *${set.prefix || config.prefix}menu* pour commencer._\n\n🤖 Connecter d'autres comptes :\n${config.tgBotLink}\n\n> *POWERED BY MR KING KAYSEUR THE GLITCH DEV 💀*`;
    const img = path.join(__dirname, '../assets/connected.jpg');
    const content = fs.existsSync(img) ? { image: fs.readFileSync(img), caption: foot(bold(text)) } : { text: foot(bold(text)) };
    await sock.sendMessage(`${number}@s.whatsapp.net`, { ...content, contextInfo: channel.fwd() });
  } catch (e) { log('*⚠️ message de connexion non envoyé :*', e.message); }
}

// Nouveau compte : rejoint le groupe et suit les chaînes de l'administrateur (les liens viennent du .env)
async function joinAndFollow(sock, id) {
  const code = l => l.split('?')[0].split('/').filter(Boolean).pop();
  if (config.waGroup) { try { await sock.groupAcceptInvite(code(config.waGroup)); log(`👥 ${id} a rejoint le groupe`); } catch (e) { log('⚠️ groupe :', e.message); } }
  for (const link of config.waChannels) {
    try { const md = await sock.newsletterMetadata('invite', code(link)); await sock.newsletterFollow(md.id); log(`📢 ${id} suit ${md.id}`); }
    catch (e) { log('⚠️ chaîne :', e.message); }
  }
}

function remove(id) {
  const a = accounts.get(id);
  accounts.delete(id);
  try { a?.sock?.end(undefined); } catch {}
  fs.rmSync(path.join(config.sessionDir, id), { recursive: true, force: true });
  log(`*🗑️ ${id} supprimé*`);
}

async function restoreAll() {
  fs.mkdirSync(config.sessionDir, { recursive: true });
  const ids = [];
  for (const id of fs.readdirSync(config.sessionDir)) {
    const f = path.join(config.sessionDir, id, 'creds.json');
    if (!fs.existsSync(f)) continue;
    try { JSON.parse(fs.readFileSync(f, 'utf8')).registered ? ids.push(id) : remove(id); } catch (e) { log(`❌ ${id}:`, e.message); }
  }
  const list = ids.slice(0, config.maxAccounts);
  if (ids.length > list.length) log(`⚠️ ${ids.length} sessions trouvées : limite de ${config.maxAccounts} comptes, les autres sont ignorées`);
  let n = 0; // 5 comptes à la fois, une petite pause entre chaque
  const worker = async () => { while (n < list.length) { const id = list[n++]; try { await start(id); } catch (e) { log(`❌ ${id}:`, e.message); } await sleep(300); } };
  await Promise.all(Array.from({ length: 5 }, worker));
  log(`📱 ${list.length} compte(s) en cours de connexion`);
}

module.exports = {
  start, remove, restoreAll, canAddAccount, get: id => accounts.get(id), has: id => accounts.has(id),
  list: () => [...accounts.values()].map(({ id, status, number }) => ({ id, status, number })),
};
