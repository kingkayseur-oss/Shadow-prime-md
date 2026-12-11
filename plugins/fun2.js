const { cmd } = require('../system/commands');
const { getJson, pick, rand } = require('../lib/functions');
const F = { cat: 'fun' };
const riddles = [['Qu\'est-ce qui monte et ne redescend jamais ?', 'L\'âge'], ['Plus je sèche, plus je suis mouillée. Que suis-je ?', 'Une serviette'], ['Qu\'est-ce qui a des clés mais ne peut ouvrir aucune porte ?', 'Un piano'], ['Je parle sans bouche et j\'entends sans oreilles. Que suis-je ?', 'Un écho'], ['Qu\'est-ce qui appartient à toi mais que les autres utilisent plus ?', 'Ton prénom'], ['Quel mois a 28 jours ?', 'Tous les mois']];
const lines = ['Tu crois aux coups de foudre ou je dois repasser ?', 'Tu as un plan ? Parce que je me perds dans tes yeux.', 'Ton père est boulanger ? Tu es un vrai canon de beauté.', 'Dis-moi ton nom, que je le dise à mes rêves.', 'Tu veux bien me prêter un baiser ? Je te le rends demain.'];
const compliments = ['Tu illumines toutes les conversations.', 'Ton énergie est contagieuse, continue comme ça.', 'Tu es plus fort(e) que tu ne le crois.', 'Ta bonne humeur fait du bien à tout le monde.', 'Tu es une personne en or.'];
const fortunes = ['Une bonne nouvelle arrive cette semaine.', 'Ta patience sera bientôt récompensée.', 'Une belle rencontre t\'attend.', 'Fais confiance à ton instinct, il a raison.', 'Un projet que tu repousses va enfin avancer.'];

cmd({ ...F, name: 'riddle', alias: ['devinette'], desc: 'Une devinette (réponse après 25 s)' }, m => {
  const [q, a] = pick(riddles); m.reply(`🧩 ${q}\n\nRéponse dans 25 secondes…`);
  setTimeout(() => m.reply(`💡 Réponse : ${a}`).catch(() => {}), 25000);
});
cmd({ ...F, name: 'pickup', desc: 'Une phrase de drague' }, m => m.reply('😏 ' + pick(lines)));
cmd({ ...F, name: 'compliment', desc: 'Un compliment' }, m => m.reply('💐 ' + pick(compliments)));
cmd({ ...F, name: 'love', desc: 'Compatibilité (love Prénom1 Prénom2)' }, m => {
  if (!m.q) return m.reply(`Usage : ${m.prefix}love Prénom1 Prénom2`);
  const s = [...m.q.toLowerCase()].reduce((a, c) => a + c.charCodeAt(0), 0), p = s % 101;
  m.reply(`❤️ ${m.q}\n${'█'.repeat(Math.round(p / 10))}${'░'.repeat(10 - Math.round(p / 10))} ${p}%`);
});
cmd({ ...F, name: 'fortune', desc: 'Ta bonne aventure' }, m => m.reply('🔮 ' + pick(fortunes)));
cmd({ ...F, name: 'cat', alias: ['chat'], desc: 'Photo de chat' }, async m => m.image((await getJson('https://api.thecatapi.com/v1/images/search'))[0].url, '🐱'));
cmd({ ...F, name: 'dog', alias: ['chien'], desc: 'Photo de chien' }, async m => m.image((await getJson('https://dog.ceo/api/breeds/image/random')).message, '🐶'));
cmd({ ...F, name: 'fox', alias: ['renard'], desc: 'Photo de renard' }, async m => m.image((await getJson('https://randomfox.ca/floof/')).image, '🦊'));
cmd({ ...F, name: 'advice', alias: ['conseil'], desc: 'Un conseil (EN)' }, async m => m.reply('💡 ' + (await getJson('https://api.adviceslip.com/advice')).slip.advice));
cmd({ ...F, name: 'catfact', desc: 'Fait sur les chats (EN)' }, async m => m.reply('🐈 ' + (await getJson('https://catfact.ninja/fact')).fact));
cmd({ ...F, name: 'chuck', desc: 'Blague Chuck Norris (EN)' }, async m => m.reply('💪 ' + (await getJson('https://api.chucknorris.io/jokes/random')).value));
cmd({ ...F, name: 'dadjoke', desc: 'Blague de papa (EN)' }, async m => m.reply('👨 ' + (await getJson('https://icanhazdadjoke.com/', { headers: { Accept: 'application/json' } })).joke));
