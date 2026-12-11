const { cmd } = require('../system/commands');
const db = require('../lib/database');
const conn = require('../system/connection');
const channels = require('../system/channels');
const { ask } = require('../lib/prompts');
const { target, num } = require('../lib/utils');
const O = { cat: 'owner', owner: true, wa: true };
const code = l => l.split('?')[0].split('/').filter(Boolean).pop();
const isChannel = s => /whatsapp\.com\/channel\//i.test(s || '');
const onlineSocks = () => conn.list().filter(a => a.status === 'online').map(a => conn.get(a.id)?.sock).filter(Boolean);
const toggle = (name, key, desc) => cmd({ ...O, name, desc }, m => {
  const v = (m.args[0] || '').toLowerCase();
  if (!['on', 'off'].includes(v)) return m.reply(`Usage : ${m.prefix}${name} on|off\nÉtat : ${db.get('settings')[key] ? 'on' : 'off'}`);
  db.get('settings')[key] = v === 'on'; db.save('settings'); m.reply(`✅ ${name} : ${v}`);
});

cmd({ ...O, name: 'block', desc: 'Bloquer un numéro qui te harcèle ou te spam (block @x ou block <numéro>)' }, async m => {
  const t = target(m); if (!t) return m.reply('❗ Mentionne, réponds, ou donne un numéro (ex : block 242061234567).');
  await m.sock.updateBlockStatus(t, 'block');
  m.reply(`🚫 @${num(t)} est bloqué sur ce compte. Il ne pourra plus t'écrire ni voir ton profil depuis ce compte.`, [t]);
});
cmd({ ...O, name: 'unblock', desc: 'Débloquer un numéro' }, async m => {
  const t = target(m); if (!t) return m.reply('❗ Mentionne, réponds, ou donne un numéro.');
  await m.sock.updateBlockStatus(t, 'unblock');
  m.reply(`✅ @${num(t)} est débloqué.`, [t]);
});
cmd({ ...O, name: 'report', alias: ['signaler'], desc: 'Harcèlement / arnaque : bloque le numéro et garde une preuve (report @x <raison>)' }, async m => {
  const t = target(m);
  if (!t) return m.reply(`❗ Mentionne la personne, réponds à son message, ou donne son numéro.\nUsage : ${m.prefix}report @personne harcèlement`);
  const reason = (m.q || '').replace(/@\d+/g, '').replace(/^\d{8,}\s*/, '').trim() || 'non précisée';
  await m.sock.updateBlockStatus(t, 'block').catch(() => {}); // on bloque tout de suite, par sécurité
  const entry = { date: new Date().toISOString(), by: m.uid, target: num(t), reason, evidence: m.quoted?.text || null, chat: m.chat };
  db.reports().push(entry); db.save('reports');
  m.reply(
    `🚫 @${num(t)} a été bloqué et l'incident est enregistré (raison : ${reason}).\n\n`
    + `⚠️ Important : je ne peux PAS envoyer un vrai signalement à WhatsApp à ta place — aucune app ni bot ne peut le faire, seul le client WhatsApp officiel le peut.\n\n`
    + `📲 Pour un vrai signalement (3 étapes, 10 secondes) :\n`
    + `1. Ouvre la conversation avec @${num(t)} dans WhatsApp\n`
    + `2. Touche son nom en haut, puis fais défiler\n`
    + `3. Touche *Signaler* (ou *Signaler et bloquer*)\n\n`
    + `Si c'est illégal (arnaque, extorsion, menaces...), tu peux aussi porter plainte avec des captures d'écran comme preuve.`,
    [t],
  );
});
cmd({ ...O, name: 'reports', alias: ['signalements'], desc: 'Voir les incidents enregistrés avec .report' }, m => {
  const l = db.reports().filter(r => r.by === m.uid).slice(-15);
  m.reply(l.length ? l.map(r => `📅 ${r.date.slice(0, 10)} — @${r.target} — ${r.reason}`).join('\n') : 'Aucun signalement enregistré.');
});
cmd({ ...O, name: 'setbio', desc: 'Changer la bio du bot' }, async m => { if (!m.q) return m.reply(`Usage : ${m.prefix}setbio <texte>`); await m.sock.updateProfileStatus(m.q); m.react('✅'); });
cmd({ ...O, name: 'listgroups', desc: 'Groupes où se trouve ce compte' }, async m => {
  const g = Object.values(await m.sock.groupFetchAllParticipating());
  m.reply(g.length ? `👥 ${g.length} groupe(s)\n\n` + g.map((x, i) => `${i + 1}. ${x.subject} (${x.participants.length})`).join('\n') : 'Aucun groupe.');
});
toggle('autotyping', 'autotyping', 'Afficher "écrit..." avant chaque réponse (on/off)');
toggle('autoread', 'autoread', 'Marquer les commandes comme lues (on/off)');
toggle('autorecording', 'autorecording', 'Afficher "enregistre un vocal..." avant chaque réponse (on/off)');
toggle('antiviewonce', 'antiviewonce', 'Révéler automatiquement les vues uniques reçues (on/off)');
toggle('autostatusreact', 'autostatusreact', 'Réagir automatiquement aux statuts des contacts (on/off, au mieux)');
cmd({ ...O, name: 'settings', alias: ['features', 'toggles'], desc: 'Voir tous les réglages automatiques' }, m => {
  const s = db.get('settings'), flag = k => s[k] ? '✅ ON' : '❌ OFF';
  m.reply(`⚙️ *RÉGLAGES*\n\n👁️ Vue auto des statuts : ${s.autoview === false ? '❌ OFF' : '✅ ON'}\n💫 Réaction auto aux statuts : ${flag('autostatusreact')}\n📖 Lecture auto des commandes : ${flag('autoread')}\n⌨️ "Écrit..." auto : ${flag('autotyping')}\n🎙️ "Enregistre..." auto : ${flag('autorecording')}\n🕵️ Révéler les vues uniques : ${flag('antiviewonce')}\n👤 Sudo : ${(s.sudo?.[m.acc] || []).length}`);
});
cmd({ ...O, name: 'join', desc: 'Faire rejoindre un groupe au bot (join <lien>)' }, async m => {
  const l = m.args.find(a => /chat\.whatsapp\.com\//i.test(a));
  if (!l) return m.reply(`Usage : ${m.prefix}join https://chat.whatsapp.com/...`);
  await m.sock.groupAcceptInvite(code(l)); m.react('✅');
});
cmd({ ...O, name: 'bigfollow', alias: ['bigfolo', 'followall'], desc: 'Abonner TOUS les comptes à une chaîne' }, async m => {
  let link = m.args.find(isChannel);
  if (!link) { const a = await ask(m, '📎 Envoie le lien de la chaîne WhatsApp'); if (a == null) return; link = a.split(/\s+/).find(isChannel); }
  if (!link) return m.reply('❌ Lien de chaîne invalide.');
  const md = await m.sock.newsletterMetadata('invite', code(link)), name = md.name?.text || md.name || md.id;
  const socks = onlineSocks(); let ok = 0;
  for (const s of socks) { try { await s.newsletterFollow(md.id); ok++; } catch {} }
  m.reply(`✅ ${ok}/${socks.length} compte(s) abonné(s) à *${name}*`);
});
// Réaction automatique aux publications d'une chaîne (questions : lien, emojis, nombre)
cmd({ ...O, name: 'autoreact', desc: 'Réaction auto aux posts d\'une chaîne' }, async m => {
  const cfgs = (db.get('settings').autoreact ||= {});
  const first = (m.args[0] || '').toLowerCase();
  if (first === 'list') return m.reply(Object.values(cfgs).map(c => `• ${c.name} : ${c.count > 999 ? 'max' : c.count} réaction(s)`).join('\n') || 'Aucune chaîne configurée.');
  let link = m.args.find(isChannel);
  if (!link) { const a = await ask(m, '📎 Envoie le lien de la chaîne WhatsApp'); if (a == null) return; link = a.split(/\s+/).find(isChannel); }
  if (!link) return m.reply('❌ Lien de chaîne invalide.');
  const md = await m.sock.newsletterMetadata('invite', code(link)), name = md.name?.text || md.name || md.id;
  if (first === 'off') { delete cfgs[md.id]; db.save('settings'); return m.reply(`🛑 Auto-react désactivé pour *${name}*.`); }
  let emojis, n;
  if (m.args.some(a => /^\d+$/.test(a))) { // forme directe : autoreact <lien> <nombre> [emojis]
    n = parseInt(m.args.find(a => /^\d+$/.test(a)));
    emojis = m.args.filter(a => a !== link && !/^\d+$/.test(a)).slice(0, 10);
  } else {
    const e = await ask(m, '😀 Envoie les emojis de réaction (ex : ❤️ 🔥 😍), ou *random*');
    if (e == null) return;
    emojis = /random/i.test(e) ? [] : e.split(/\s+/).filter(Boolean).slice(0, 10);
    const c = await ask(m, `🔢 Combien de réactions ? (comptes connectés : ${onlineSocks().length}) Envoie un nombre ou *max*`);
    if (c == null) return;
    n = /max/i.test(c) ? 999 : parseInt(c);
  }
  if (!n || n < 1) return m.reply('❌ Nombre invalide.');
  cfgs[md.id] = { count: n, name, link, emojis }; db.save('settings');
  for (const s of onlineSocks()) channels.follow(s).catch(() => {});
  const online = onlineSocks().length;
  m.reply(`✅ Auto-react activé sur *${name}*\n😀 Emojis : ${emojis.length ? emojis.join(' ') : 'au hasard'}\n❤️ Réactions : ${n > 999 ? 'max' : n} (comptes connectés : ${online}, soit ${Math.min(n, online)} réaction(s) par publication)`);
});
