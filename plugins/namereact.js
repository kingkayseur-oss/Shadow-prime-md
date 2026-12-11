// .namereact : les réactions d'une chaîne écrivent un nom (une lettre par compte : K, I, N, G…)
const { cmd } = require('../system/commands');
const db = require('../lib/database');
const conn = require('../system/connection');
const channels = require('../system/channels');
const { ask } = require('../lib/prompts');
const isChannel = s => /whatsapp\.com\/channel\//i.test(s || '');
const code = l => l.split('?')[0].split('/').filter(Boolean).pop();
const socks = () => conn.list().filter(a => a.status === 'online').map(a => conn.get(a.id)?.sock).filter(Boolean);

cmd({ cat: 'owner', owner: true, wa: true, name: 'namereact', alias: ['reactname', 'reactnom'], desc: 'Les réactions d\'une chaîne écrivent un nom' }, async m => {
  const cfgs = (db.get('settings').autoreact ||= {});
  const off = (m.args[0] || '').toLowerCase() === 'off';
  let link = m.args.find(isChannel), name = m.args.find(a => !isChannel(a) && a.toLowerCase() !== 'off');
  if (!off && !name) { const a = await ask(m, '✍️ Quel nom doit s\'écrire avec les réactions ? (ex : KING)'); if (a == null) return; name = a; }
  if (!link) { const a = await ask(m, '📎 Envoie le lien de la chaîne WhatsApp'); if (a == null) return; link = a.split(/\s+/).find(isChannel); }
  if (!link) return m.reply('❌ Lien de chaîne invalide.');
  const md = await m.sock.newsletterMetadata('invite', code(link)), cname = md.name?.text || md.name || md.id;
  if (off) { delete cfgs[md.id]; db.save('settings'); return m.reply(`🛑 Réactions-nom désactivées pour *${cname}*.`); }
  const letters = [...String(name).toUpperCase()].filter(c => /[A-Z]/.test(c)).slice(0, 12).join('');
  if (!letters) return m.reply('❌ Le nom doit contenir des lettres (A-Z).');
  cfgs[md.id] = { count: 999, name: letters, link, emojis: [] }; db.save('settings');
  const list = socks(); for (const s of list) channels.follow(s).catch(() => {});
  m.reply(`✅ Réactions-nom activées sur *${cname}*\n✍️ Nom : ${letters}\n📱 Comptes connectés : ${list.length}\n\nÀ chaque publication, chaque compte réagit avec une lettre (${[...letters].join(' ')}, puis on recommence). Il faut au moins ${letters.length} comptes pour écrire le nom en entier.`);
});
