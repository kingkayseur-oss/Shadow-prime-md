const { cmd } = require('../system/commands');
const db = require('../lib/database');
const { getJson, pick, rand } = require('../lib/functions');
const G = { cat: 'games' };
const pending = new Map();
const shuffle = a => a.map(x => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);

cmd({ ...G, name: 'rps', desc: 'Pierre, feuille, ciseaux' }, m => {
  const o = ['pierre', 'feuille', 'ciseaux'], u = (m.args[0] || '').toLowerCase();
  if (!o.includes(u)) return m.reply(`Usage : ${m.prefix}rps pierre|feuille|ciseaux`);
  const b = pick(o), win = { pierre: 'ciseaux', feuille: 'pierre', ciseaux: 'feuille' };
  m.reply(`Toi : ${u}\nBot : ${b}\n\n${u === b ? '🤝 Égalité' : win[u] === b ? '🏆 Tu gagnes !' : '💀 Tu perds !'}`);
});
cmd({ ...G, name: 'slot', desc: 'Machine à sous (mise : 10 pièces)' }, m => {
  const u = db.user(m.uid);
  if (u.coins < 10) return m.reply('🪙 Il te faut 10 pièces.');
  const e = ['🍒', '🍋', '🍇', '💎', '7️⃣'], r = [pick(e), pick(e), pick(e)], same = new Set(r).size;
  const gain = same === 1 ? 100 : same === 2 ? 20 : 0;
  u.coins += gain - 10; db.save('users');
  m.reply(`🎰 ${r.join(' ')}\n${gain ? `✅ +${gain} pièces` : '❌ Perdu (-10)'}\n🪙 Solde : ${u.coins}`);
});
cmd({ ...G, name: 'math', desc: 'Calcul mental' }, m => {
  const a = rand(2, 30), b = rand(2, 30), op = pick(['+', '-', '*']);
  pending.set(m.chat, { a: String(eval(`${a}${op}${b}`)), until: Date.now() + 30000 });
  m.reply(`🧮 ${a} ${op} ${b} = ?\nRéponds avec ${m.prefix}answer <résultat> (30 s)`);
});
cmd({ ...G, name: 'trivia', desc: 'Question de culture générale' }, async m => {
  const q = (await getJson('https://opentdb.com/api.php?amount=1&type=multiple&encode=url3986')).results[0], d = decodeURIComponent;
  const ch = shuffle([q.correct_answer, ...q.incorrect_answers]).map(d), L = ['a', 'b', 'c', 'd'];
  pending.set(m.chat, { a: L[ch.indexOf(d(q.correct_answer))], text: d(q.correct_answer), until: Date.now() + 45000 });
  m.reply(`❓ ${d(q.question)}\n\n${ch.map((c, i) => `${L[i].toUpperCase()}) ${c}`).join('\n')}\n\nRéponds avec ${m.prefix}answer <lettre> (45 s)`);
});
cmd({ ...G, name: 'answer', alias: ['ans'], desc: 'Répondre à math ou trivia' }, m => {
  const p = pending.get(m.chat);
  if (!p || Date.now() > p.until) return m.reply('Aucune question en cours.');
  pending.delete(m.chat);
  if (m.q.toLowerCase().trim() !== p.a) return m.reply(`❌ Raté ! Réponse : ${p.text || p.a}`);
  const u = db.user(m.uid); u.coins += 50; db.save('users');
  m.reply('✅ Bravo ! +50 pièces');
});
cmd({ ...G, name: 'daily', desc: 'Récompense quotidienne' }, m => {
  const u = db.user(m.uid), left = u.last + 86400000 - Date.now();
  if (left > 0) return m.reply(`⏳ Reviens dans ${Math.ceil(left / 3600000)} h.`);
  u.coins += 200; u.last = Date.now(); db.save('users'); m.reply('🎁 +200 pièces !');
});
cmd({ ...G, name: 'balance', alias: ['bal', 'coins'], desc: 'Ton solde de pièces' }, m => m.reply(`🪙 ${db.user(m.uid).coins} pièces`));
