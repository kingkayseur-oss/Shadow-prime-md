const { cmd } = require('../system/commands');
const { getJson } = require('../lib/functions');
const { ask } = require('../lib/prompts');
const enc = encodeURIComponent, clean = t => (t || '').replace(/<[^>]+>/g, '');
const ani = async (query, variables) => (await getJson('https://graphql.anilist.co', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query, variables }) })).data;
const find = async q => {
  try {
    return ((await getJson(`https://api.jikan.moe/v4/manga?q=${enc(q)}&limit=8`)).data || []).map(x => ({ title: x.title, score: x.score, chapters: x.chapters, status: x.status, year: x.published?.prop?.from?.year, image: x.images?.jpg?.image_url, synopsis: x.synopsis, url: x.url }));
  } catch (e1) {
    try {
      const d = await ani('query($s:String){Page(perPage:8){media(search:$s,type:MANGA){title{romaji english} averageScore chapters status startDate{year} description coverImage{large} siteUrl}}}', { s: q });
      return d.Page.media.map(x => ({ title: x.title.english || x.title.romaji, score: x.averageScore && x.averageScore / 10, chapters: x.chapters, status: x.status, year: x.startDate?.year, image: x.coverImage.large, synopsis: clean(x.description), url: x.siteUrl }));
    } catch (e2) { throw new Error(`${e1.message} | ${e2.message}`); }
  }
};
// Liste numérotée (les vrais boutons WhatsApp ne fonctionnent pas sur un compte normal)
cmd({ cat: 'anime', name: 'manga', desc: 'Chercher un manga et le choisir dans la liste' }, async m => {
  const q = m.q || await ask(m, '📚 Quel manga cherches-tu ?');
  if (!q) return;
  const l = await find(q);
  if (!l.length) return m.reply('Aucun manga trouvé.');
  const a = await ask(m, `📚 Résultats pour « ${q} »\n\n${l.map((x, i) => `${i + 1}. ${x.title}${x.year ? ` (${x.year})` : ''}`).join('\n')}\n\nRéponds avec le numéro du manga.`);
  if (a == null) return;
  const x = l[parseInt(a) - 1];
  if (!x) return m.reply('❌ Numéro invalide.');
  m.image(x.image, `📖 ${x.title}\n⭐ ${x.score || '?'}   📑 ${x.chapters || '?'} chapitres   📌 ${x.status || '?'}\n\n${(x.synopsis || 'Pas de synopsis.').slice(0, 500)}\n\n🔗 Fiche : ${x.url}\n🔎 Lire : https://mangadex.org/search?q=${enc(x.title)}`);
});
