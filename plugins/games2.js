const { cmd } = require('../system/commands');
const db = require('../lib/database');
const { ask } = require('../lib/prompts');
const { rand, pick } = require('../lib/functions');
const { num, target } = require('../lib/utils');
const G = { cat: 'games' };
const bet = (m, u) => { const n = parseInt(m.args[0]); if (!n || n < 1) { m.reply(`Usage : ${m.prefix}${m.command} <mise>`); return null; } if (n > u.coins) { m.reply(`🪙 Tu n'as que ${u.coins} pièces.`); return null; } return n; };

cmd({ ...G, name: 'guess', desc: 'Devine un nombre de 1 à 10 (+30 pièces)' }, async m => {
  const n = rand(1, 10), a = await ask(m, '🔢 Devine le nombre entre 1 et 10 (1 seul essai)');
  if (a == null) return;
  if (parseInt(a) === n) { const u = db.user(m.uid); u.coins += 30; db.save('users'); return m.reply('🎉 Bravo ! +30 pièces'); }
  m.reply(`❌ Raté, c'était ${n}.`);
});
cmd({ ...G, name: 'dicebet', desc: 'Dé contre le bot (dicebet <mise>)' }, m => {
  const u = db.user(m.uid), b = bet(m, u); if (!b) return;
  const x = rand(1, 6), y = rand(1, 6); u.coins += x > y ? b : x < y ? -b : 0; db.save('users');
  m.reply(`🎲 Toi : ${x}  |  Bot : ${y}\n${x > y ? `🏆 Gagné ! +${b}` : x < y ? `💀 Perdu ! -${b}` : '🤝 Égalité'}\n🪙 Solde : ${u.coins}`);
});
cmd({ ...G, name: 'cfbet', desc: 'Pile ou face (cfbet <mise> pile|face)' }, m => {
  const u = db.user(m.uid), side = (m.args[1] || '').toLowerCase();
  if (!['pile', 'face'].includes(side)) return m.reply(`Usage : ${m.prefix}cfbet <mise> pile|face`);
  const b = bet(m, u); if (!b) return;
  const r = pick(['pile', 'face']), win = r === side; u.coins += win ? b : -b; db.save('users');
  m.reply(`🪙 ${r.toUpperCase()}\n${win ? `🏆 Gagné ! +${b}` : `💀 Perdu ! -${b}`}\n🪙 Solde : ${u.coins}`);
});
cmd({ ...G, wa: true, name: 'give', desc: 'Donner des pièces (give @personne <montant>)' }, m => {
  const t = target(m), n = parseInt(m.args.find(a => /^\d{1,9}$/.test(a))), u = db.user(m.uid);
  if (!t || !n || n < 1) return m.reply(`Usage : ${m.prefix}give @personne 50`);
  if (n > u.coins) return m.reply(`🪙 Tu n'as que ${u.coins} pièces.`);
  u.coins -= n; db.user(num(t)).coins += n; db.save('users'); m.reply(`✅ ${n} pièces envoyées.`);
});
cmd({ ...G, name: 'leaderboard', alias: ['top'], desc: 'Classement des plus riches' }, m => {
  const l = Object.entries(db.get('users')).sort((a, b) => b[1].coins - a[1].coins).slice(0, 10);
  m.reply('🏆 Classement\n\n' + l.map(([, u], i) => `${i + 1}. ${u.name || 'Inconnu'} : ${u.coins} 🪙`).join('\n'));
});
cmd({ ...G, name: 'work', desc: 'Travailler pour gagner des pièces (1 h)' }, m => {
  const u = db.user(m.uid), left = (u.lastWork || 0) + 3600000 - Date.now();
  if (left > 0) return m.reply(`⏳ Reviens dans ${Math.ceil(left / 60000)} min.`);
  const g = rand(20, 80); u.coins += g; u.lastWork = Date.now(); db.save('users');
  m.reply(`💼 ${pick(['Tu as livré des colis', 'Tu as réparé un ordinateur', 'Tu as aidé au marché', 'Tu as donné un cours'])} : +${g} pièces`);
});
