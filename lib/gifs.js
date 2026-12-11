// Images et GIF d'anime : plusieurs services l'un après l'autre (certains hébergeurs en bloquent)
const { getJson } = require('./functions');
const NEKOS = { bonk: 'punch', kill: 'shoot' };
const OTAKU = { bonk: 'punch', kill: 'smack', kick: 'punch', highfive: 'brofist' };
const PURR = { bonk: 'slap', kill: 'slap', kick: 'slap', highfive: 'comfy', handhold: 'comfy', wink: 'smile', happy: 'smile', smug: 'smile' };
const LIFE = { bonk: 'slap', kill: 'slap', cry: 'cuddle', dance: 'smug', blush: 'smug', wave: 'smile', highfive: 'pat', handhold: 'cuddle', wink: 'smug', happy: 'smile', kick: 'slap' };

const run = async (steps, what) => {
  const err = [];
  for (const f of steps) {
    try { const u = await f(); if (u) return u; } catch (e) { err.push(e.message); }
  }
  throw new Error(`Aucun service ${what} accessible depuis ton hébergeur : ${err.join(' | ')}`);
};

// GIF de réaction (hug, kiss, cry…)
exports.gif = (n, sources) => run([
  async () => (await getJson(`https://api.waifu.pics/sfw/${n}`)).url,
  async () => (await getJson(`https://nekos.best/api/v2/${NEKOS[n] || n}`)).results[0].url,
  async () => (await getJson(`https://api.otakugifs.xyz/gif?reaction=${OTAKU[n] || n}`)).url,
  async () => (await getJson(`https://api.purrbot.site/v2/img/sfw/${PURR[n] || n}/gif`)).link,
  async () => (await getJson(`https://nekos.life/api/v2/img/${LIFE[n] || n}`)).url,
], 'de GIF');

// Image (waifu, neko, shinobu, megumi)
exports.pic = k => run([
  async () => (await getJson(`https://api.waifu.pics/sfw/${k === 'megumi' ? 'megumin' : k}`)).url,
  async () => (await getJson(`https://nekos.best/api/v2/${k === 'neko' ? 'neko' : 'waifu'}`)).results[0].url,
  async () => (await getJson(`https://nekobot.xyz/api/image?type=${k === 'neko' ? 'neko' : 'kemonomimi'}`)).message,
  async () => (await getJson('https://api.nekosapi.com/v4/images/random?limit=1&rating=safe'))[0].url,
  async () => (await getJson('https://api.purrbot.site/v2/img/sfw/neko/img')).link,
  async () => (await getJson(`https://nekos.life/api/v2/img/${k === 'neko' ? 'neko' : 'waifu'}`)).url,
], 'd\'images');
