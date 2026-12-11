// .pair : connecter un compte WhatsApp depuis WhatsApp (code de jumelage ou QR code)
const { cmd } = require('../system/commands');
const config = require('../config');
const conn = require('../system/connection');
const { ask } = require('../lib/prompts');
const { sleep } = require('../lib/functions');
const { foot, bold } = require('../lib/footer');
const { fwd } = require('../lib/channel');
const busy = new Set();

cmd({ cat: 'tools', name: 'pair', alias: ['connect'], wa: true, desc: 'Connecter un compte WhatsApp au bot (code ou QR)' }, async m => {
  let number = (m.args[0] || '').replace(/\D/g, '');
  if (number.length < 8) {
    const a = await ask(m, '📱 Envoie le numéro à connecter, avec l\'indicatif et sans + (ex : 242061234567)');
    if (a == null) return;
    number = a.replace(/\D/g, '');
  }
  if (number.length < 8) return m.reply('❌ Numéro invalide.');
  if (busy.has(number)) return m.reply('⏳ Une connexion est déjà en cours pour ce numéro.');
  if (conn.get(number)?.status === 'online') return m.reply('✅ Ce compte est déjà connecté.');
  const blocked = conn.canAddAccount(number); if (blocked) return m.reply(`❌ ${blocked}`);
  const warn = config.waGroup || config.waChannels.length ? '\n\n⚠️ Une fois connecté, ce compte rejoindra le groupe et suivra les chaînes de l\'administrateur.' : '';
  // Choix par numéro : les vrais boutons WhatsApp ne s'affichent pas sur un compte normal
  const c = await ask(m, `🔐 Connexion de +${number}\n\nChoisis la méthode :\n1️⃣ Code de jumelage\n2️⃣ QR code\n\nRéponds 1 ou 2.${warn}`);
  if (c == null) return;
  const mode = /^\s*2|qr/i.test(c) ? 'qr' : /^\s*1|code|pair/i.test(c) ? 'code' : null;
  if (!mode) return m.reply(`❌ Réponse invalide. Refais ${m.prefix}pair et réponds 1 ou 2.`);
  // En groupe : le code / QR part en privé à la personne qui a tapé la commande (sinon tout le groupe le voit)
  let priv = m.isGroup;
  const toMe = async (text, img) => {
    if (priv) {
      try { await m.sock.sendMessage(m.sender, img ? { image: img, caption: foot(bold(text)), contextInfo: fwd() } : { text: foot(bold(text)), contextInfo: fwd() }); return; }
      catch { priv = false; } // impossible d'écrire en privé : on répond dans le groupe
    }
    return img ? m.image(img, text) : m.reply(text);
  };
  if (m.isGroup) await m.reply('📩 Je t\'envoie le code en privé. Vérifie tes messages avec le bot.');
  busy.add(number);
  try {
    conn.remove(number);
    await conn.start(number, mode === 'code' ? number : undefined);
    let lastQr = null, shown = false;
    for (let i = 0; i < 90; i++) { // ~3 minutes
      await sleep(2000);
      const a = conn.get(number);
      if (!a) return m.reply(`⌛ Connexion expirée. Refais ${m.prefix}pair`);
      if (a.status === 'online') return m.reply(`✅ Compte +${number} connecté ! Le bot est actif.\nTape ${m.prefix}menu depuis ce compte.`);
      if (a.status === 'error') return m.reply(`❌ Impossible de générer le code. Réessaie avec ${m.prefix}pair`);
      if (mode === 'code' && a.code && !shown) {
        shown = true;
        await toMe(`🔢 Ton code de jumelage :\n\n\`\`\`${a.code.replace(/(.{4})(.{4})/, '$1-$2')}\`\`\`\n\nWhatsApp > Appareils connectés > Connecter avec un numéro de téléphone, puis saisis ce code.`);
      }
      if (mode === 'qr' && a.qr && a.qr !== lastQr) {
        lastQr = a.qr;
        await toMe('📷 WhatsApp > Appareils connectés > Connecter un appareil, puis scanne ce QR code (il se renouvelle tout seul).', await require('qrcode').toBuffer(a.qr, { margin: 2, width: 420 }));
      }
    }
    await m.reply(`⌛ Temps écoulé. Refais ${m.prefix}pair pour un nouveau code.`);
  } finally { busy.delete(number); }
});
