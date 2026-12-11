const { cmd } = require('../system/commands');
const { getJson, pick, rand } = require('../lib/functions');
const F = { cat: 'fun' };
const truths = ['Quel est ton plus grand secret ?', 'Quelle est ta pire honte ?', 'Qui te plaît dans ce groupe ?', 'Quel mensonge as-tu dit récemment ?', 'Quelle est ta plus grande peur ?'];
const dares = ['Envoie un vocal en chantant.', 'Change ta photo de profil pendant 1h.', 'Écris un poème sur la personne au-dessus.', 'Envoie ton dernier emoji utilisé 10 fois.', 'Avoue ton plus gros fail.'];
const balls = ['Oui, sans aucun doute.', 'Probablement.', 'Impossible à dire.', 'Je ne pense pas.', 'Non, définitivement.', 'Demande plus tard.'];

cmd({ ...F, name: 'joke', desc: 'Une blague (EN)' }, async m => {
  try { const j = await getJson('https://official-joke-api.appspot.com/random_joke'); return m.reply(`😂 ${j.setup}\n\n${j.punchline}`); }
  catch { const j = await getJson('https://v2.jokeapi.dev/joke/Any?safe-mode'); m.reply(`😂 ${j.joke || j.setup + '\n\n' + j.delivery}`); }
});
cmd({ ...F, name: 'quote', desc: 'Citation inspirante' }, async m => { const [q] = await getJson('https://zenquotes.io/api/random'); m.reply(`💬 « ${q.q} »\n— ${q.a}`); });
cmd({ ...F, name: 'fact', desc: 'Fait insolite (EN)' }, async m => m.reply('🧠 ' + (await getJson('https://uselessfacts.jsph.pl/api/v2/facts/random?language=en')).text));
cmd({ ...F, name: 'flip', desc: 'Pile ou face' }, m => m.reply(`🪙 ${pick(['Pile', 'Face'])} !`));
cmd({ ...F, name: 'dice', desc: 'Lancer un dé' }, m => m.reply(`🎲 ${rand(1, 6)}`));
cmd({ ...F, name: '8ball', desc: 'Pose une question à la boule magique' }, m => m.q ? m.reply(`🎱 ${pick(balls)}`) : m.reply('Usage : 8ball <question>'));
cmd({ ...F, name: 'ship', desc: 'Compatibilité amoureuse' }, m => m.reply(`💘 ${m.q || 'Vous deux'} : ${rand(0, 100)}% de compatibilité`));
cmd({ ...F, name: 'rate', desc: 'Noter quelque chose' }, m => m.reply(`⭐ ${m.q || 'Ça'} mérite ${rand(0, 10)}/10`));
cmd({ ...F, name: 'truth', desc: 'Action ou vérité : vérité' }, m => m.reply('🫣 ' + pick(truths)));
cmd({ ...F, name: 'dare', desc: 'Action ou vérité : action' }, m => m.reply('😈 ' + pick(dares)));
