const { cmd } = require('../system/commands');
const { getJson, rand } = require('../lib/functions');
const N = { cat: 'anime' };
const clean = t => (t || '').replace(/<[^>]+>/g, '');
const ani = async (query, variables) => (await getJson('https://graphql.anilist.co', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query, variables }) })).data;
const title = t => t.english || t.romaji;

cmd({ ...N, name: 'topanime', desc: 'Les 10 animes les mieux notés' }, async m => {
  const l = (await ani('{Page(perPage:10){media(type:ANIME,sort:SCORE_DESC){title{romaji english} averageScore}}}')).Page.media;
  m.reply('🏆 Top animes\n\n' + l.map((a, i) => `${i + 1}. ${title(a.title)} (${a.averageScore / 10})`).join('\n'));
});
cmd({ ...N, name: 'randomanime', desc: 'Un anime au hasard' }, async m => {
  const a = (await ani('query($p:Int){Page(page:$p,perPage:1){media(type:ANIME,sort:POPULARITY_DESC){title{romaji english} averageScore episodes seasonYear description coverImage{large}}}}', { p: rand(1, 300) })).Page.media[0];
  m.image(a.coverImage.large, `🎲 ${title(a.title)}\n⭐ ${a.averageScore ? a.averageScore / 10 : '?'}   📺 ${a.episodes || '?'} ép.   📅 ${a.seasonYear || '?'}\n\n${clean(a.description).slice(0, 450)}`);
});
cmd({ ...N, name: 'animetrailer', desc: 'Bande-annonce d\'un anime' }, async m => {
  if (!m.q) return m.reply(`Usage : ${m.prefix}animetrailer <titre>`);
  const a = (await ani('query($s:String){Media(search:$s,type:ANIME){title{romaji english} trailer{id site}}}', { s: m.q })).Media;
  m.reply(a?.trailer?.site === 'youtube' ? `🎬 ${title(a.title)}\nhttps://youtu.be/${a.trailer.id}` : 'Pas de bande-annonce trouvée.');
});
const { pic } = require('../lib/gifs');
for (const n of ['husbando', 'kitsune']) {
  cmd({ ...N, name: n, desc: `Image ${n}` }, async m => {
    let url; try { url = (await getJson(`https://nekos.best/api/v2/${n}`)).results[0].url; } catch { url = await pic('waifu'); } // repli si le service est bloqué
    m.image(url, `🌸 ${n}`);
  });
}
