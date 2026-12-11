const fs = require('fs'), path = require('path');
const { cmd, all } = require('../system/commands');
const config = require('../config');
const db = require('../lib/database');
const menu = require('../system/menu');
const conn = require('../system/connection');
const { runtime } = require('../lib/functions');
const G = { cat: 'general' };

cmd({ ...G, name: 'ping', alias: ['speed'], desc: 'Test de latence' }, m => m.reply(`🏓 Pong ! ${Math.max(0, Date.now() - m.ts)} ms`));
cmd({ ...G, name: 'alive', desc: 'Le bot est-il en ligne ?' }, m => m.reply(`🌑 *${config.botName}* est en ligne.\n⏱️ ${runtime(process.uptime())}\n\n🤖 Crée ton propre bot :\n${config.tgBotLink}`));
cmd({ ...G, name: 'menu', alias: ['help', 'start'], desc: 'Afficher le menu' }, async m => {
  const { head, body, text } = menu.build(m), img = path.join(__dirname, '../assets/menu.jpg');
  if (!fs.existsSync(img)) return m.reply(text, [m.sender]); // pas d'image : menu en texte
  if (m.platform === 'wa') {
    if (text.length <= 3000) return m.image(fs.readFileSync(img), text, [m.sender]);
    await m.image(fs.readFileSync(img), head, [m.sender]); // menu très long : image + liste des commandes
    return m.reply(body);
  }
  await m.bot.sendPhoto(m.chat, fs.readFileSync(img), { caption: head }); // Telegram : légende limitée à 1024 caractères
  return m.reply(body);
});
cmd({ ...G, name: 'owner', desc: 'Contact du propriétaire' }, m => m.reply(config.owners[0] ? `👑 ${config.ownerName} : wa.me/${config.owners[0]}` : 'Propriétaire non configuré.'));
cmd({ ...G, name: 'runtime', alias: ['uptime'], desc: 'Temps de fonctionnement' }, m => m.reply(`⏱️ ${runtime(process.uptime())}`));
cmd({ ...G, name: 'botinfo', alias: ['info'], desc: 'Infos sur le bot' }, m => m.reply(`🌑 *${config.botName}*\n📦 ${all().length} commandes\n⚙️ Node ${process.version}\n🔣 Préfixe : ${db.get('settings').prefix || config.prefix}\n\n🤖 Crée ton propre bot :\n${config.tgBotLink}`));
cmd({ ...G, name: 'id', desc: 'Afficher les identifiants' }, m => m.reply(`💬 Chat : ${m.chat}\n👤 Toi : ${m.sender}`));
cmd({ ...G, name: 'profile', alias: ['me'], desc: 'Ton profil' }, m => { const u = db.user(m.uid); m.reply(`👤 *${u.name || 'Inconnu'}*\n🆔 ${m.uid}\n⌨️ ${u.count} commandes\n🪙 ${u.coins} pièces`); });
cmd({ ...G, name: 'report', desc: 'Signaler un bug au propriétaire' }, async m => {
  if (!m.q) return m.reply('Usage : report <message>');
  const txt = `🐞 Rapport de ${m.pushName} (${m.uid}) :\n${m.q}`;
  if (m.platform === 'wa' && config.owners[0]) await m.sock.sendMessage(config.owners[0] + '@s.whatsapp.net', { text: txt });
  else if (m.platform === 'tg' && config.tgOwners[0]) await m.bot.sendMessage(config.tgOwners[0], txt);
  m.reply('✅ Rapport envoyé.');
});
cmd({ ...G, name: 'support', desc: 'Obtenir de l\'aide' }, m => m.reply(`🆘 Tape *${m.prefix}menu* pour la liste des commandes, ou *${m.prefix}report <message>* pour contacter le propriétaire.\n\n🤖 Crée ton propre bot :\n${config.tgBotLink}`));
