// .pc : PC virtuel (simulation) avec écran en image. Thèmes : Linux, Kali, Termux. Aucun accès au vrai serveur.
const { exec } = require('child_process');
const { cmd } = require('../system/commands');
const config = require('../config');
const { ask, listen } = require('../lib/prompts');
const bn = require('../lib/functions');

const THEMES = {
  1: { id: 'linux', name: 'Ubuntu', user: 'user', host: 'shadow-pc', home: '/home/user', bg: '#2d0a31', fg: '#eeeeee', accent: '#8ae234', bar: '#3a1a3f', prompt: (t, cwd) => `${t.user}@${t.host}:${cwd}$ ` },
  2: { id: 'kali', name: 'Kali Linux (thème)', user: 'root', host: 'kali', home: '/root', bg: '#10131a', fg: '#dfe6ee', accent: '#5aa9ff', bar: '#1b2030', prompt: (t, cwd) => `┌──(${t.user}㉿${t.host})-[${cwd}]\n└─# ` },
  3: { id: 'termux', name: 'Termux', user: 'u0_a123', host: 'localhost', home: '/data/data/com.termux/files/home', bg: '#000000', fg: '#ffffff', accent: '#33ff66', bar: '#1a1a1a', prompt: (t, cwd) => `${cwd.startsWith(t.home) ? '~' + cwd.slice(t.home.length) : cwd} $ ` },
};
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const COLS = 62, ROWS = 22;

function newFs(t) {
  const root = { home: {}, etc: { hostname: t.host + '\n', 'os-release': `NAME="${t.name}"\n` }, tmp: {}, var: { log: {} }, usr: { bin: {} } };
  let d = root; for (const p of t.home.split('/').filter(Boolean)) d = d[p] = d[p] || {};
  Object.assign(d, { Documents: {}, Downloads: {}, 'readme.txt': `Bienvenue sur ${t.name} !\nCeci est un PC virtuel : tape "help" pour voir les commandes.\n`, 'notes.txt': 'SHADOW PRIME MD\n' });
  return root;
}
const split = p => p.split('/').filter(Boolean);
function norm(cwd, p) { const out = p.startsWith('/') ? [] : split(cwd); for (const s of split(p)) s === '..' ? out.pop() : s !== '.' && out.push(s); return '/' + out.join('/'); }
function get(fs, path) { let n = fs; for (const s of split(path)) { if (typeof n !== 'object' || !(s in n)) return undefined; n = n[s]; } return n; }
function parent(fs, path) { const p = split(path), name = p.pop(); return [get(fs, '/' + p.join('/')), name]; }
const isDir = n => n && typeof n === 'object';

