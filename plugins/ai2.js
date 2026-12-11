const { cmd } = require('../system/commands');
const { ask } = require('./ai');
const A = { cat: 'ai' };
const mk = (name, desc, sys) => cmd({ ...A, name, desc }, async m => {
  const t = m.q || m.quoted?.text;
  if (!t) return m.reply(`Usage : ${m.prefix}${name} <sujet>`);
  m.reply(await ask(t, sys));
});
mk('story', 'Écrire une histoire courte', 'Écris une histoire courte et captivante (environ 200 mots) sur le sujet donné.');
mk('poem', 'Écrire un poème', 'Écris un poème original sur le sujet donné.');
mk('recipe', 'Recette de cuisine', 'Donne une recette claire avec ingrédients et étapes pour le plat demandé.');
mk('email', 'Rédiger un e-mail', 'Rédige un e-mail professionnel et poli à partir de la demande. Renvoie uniquement l\'e-mail.');
