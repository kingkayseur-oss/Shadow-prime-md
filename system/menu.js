const { all } = require('./commands');
const config = require('../config');
const db = require('../lib/database');
const { num } = require('../lib/utils');
const order = ['general', 'owner', 'group', 'tools', 'ai', 'downloader', 'music', 'fun', 'games', 'anime', 'reactions', 'misc'];
const hms = s => [Math.floor(s / 3600), Math.floor(s % 3600 / 60), Math.floor(s % 60)].map(n => String(n).padStart(2, '0')).join(':');

exports.build = m => {
  const p = m.prefix || db.get('settings').prefix || config.prefix;
  const bot = config.botName.toUpperCase(), owner = config.ownerName.toUpperCase();
  const user = m.platform === 'wa' ? '@' + num(m.sender) : (m.pushName || 'USER');
  const head = `🌑 WELCOME TO ${bot}\n\nHello ${user}\n\n╭━━━〔 🌑 ${bot} 〕━━━╮\n┃\n┃ 👤 USER : ${user}\n┃ 👑 OWNER : ${owner}\n┃ ⚙️ PREFIX : ${p}\n┃ 📡 MODE : ${(db.get('settings').mode || 'public').toUpperCase()}\n┃ ⏱️ UPTIME : ${hms(process.uptime())}\n┃\n╰━━━━━━━━━━━━━━━━━━━━╯\n\n🤖 Connecte ton propre bot :\n${config.tgBotLink}`;
  const cats = {};
  all().forEach(c => (cats[c.cat] ||= []).push(c.name));
  const keys = [...order.filter(k => cats[k]), ...Object.keys(cats).filter(k => !order.includes(k))];
  const body = keys.map(k => `╭━━〔 ${k.toUpperCase()} 〕━━╮\n${cats[k].sort().map(n => `┃ ${p}${n}`).join('\n')}\n╰━━━━━━━━━━━━━━━╯`).join('\n\n') + `\n\n🤖 Connecte ton propre bot :\n${config.tgBotLink}\n💬 ou tape ${p}pair\n\n> 〔 POWERED BY ${owner} 〕`;
  return { head, body, text: head + '\n\n' + body };
};