// Commandes virtuelles. Retourne les lignes de sortie (ou null pour quitter).
function run(s, line) {
  const [cmdName, ...a] = line.trim().split(/\s+/), rest = a.join(' '), t = s.theme;
  const fsn = s.fs, abs = p => norm(s.cwd, p || '.');
  switch (cmdName) {
    case '': return [];
    case 'exit': case 'quit': return null;
    case 'help': return ['Commandes : ls cd pwd cat echo mkdir touch rm cp mv whoami id hostname', 'uname date uptime free df neofetch calc history clear ping exit', '(PC virtuel : aucune commande réelle n\'est exécutée)'];
    case 'pwd': return [s.cwd];
    case 'whoami': return [t.user];
    case 'id': return [`uid=1000(${t.user}) gid=1000(${t.user}) groups=1000(${t.user})`];
    case 'hostname': return [t.host];
    case 'uname': return [a[0] === '-a' ? `Linux ${t.host} 6.8.0-shadow #1 SMP x86_64 GNU/Linux` : 'Linux'];
    case 'date': return [new Date().toString()];
    case 'uptime': return [` ${new Date().toTimeString().slice(0, 8)} up ${Math.floor(process.uptime() / 3600)}h, 1 user, load average: 0.12, 0.08, 0.05`];
    case 'free': return ['              total        used        free', 'Mem:        2048000      612000     1436000', 'Swap:             0           0           0'];
    case 'df': return ['Filesystem     Size  Used Avail Use% Mounted on', '/dev/vda1       20G  6.1G   14G  31% /'];
    case 'clear': s.lines = []; return [];
    case 'history': return s.hist.map((h, i) => `${String(i + 1).padStart(4)}  ${h}`);
    case 'neofetch': return [`${t.user}@${t.host}`, '-----------------', `OS: ${t.name}`, 'Kernel: 6.8.0-shadow', `Uptime: ${Math.floor(process.uptime() / 60)} min`, 'Shell: bash 5.2', 'CPU: Virtual CPU (2)', 'Memory: 612MiB / 2000MiB', `Bot: ${config.botName}`];
    case 'calc': { if (!/^[\d+\-*/%().\s^]+$/.test(rest)) return ['usage: calc 12*(3+4)']; try { return [String(Function(`"use strict";return (${rest.replace(/\^/g, '**')})`)())]; } catch { return ['erreur']; } }
    case 'ping': return rest ? [`PING ${rest}: 56 data bytes`, `64 bytes from ${rest}: icmp_seq=1 ttl=57 time=${bn.rand(8, 40)}.${bn.rand(0, 9)} ms`, '(simulation : aucun paquet réel envoyé)'] : ['usage: ping hôte'];
    case 'echo': {
      const m = rest.match(/^(.*?)\s*(>>?)\s*(\S+)$/);
      if (!m) return [rest.replace(/^["']|["']$/g, '')];
      const [par, name] = parent(fsn, abs(m[3])); if (!isDir(par)) return [`bash: ${m[3]}: Aucun fichier ou dossier de ce type`];
      const txt = m[1].replace(/^["']|["']$/g, '') + '\n'; par[name] = m[2] === '>>' && typeof par[name] === 'string' ? par[name] + txt : txt; return [];
    }
    case 'ls': {
      const flags = a.filter(x => x.startsWith('-')).join(''), p = a.find(x => !x.startsWith('-')), n = get(fsn, abs(p));
      if (n === undefined) return [`ls: impossible d'accéder à '${p}': Aucun fichier ou dossier de ce type`];
      if (!isDir(n)) return [p];
      const names = Object.keys(n).filter(k => flags.includes('a') || !k.startsWith('.')).sort();
      if (flags.includes('a')) names.unshift('.', '..');
      return flags.includes('l') ? names.map(k => `${isDir(n[k]) || k === '.' || k === '..' ? 'drwxr-xr-x' : '-rw-r--r--'} 1 ${t.user} ${t.user} ${String(typeof n[k] === 'string' ? n[k].length : 4096).padStart(5)} ${k}`) : [names.join('  ')];
    }
    case 'cd': { const p = abs(a[0] || t.home), n = get(fsn, p); if (n === undefined) return [`bash: cd: ${a[0]}: Aucun fichier ou dossier de ce type`]; if (!isDir(n)) return [`bash: cd: ${a[0]}: N'est pas un dossier`]; s.cwd = p; return []; }
    case 'cat': { if (!a[0]) return ['usage: cat fichier']; const n = get(fsn, abs(a[0])); return n === undefined ? [`cat: ${a[0]}: Aucun fichier ou dossier de ce type`] : isDir(n) ? [`cat: ${a[0]}: est un dossier`] : n.replace(/\n$/, '').split('\n'); }
    case 'mkdir': { const [par, name] = parent(fsn, abs(a[0])); if (!a[0] || !isDir(par)) return ['mkdir: impossible de créer le dossier']; if (name in par) return [`mkdir: '${a[0]}' existe déjà`]; par[name] = {}; return []; }
    case 'touch': { const [par, name] = parent(fsn, abs(a[0])); if (!a[0] || !isDir(par)) return ['touch: impossible de créer le fichier']; if (!(name in par)) par[name] = ''; return []; }
    case 'rm': { const f = a.filter(x => !x.startsWith('-')), r = a.some(x => /^-[a-z]*r/i.test(x)); if (!f[0]) return ['usage: rm [-r] cible']; const [par, name] = parent(fsn, abs(f[0])); if (!isDir(par) || !(name in par)) return [`rm: impossible de supprimer '${f[0]}': Aucun fichier ou dossier de ce type`]; if (isDir(par[name]) && !r) return [`rm: impossible de supprimer '${f[0]}': est un dossier (utilise -r)`]; delete par[name]; return []; }
    case 'cp': case 'mv': { const [x, y] = a; const n = get(fsn, abs(x)); if (!x || !y || n === undefined) return [`${cmdName}: fichier introuvable`]; const [par, name] = parent(fsn, abs(y)); if (!isDir(par)) return [`${cmdName}: destination invalide`]; par[name] = JSON.parse(JSON.stringify(n)); if (cmdName === 'mv') { const [p0, n0] = parent(fsn, abs(x)); delete p0[n0]; } return []; }
    default: return [`bash: ${cmdName} : commande introuvable (PC virtuel — tape "help")`];
  }
}
const wrap = l => { const o = []; for (const part of String(l).split('\n')) { let p = part; while (p.length > COLS) { o.push(p.slice(0, COLS)); p = p.slice(COLS); } o.push(p); } return o; };

async function screen(s) {
  const t = s.theme, view = s.lines.slice(-ROWS), H = 44 + ROWS * 24 + 16, W = 900;
  const text = view.map((l, i) => `<text x="22" y="${70 + i * 24}" fill="${t.fg}" xml:space="preserve">${esc(l)}</text>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="${W}" height="${H}" rx="14" fill="${t.bg}"/><rect width="${W}" height="38" rx="14" fill="${t.bar}"/><rect y="20" width="${W}" height="18" fill="${t.bar}"/><circle cx="24" cy="19" r="7" fill="#ff5f56"/><circle cx="48" cy="19" r="7" fill="#ffbd2e"/><circle cx="72" cy="19" r="7" fill="#27c93f"/><text x="${W / 2}" y="25" fill="#bbbbbb" font-size="15" text-anchor="middle" font-family="DejaVu Sans, sans-serif">${esc(t.user)}@${esc(t.host)} — ${esc(t.name)}</text><g font-family="DejaVu Sans Mono, Liberation Mono, monospace" font-size="18">${text}</g></svg>`;
  return require('sharp')(Buffer.from(svg)).png().toBuffer();
}
const promptLines = s => wrap(s.theme.prompt(s.theme, s.cwd));

cmd({ cat: 'tools', wa: true, name: 'pc', alias: ['terminal', 'computer'], desc: 'PC virtuel avec écran (Linux, Kali, Termux)' }, async m => {
  const c = await ask(m, '🖥️ Choisis ton PC virtuel :\n1️⃣ Linux (Ubuntu)\n2️⃣ Kali (thème)\n3️⃣ Termux\n\nRéponds 1, 2 ou 3.');
  const theme = THEMES[parseInt(c)];
  if (!theme) return c != null && m.reply('❌ Réponse invalide.');
  const s = { theme, fs: newFs(theme), cwd: theme.home, lines: [`${theme.name} — PC virtuel SHADOW PRIME MD`, 'Tape "help" pour la liste des commandes, "exit" pour quitter.', ''], hist: [] };
  for (let turn = 0; turn < 80; turn++) {
    s.lines.push(...promptLines(s));
    const next = listen(m, 300000); // on écoute AVANT d'envoyer l'écran : une réponse rapide n'est jamais perdue
    let png = null; try { png = await screen(s); } catch {}
    const cap = '⌨️ Écris ta commande (sans point). "exit" pour quitter.';
    if (png) await m.image(png, cap); else await m.reply('```\n' + s.lines.slice(-ROWS).join('\n') + '\n```\n' + cap);
    const line = await next;
    if (line == null) return m.reply('⌛ Session du PC terminée (inactivité).');
    s.hist.push(line);
    const last = s.lines.pop(); s.lines.push(last + line); // la commande apparaît à côté du prompt
    const res = run(s, line);
    if (res === null) return m.reply('👋 PC éteint.');
    s.lines.push(...res.flatMap(wrap));
  }
  m.reply('⌛ Session du PC terminée (trop de commandes).');
});

// Terminal RÉEL du serveur : désactivé par défaut, réservé au numéro propriétaire, en message privé
cmd({ cat: 'owner', owner: true, wa: true, name: 'sh', alias: ['shell', 'exec'], desc: 'Terminal réel du serveur (opt-in ENABLE_SHELL)' }, async m => {
  if (process.env.ENABLE_SHELL !== 'true') return m.reply('🔒 Terminal réel désactivé. Mets ENABLE_SHELL=true dans .env pour l\'activer (propriétaire uniquement).');
  if (!config.owners.includes(m.uid) || m.isGroup) return m.reply('⛔ Réservé au propriétaire du bot, en message privé.');
  if (!m.q) return m.reply(`Usage : ${m.prefix}sh <commande>`);
  exec(m.q, { timeout: 20000, maxBuffer: 1024 * 1024, cwd: process.cwd() }, (err, so, se) => {
    const out = ((so || '') + (se || '') + (err && !so && !se ? err.message : '')).trim().slice(0, 3500) || '(aucune sortie)';
    m.reply('```\n' + out + '\n```');
  });
});
module.exports = { run, newFs, THEMES };
