// Créer un groupe / une chaîne WhatsApp depuis le bot
const { cmd } = require('../system/commands');
const config = require('../config');
const { ask } = require('../lib/prompts');
const cooldown = new Map(), COOL = 10 * 60 * 1000;
// 1 création toutes les 10 minutes par personne (WhatsApp sanctionne les créations en série) ; le propriétaire est libre
const wait = (m, kind) => {
  if (config.owners.includes(m.uid)) return 0;
  const key = `${kind}:${m.uid}`, t = cooldown.get(key), left = t ? COOL - (Date.now() - t) : 0;
  if (left > 0) return Math.ceil(left / 60000);
  cooldown.set(key, Date.now()); return 0;
};

cmd({ cat: 'tools', wa: true, name: 'creategroup', alias: ['newgroup', 'cg'], desc: 'Créer un groupe WhatsApp (creategroup Nom)' }, async m => {
  const name = (m.q || await ask(m, '👥 Quel nom pour le nouveau groupe ?') || '').trim().slice(0, 60);
  if (!name) return;
  const w = wait(m, 'group'); if (w) return m.reply(`⏳ Réessaie dans ${w} min.`);
  const g = await m.sock.groupCreate(name, m.sender === m.me ? [] : [m.sender]);
  await m.sock.groupParticipantsUpdate(g.id, [m.sender], 'promote').catch(() => {});
  const c = await m.sock.groupInviteCode(g.id).catch(() => null);
  m.reply(`✅ Groupe créé : ${name}${c ? `\nhttps://chat.whatsapp.com/${c}` : ''}`);
});
cmd({ cat: 'tools', wa: true, name: 'createchannel', alias: ['newchannel', 'cc'], desc: 'Créer une chaîne WhatsApp (createchannel Nom | description)' }, async m => {
  let [name, ...d] = (m.q || (await ask(m, '📢 Nom de la chaîne ? (tu peux ajouter une description après |)')) || '').split('|');
  name = (name || '').trim().slice(0, 60); if (!name) return;
  const w = wait(m, 'channel'); if (w) return m.reply(`⏳ Réessaie dans ${w} min.`);
  const md = await m.sock.newsletterCreate(name, d.join('|').trim());
  m.reply(`✅ Chaîne créée : ${name}${md?.invite ? `\nhttps://whatsapp.com/channel/${md.invite}` : ''}`);
});
