// Signature ajoutée à la fin de TOUS les messages du bot
const WA = '> *POWERED BY MR KING KAYSEUR THE GLITCH DEV 💀*';
const TG = '> POWERED BY MR KING KAYSEUR THE GLITCH DEV 💀';
const strip = t => String(t ?? '').replace(/\n*>\s*[*〔]?\s*POWERED BY[^\n]*\s*$/i, '').trimEnd();
exports.foot = (t, tg) => { const s = strip(t); return (s ? s + '\n\n' : '') + (tg ? TG : WA); };

// Met chaque ligne en gras italique (WhatsApp). On laisse intacts : code (```), lignes avec lien, citation (>) et lignes vides.
// Pour désactiver : BOLD=false dans .env
exports.bold = t => {
  if (t == null || process.env.BOLD === 'false') return t;
  let fence = false;
  return String(t).split('\n').map(line => {
    if (line.trim().startsWith('```')) { fence = !fence; return line; }
    if (fence || !line.trim() || /^\s*>/.test(line) || /https?:\/\//i.test(line)) return line;
    const plain = line.replace(/\*/g, '').trim();
    return plain ? `*_${plain}_*` : line;
  }).join('\n');
};
