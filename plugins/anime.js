const { cmd } = require('../system/commands');
const { getJson } = require('../lib/functions');
const N = { cat: 'anime' };
const { pic } = require('../lib/gifs');
for (const n of ['waifu', 'neko', 'shinobu', 'megumi']) {
  cmd({ ...N, name: n, desc: `Image ${n}` }, async m => m.image(await pic(n), `🌸 ${n}`));
}
const ani = async (query, variables) => (await getJson('https://graphql.anilist.co', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query, variables }) })).data;
const clean = t => (t || '').replace(/<[^>]+>/g, '');
cmd({ ...N, name: 'anime', desc: 'Rechercher un anime' }, async m => {
  if (!m.q) return m.reply('Usage : anime <titre>');
  let a;
  try { a = (await getJson(`https://api.jikan.moe/v4/anime?q=${encodeURIComponent(m.q)}&limit=1`)).data?.[0]; }
  catch (e1) {
    try {
      const x = (await ani('query($s:String){Media(search:$s,type:ANIME){title{romaji english} averageScore episodes seasonYear description coverImage{large}}}', { s: m.q })).Media;
      a = x && { title: x.title.english || x.title.romaji, score: x.averageScore && x.averageScore / 10, episodes: x.episodes, year: x.seasonYear, synopsis: clean(x.description), images: { jpg: { image_url: x.coverImage.large } } };
    } catch (e2) { if (!/HTTP 404/.test(e2.message)) throw new Error(`${e1.message} | ${e2.message}`); }
  }
  if (!a) return m.reply('Aucun résultat.');
  m.image(a.images.jpg.image_url, `🎌 *${a.title}*\n⭐ ${a.score || '?'}  📺 ${a.episodes || '?'} ép.  📅 ${a.year || '?'}\n\n${(a.synopsis || '').slice(0, 600)}`);
});
cmd({ ...N, name: 'character', alias: ['perso'], desc: 'Rechercher un personnage' }, async m => {
  if (!m.q) return m.reply('Usage : character <nom>');
  let c;
  try { c = (await getJson(`https://api.jikan.moe/v4/characters?q=${encodeURIComponent(m.q)}&limit=1`)).data?.[0]; }
  catch (e1) {
    try {
      const x = (await ani('query($s:String){Character(search:$s){name{full} favourites description image{large}}}', { s: m.q })).Character;
      c = x && { name: x.name.full, favorites: x.favourites, about: clean(x.description), images: { jpg: { image_url: x.image.large } } };
    } catch (e2) { if (!/HTTP 404/.test(e2.message)) throw new Error(`${e1.message} | ${e2.message}`); }
  }
  if (!c) return m.reply('Aucun résultat.');
  m.image(c.images.jpg.image_url, `👤 *${c.name}*\n❤️ ${c.favorites} favoris\n\n${(c.about || '').slice(0, 600)}`);
});
