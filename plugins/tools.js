const crypto = require('crypto');
const { cmd } = require('../system/commands');
const { getJson, getText } = require('../lib/functions');
const { fonts } = require('../lib/font');
const T = { cat: 'tools' };
const need = (m, u) => !m.q && (m.reply(`Usage : ${m.prefix}${u}`), true);
const enc = encodeURIComponent;

cmd({ ...T, name: 'calculator', alias: ['calc'], desc: 'Calculatrice' }, m => {
  if (!/^[\d+\-*/%().\s^]+$/.test(m.q)) return m.reply(`Usage : ${m.prefix}calculator 12*(3+4)`);
  m.reply(`🧮 ${Function(`"use strict";return (${m.q.replace(/\^/g, '**')})`)()}`);
});
cmd({ ...T, name: 'translate', alias: ['tr'], desc: 'Traduire (tr fr bonjour)' }, async m => {
  const lang = m.args[0], txt = m.args.slice(1).join(' ') || m.quoted?.text;
  if (!lang || !txt) return m.reply(`Usage : ${m.prefix}tr <langue> <texte>`);
  const r = await getJson(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${lang}&dt=t&q=${enc(txt)}`);
  m.reply('🌍 ' + r[0].map(x => x[0]).join(''));
});
cmd({ ...T, name: 'weather', alias: ['meteo'], desc: 'Météo d\'une ville' }, async m => need(m, 'weather <ville>') || m.reply(await getText(`https://wttr.in/${enc(m.q)}?format=%l:+%c+%t+%h+%w&lang=fr`)));
cmd({ ...T, name: 'qr', desc: 'Générer un QR code' }, m => need(m, 'qr <texte>') || m.image(`https://api.qrserver.com/v1/create-qr-code/?size=500x500&data=${enc(m.q)}`, '🔳 QR Code'));
cmd({ ...T, name: 'short', desc: 'Raccourcir un lien' }, async m => need(m, 'short <lien>') || m.reply('🔗 ' + await getText(`https://tinyurl.com/api-create.php?url=${enc(m.q)}`)));
cmd({ ...T, name: 'b64', desc: 'Encoder en base64' }, m => need(m, 'b64 <texte>') || m.reply(Buffer.from(m.q).toString('base64')));
cmd({ ...T, name: 'unb64', desc: 'Décoder du base64' }, m => need(m, 'unb64 <texte>') || m.reply(Buffer.from(m.q, 'base64').toString('utf8')));
cmd({ ...T, name: 'reverse', desc: 'Inverser un texte' }, m => need(m, 'reverse <texte>') || m.reply([...m.q].reverse().join('')));
cmd({ ...T, name: 'font', desc: 'Styles de police' }, m => need(m, 'font <texte>') || m.reply(Object.entries(fonts).map(([n, f]) => `${n} : ${f(m.q)}`).join('\n')));
cmd({ ...T, name: 'password', alias: ['pass'], desc: 'Générer un mot de passe' }, m => {
  const n = Math.min(Math.max(+m.args[0] || 14, 6), 64);
  m.reply('🔑 ' + crypto.randomBytes(64).toString('base64url').slice(0, n));
});
cmd({ ...T, name: 'wiki', desc: 'Résumé Wikipédia' }, async m => {
  if (need(m, 'wiki <sujet>')) return;
  const r = await getJson(`https://fr.wikipedia.org/api/rest_v1/page/summary/${enc(m.q)}`);
  m.reply(`📚 *${r.title}*\n\n${r.extract}`);
});
cmd({ ...T, name: 'time', desc: 'Heure (time Africa/Porto-Novo)' }, m => {
  try { m.reply('🕒 ' + new Date().toLocaleString('fr-FR', { timeZone: m.q || 'UTC', dateStyle: 'full', timeStyle: 'medium' })); }
  catch { m.reply('Fuseau inconnu. Exemple : Europe/Paris'); }
});
cmd({ ...T, name: 'define', desc: 'Définition (EN)' }, async m => {
  if (need(m, 'define <mot>')) return;
  const r = await getJson(`https://api.dictionaryapi.dev/api/v2/entries/en/${enc(m.q)}`);
  m.reply(`📖 *${r[0].word}*\n${r[0].meanings[0].partOfSpeech} : ${r[0].meanings[0].definitions[0].definition}`);
});
cmd({ ...T, name: 'ip', desc: 'Infos sur une IP' }, async m => {
  if (need(m, 'ip <adresse>')) return;
  const r = await getJson(`http://ip-api.com/json/${enc(m.q)}`);
  m.reply(r.status === 'success' ? `🌐 ${r.query}\n📍 ${r.city}, ${r.country}\n🏢 ${r.isp}` : 'Adresse invalide.');
});
