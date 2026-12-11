const { cmd } = require('../system/commands');
const db = require('../lib/database');
const { num, target } = require('../lib/utils');
const G = { cat: 'group', group: true, wa: true };
const A = { ...G, admin: true, botAdmin: true };
const meta = m => m.sock.groupMetadata(m.chat);
const admins = async m => (await meta(m)).participants.filter(p => p.admin).map(p => p.id);

cmd({ ...G, name: 'admins', desc: 'Liste des admins' }, async m => { const a = await admins(m); m.send({ text: `🛡️ Admins (${a.length})\n\n` + a.map(i => `• @${num(i)}`).join('\n'), mentions: a }); });
cmd({ ...G, name: 'tagadmin', alias: ['tagadmins'], desc: 'Mentionner les admins' }, async m => { const a = await admins(m); m.send({ text: `📣 ${m.q || 'Admins, on a besoin de vous !'}\n\n` + a.map(i => `• @${num(i)}`).join('\n'), mentions: a }); });
cmd({ ...G, name: 'poll', desc: 'Sondage : poll question | choix1 | choix2' }, m => {
  const [q, ...o] = (m.q || '').split('|').map(s => s.trim()).filter(Boolean);
  if (!q || o.length < 2) return m.reply(`Usage : ${m.prefix}poll Question | choix 1 | choix 2`);
  m.send({ poll: { name: q, values: o.slice(0, 12), selectableCount: 1 } });
});
cmd({ ...G, owner: true, name: 'leave', desc: 'Le bot quitte le groupe' }, async m => { await m.reply('👋 Je quitte le groupe.'); await m.sock.groupLeave(m.chat); });
cmd({ ...A, name: 'setppgc', desc: 'Changer la photo du groupe (réponds à une image)' }, async m => {
  if (!/image/i.test(m.mediaType || '')) return m.reply('📎 Réponds à une image avec cette commande.');
  await m.sock.updateProfilePicture(m.chat, await m.download()); m.react('✅');
});
cmd({ ...G, name: 'rules', desc: 'Règles du groupe' }, m => m.reply(db.group(m.chat).rules ? `📜 Règles\n\n${db.group(m.chat).rules}` : `Aucune règle définie. Un admin peut utiliser ${m.prefix}setrules <texte>.`));
cmd({ ...G, admin: true, name: 'setrules', desc: 'Définir les règles du groupe' }, m => {
  if (!m.q) return m.reply(`Usage : ${m.prefix}setrules <texte>`);
  db.group(m.chat).rules = m.q; db.save('groups'); m.reply('✅ Règles enregistrées.');
});
cmd({ ...G, name: 'listwarn', desc: 'Avertissements du groupe' }, m => {
  const l = Object.entries(db.get('warnings')).filter(([k]) => k.includes(m.chat));
  m.send({ text: l.length ? '⚠️ Avertissements\n\n' + l.map(([k, v]) => `• @${k.split(':').pop()} : ${v} (${k.startsWith('link:') ? 'liens' : 'warn'})`).join('\n') : 'Aucun avertissement.', mentions: l.map(([k]) => k.split(':').pop() + '@s.whatsapp.net') });
});
cmd({ ...A, name: 'invite', desc: 'Envoyer le lien du groupe à un numéro' }, async m => {
  const n = (m.q || '').replace(/\D/g, '');
  if (n.length < 8) return m.reply(`Usage : ${m.prefix}invite 242061234567`);
  await m.sock.sendMessage(n + '@s.whatsapp.net', { text: `👥 Invitation : https://chat.whatsapp.com/${await m.sock.groupInviteCode(m.chat)}` }); m.react('✅');
});
for (const [name, act, label] of [['approveall', 'approve', 'acceptées'], ['rejectall', 'reject', 'refusées']]) {
  cmd({ ...A, name, desc: `Demandes d'adhésion : toutes ${label}` }, async m => {
    const l = await m.sock.groupRequestParticipantsList(m.chat);
    if (!l.length) return m.reply('Aucune demande en attente.');
    await m.sock.groupRequestParticipantsUpdate(m.chat, l.map(x => x.jid || x.phone_number), act);
    m.reply(`✅ ${l.length} demande(s) ${label}.`);
  });
}
cmd({ ...G, admin: true, name: 'antidelete', desc: 'Renvoyer les messages supprimés (on/off)' }, m => {
  const v = (m.args[0] || '').toLowerCase();
  if (!['on', 'off'].includes(v)) return m.reply(`Usage : ${m.prefix}antidelete on|off`);
  db.group(m.chat).antidelete = v === 'on'; db.save('groups'); m.reply(`✅ antidelete : ${v}`);
});
