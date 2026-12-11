const { cmd } = require('../system/commands');
const { getJson } = require('../lib/functions');
const { num } = require('../lib/utils');
const { gif } = require('../lib/gifs');
const R = {
  hug: ['🤗', 'fait un câlin à'], kiss: ['😘', 'embrasse'], pat: ['🥰', 'caresse'], slap: ['👋', 'gifle'],
  cuddle: ['🫂', 'se blottit contre'], cry: ['😭', 'pleure avec'], smile: ['😊', 'sourit à'], wave: ['👋', 'salue'],
  bonk: ['🔨', 'bonk'], kill: ['💀', 'élimine'], dance: ['💃', 'danse avec'], blush: ['😳', 'rougit devant'],
};
for (const [n, [e, t]] of Object.entries(R)) {
  cmd({ cat: 'reactions', name: n, desc: `${e} ${t}…` }, async m => {
    const url = await gif(n);
    const tg = m.mentions?.[0] || m.quoted?.sender;
    const who = m.platform === 'wa' && tg ? '@' + num(tg) : m.q || 'tout le monde';
    m.image(url, `${e} *${m.pushName || 'Quelqu\'un'}* ${t} ${who}`, tg ? [tg] : undefined);
  });
}
