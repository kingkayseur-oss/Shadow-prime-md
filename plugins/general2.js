const { cmd, all, get } = require('../system/commands');
const config = require('../config');
const db = require('../lib/database');
const G = { cat: 'general' };

cmd({ ...G, name: 'links', alias: ['liens'], desc: 'Nos chaînes et groupes' }, m => {
  const l = [['📢 Chaîne WhatsApp 1', config.waChannels[0]], ['📢 Chaîne WhatsApp 2', config.waChannels[1]], ['👥 Groupe WhatsApp', config.waGroup], ['✈️ Chaîne Telegram', config.tgChannel], ['👥 Groupe Telegram', config.tgGroup], ['🤖 Bot de connexion (Telegram)', config.tgBotLink]].filter(([, u]) => u);
  m.reply(l.length ? l.map(([t, u]) => `${t}\n${u}`).join('\n\n') : 'Aucun lien configuré.');
});
cmd({ ...G, name: 'prefix', desc: 'Afficher le préfixe' }, m => m.reply(`⚙️ Préfixe : ${db.get('settings').prefix || config.prefix}`));
cmd({ ...G, name: 'commands', alias: ['cmds'], desc: 'Nombre de commandes par catégorie' }, m => {
  const by = {}; all().forEach(c => (by[c.cat] = (by[c.cat] || 0) + 1));
  m.reply(`📦 ${all().length} commandes\n\n` + Object.entries(by).map(([k, v]) => `• ${k} : ${v}`).join('\n'));
});
cmd({ ...G, name: 'cmdinfo', desc: 'Détails d\'une commande (cmdinfo play)' }, m => {
  const c = get((m.args[0] || '').toLowerCase().replace(/^\./, ''));
  if (!c) return m.reply(`Usage : ${m.prefix}cmdinfo <commande>`);
  m.reply(`ℹ️ ${m.prefix}${c.name}\n📂 ${c.cat}\n📝 ${c.desc || '-'}${c.alias.length ? `\n🔁 Alias : ${c.alias.join(', ')}` : ''}${c.owner ? '\n👑 Propriétaire' : ''}${c.admin ? '\n🛡️ Admins' : ''}`);
});
