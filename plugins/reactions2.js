const { cmd } = require('../system/commands');
const { num } = require('../lib/utils');
// [emoji, texte, sources dans l'ordre]
const R = {
  highfive: ['🙌', 'tape dans la main de', ['waifu', 'nekos']], handhold: ['🤝', 'tient la main de', ['waifu', 'nekos']],
  smug: ['😏', 'se montre fier devant', ['waifu']], happy: ['😄', 'est content avec', ['waifu', 'nekos']],
  kick: ['🦵', 'donne un coup de pied à', ['waifu']], wink: ['😉', 'fait un clin d\'œil à', ['waifu', 'nekos']],
  poke: ['👉', 'tapote', ['nekos']], tickle: ['🤭', 'chatouille', ['nekos']],
};
const { gif } = require('../lib/gifs');
const NAME = { kick: 'coup' }; // « kick » est déjà la commande d'expulsion du groupe
for (const [n, [e, t, src]] of Object.entries(R)) {
  cmd({ cat: 'reactions', name: NAME[n] || n, desc: `${e} ${t}…` }, async m => {
    const url = await gif(n), tg = m.mentions?.[0] || m.quoted?.sender;
    const who = m.platform === 'wa' && tg ? '@' + num(tg) : m.q || 'tout le monde';
    m.image(url, `${e} ${m.pushName || 'Quelqu\'un'} ${t} ${who}`, tg ? [tg] : undefined);
  });
}
