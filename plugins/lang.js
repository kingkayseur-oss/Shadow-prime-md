const { cmd } = require('../system/commands');
const i18n = require('../lib/i18n');

cmd({ cat: 'general', name: 'lang', alias: ['language', 'langue'], wa: true, desc: 'Choisir la langue du bot (70+ langues)' }, async m => {
  if (!m.isOwner) return m.reply('⛔ Réservé au propriétaire du compte.');
  const direct = (m.args[0] || '').toLowerCase();
  let code = i18n.LANGS.find(([c]) => c.toLowerCase() === direct)?.[0]; // .lang en
  if (!code) code = await i18n.chooseLanguage(m);
  if (code) await i18n.apply(m, code);
});
