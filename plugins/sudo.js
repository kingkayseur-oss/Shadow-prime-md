const { cmd } = require('../system/commands');
const sudo = require('../lib/sudo');
const { target, num } = require('../lib/utils');
const O = { cat: 'owner', owner: true, wa: true };

cmd({ ...O, name: 'addsudo', desc: 'Donner les commandes propriétaire à un numéro (sur ce compte)' }, m => {
  const t = target(m); if (!t) return m.reply('❗ Mentionne, réponds, ou donne un numéro.');
  const n = num(t);
  sudo.add(m.acc, n) ? m.reply(`✅ @${n} a maintenant les commandes propriétaire sur ce compte.`) : m.reply(`ℹ️ @${n} est déjà sudo.`);
});
cmd({ ...O, name: 'delsudo', desc: 'Retirer les droits sudo à un numéro' }, m => {
  const t = target(m); if (!t) return m.reply('❗ Mentionne, réponds, ou donne un numéro.');
  const n = num(t);
  sudo.remove(m.acc, n) ? m.reply(`✅ @${n} n'est plus sudo.`) : m.reply(`ℹ️ @${n} n'était pas sudo.`);
});
cmd({ ...O, name: 'sudolist', desc: 'Liste des numéros sudo sur ce compte' }, m => {
  const l = sudo.list(m.acc);
  m.reply(l.length ? `👤 Sudo (${l.length})\n\n` + l.map((n, i) => `${i + 1}. ${n}`).join('\n') : 'Aucun sudo sur ce compte.');
});
