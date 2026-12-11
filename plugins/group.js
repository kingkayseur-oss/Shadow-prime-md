const { cmd } = require('../system/commands');
const db = require('../lib/database');
const { num, target } = require('../lib/utils');
const { sleep } = require('../lib/functions');
const G = { cat: 'group', group: true, wa: true };
const A = { ...G, admin: true, botAdmin: true };
const ids = async m => (await m.sock.groupMetadata(m.chat)).participants.map(p => p.id);

cmd({ ...G, name: 'tagall', alias: ['everyone'], admin: true, desc: 'Mentionner tous les membres' }, async m => {
  const l = await ids(m);
  m.send({ text: `📣 *${m.q || 'Attention !'}*\n\n` + l.map(i => `• @${num(i)}`).join('\n'), mentions: l });
});
cmd({ ...G, name: 'hidetag', alias: ['notify'], admin: true, desc: 'Message avec mention cachée' }, async m => m.send({ text: m.q || '👀', mentions: await ids(m) }));
for (const [n, a] of Object.entries({ kick: 'remove', add: 'add', promote: 'promote', demote: 'demote' })) {
  cmd({ ...A, name: n, desc: `${n} un membre` }, async m => {
    const t = target(m); if (!t) return m.reply('❗ Mentionne, réponds ou donne un numéro.');
    await m.sock.groupParticipantsUpdate(m.chat, [t], a); m.react('✅');
  });
}
cmd({ ...A, name: 'link', alias: ['gclink'], desc: 'Lien d\'invitation' }, async m => m.reply('🔗 https://chat.whatsapp.com/' + await m.sock.groupInviteCode(m.chat)));
cmd({ ...A, name: 'revoke', desc: 'Réinitialiser le lien' }, async m => { await m.sock.groupRevokeInvite(m.chat); m.reply('♻️ Lien réinitialisé.'); });
cmd({ ...A, name: 'gname', desc: 'Changer le nom du groupe' }, async m => { if (!m.q) return m.reply('Usage : gname <nom>'); await m.sock.groupUpdateSubject(m.chat, m.q); m.react('✅'); });
cmd({ ...A, name: 'gdesc', desc: 'Changer la description' }, async m => { if (!m.q) return m.reply('Usage : gdesc <texte>'); await m.sock.groupUpdateDescription(m.chat, m.q); m.react('✅'); });
cmd({ ...A, name: 'close', alias: ['mute'], desc: 'Seuls les admins écrivent' }, async m => { await m.sock.groupSettingUpdate(m.chat, 'announcement'); m.reply('🔒 Groupe fermé.'); });
cmd({ ...A, name: 'open', alias: ['unmute'], desc: 'Tout le monde écrit' }, async m => { await m.sock.groupSettingUpdate(m.chat, 'not_announcement'); m.reply('🔓 Groupe ouvert.'); });
for (const k of ['antilink', 'welcome', 'autodl']) {
  cmd({ ...G, name: k, admin: true, desc: `Activer/désactiver ${k} (on/off)` }, m => {
    const v = (m.args[0] || '').toLowerCase();
    if (!['on', 'off'].includes(v)) return m.reply(`Usage : ${m.prefix}${k} on|off`);
    db.group(m.chat)[k] = v === 'on'; db.save('groups'); m.reply(`✅ ${k} : ${v}`);
  });
}
cmd({ ...A, name: 'warn', desc: 'Avertir (3 = expulsion)' }, async m => {
  const t = target(m); if (!t) return m.reply('❗ Mentionne ou réponds à quelqu\'un.');
  const w = db.get('warnings'), k = `${m.chat}:${num(t)}`;
  w[k] = (w[k] || 0) + 1; db.save('warnings');
  if (w[k] >= 3) { delete w[k]; await m.sock.groupParticipantsUpdate(m.chat, [t], 'remove'); return m.reply('🚫 3 avertissements : membre expulsé.'); }
  m.reply(`⚠️ @${num(t)} : avertissement ${w[k]}/3`, [t]);
});
cmd({ ...G, name: 'resetwarn', admin: true, desc: 'Remettre les avertissements à zéro' }, m => {
  const t = target(m); if (!t) return m.reply('❗ Mentionne ou réponds à quelqu\'un.');
  delete db.get('warnings')[`${m.chat}:${num(t)}`]; db.save('warnings'); m.reply('✅ Avertissements effacés.');
});
cmd({ ...A, name: 'kickall', alias: ['removeall'], desc: 'Expulser tous les non-admins (kickall confirm)' }, async m => {
  if ((m.args[0] || '').toLowerCase() !== 'confirm') return m.reply(`⚠️ Cela expulse TOUS les membres non-admins.\nPour valider, tape : *${m.prefix}kickall confirm*`);
  const meta = await m.sock.groupMetadata(m.chat);
  const list = meta.participants.filter(p => !p.admin && num(p.id) !== num(m.me)).map(p => p.id);
  if (!list.length) return m.reply('Aucun membre à expulser.');
  await m.reply(`🧹 Expulsion de ${list.length} membre(s) en cours…`);
  for (let i = 0; i < list.length; i += 5) {
    await m.sock.groupParticipantsUpdate(m.chat, list.slice(i, i + 5), 'remove').catch(() => {});
    await sleep(2000);
  }
  m.reply('✅ Terminé.');
});
cmd({ ...G, name: 'groupinfo', alias: ['ginfo'], desc: 'Infos du groupe' }, async m => {
  const g = await m.sock.groupMetadata(m.chat), admins = g.participants.filter(p => p.admin).length;
  m.reply(`👥 *${g.subject}*\n🆔 ${g.id}\n👤 Membres : ${g.participants.length}\n🛡️ Admins : ${admins}\n📅 Créé : ${new Date(g.creation * 1000).toLocaleDateString('fr-FR')}\n\n${g.desc || 'Pas de description.'}`);
});
