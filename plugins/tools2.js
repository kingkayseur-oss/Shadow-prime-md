const crypto = require('crypto');
const { cmd } = require('../system/commands');
const { getJson, rand, pick } = require('../lib/functions');
const T = { cat: 'tools' };
const need = (m, u) => !m.q && (m.reply(`Usage : ${m.prefix}${u}`), true);
const enc = encodeURIComponent, dec = decodeURIComponent;

cmd({ ...T, name: 'uuid', desc: 'Générer un identifiant UUID' }, m => m.reply(crypto.randomUUID()));
cmd({ ...T, name: 'hash', desc: 'Empreinte (hash md5|sha1|sha256 texte)' }, m => {
  const [algo, ...t] = m.args;
  if (!['md5', 'sha1', 'sha256', 'sha512'].includes((algo || '').toLowerCase()) || !t.length) return m.reply(`Usage : ${m.prefix}hash sha256 texte`);
  m.reply(crypto.createHash(algo.toLowerCase()).update(t.join(' ')).digest('hex'));
});
cmd({ ...T, name: 'urlencode', desc: 'Encoder pour une URL' }, m => need(m, 'urlencode <texte>') || m.reply(enc(m.q)));
cmd({ ...T, name: 'urldecode', desc: 'Décoder une URL' }, m => { if (need(m, 'urldecode <texte>')) return; try { m.reply(dec(m.q)); } catch { m.reply('Texte invalide.'); } });
cmd({ ...T, name: 'rot13', desc: 'Chiffrement ROT13' }, m => need(m, 'rot13 <texte>') || m.reply(m.q.replace(/[a-z]/gi, c => String.fromCharCode((c <= 'Z' ? 90 : 122) >= (c = c.charCodeAt(0) + 13) ? c : c - 26))));
cmd({ ...T, name: 'upper', desc: 'Tout en MAJUSCULES' }, m => need(m, 'upper <texte>') || m.reply(m.q.toUpperCase()));
cmd({ ...T, name: 'lower', desc: 'Tout en minuscules' }, m => need(m, 'lower <texte>') || m.reply(m.q.toLowerCase()));
cmd({ ...T, name: 'wordcount', alias: ['wc'], desc: 'Compter les mots et caractères' }, m => { const t = m.q || m.quoted?.text; if (!t) return m.reply(`Usage : ${m.prefix}wordcount <texte>`); m.reply(`📝 Mots : ${t.trim().split(/\s+/).length}\n🔤 Caractères : ${t.length}`); });
cmd({ ...T, name: 'random', alias: ['rnd'], desc: 'Nombre au hasard (random 1 100)' }, m => { const a = parseInt(m.args[0]) || 1, b = parseInt(m.args[1]) || 100; m.reply(`🎲 ${rand(Math.min(a, b), Math.max(a, b))}`); });
cmd({ ...T, name: 'choose', alias: ['pick'], desc: 'Choisir au hasard (choose a | b | c)' }, m => {
  const o = m.q.split(/[|,]/).map(s => s.trim()).filter(Boolean);
  m.reply(o.length < 2 ? `Usage : ${m.prefix}choose pizza | burger | tacos` : `🎯 ${pick(o)}`);
});
cmd({ ...T, name: 'age', desc: 'Calculer un âge (age 2000-05-14)' }, m => {
  const d = new Date(m.args[0]);
  if (isNaN(d)) return m.reply(`Usage : ${m.prefix}age AAAA-MM-JJ`);
  const n = new Date(); let y = n.getFullYear() - d.getFullYear(), mo = n.getMonth() - d.getMonth();
  if (mo < 0 || (mo === 0 && n.getDate() < d.getDate())) y--;
  m.reply(`🎂 ${y} ans (${Math.floor((n - d) / 86400000)} jours)`);
});
cmd({ ...T, name: 'bmi', alias: ['imc'], desc: 'Indice de masse corporelle (bmi kg cm)' }, m => {
  const kg = parseFloat(m.args[0]), cm = parseFloat(m.args[1]);
  if (!kg || !cm) return m.reply(`Usage : ${m.prefix}bmi 70 175`);
  const v = kg / ((cm / 100) ** 2);
  m.reply(`⚖️ IMC : ${v.toFixed(1)}\n${v < 18.5 ? 'Insuffisance pondérale' : v < 25 ? 'Corpulence normale' : v < 30 ? 'Surpoids' : 'Obésité'}`);
});
const LEN = { km: 1000, m: 1, cm: 0.01, mi: 1609.344, ft: 0.3048, in: 0.0254 }, MASS = { kg: 1, g: 0.001, lb: 0.45359237, oz: 0.0283495 };
cmd({ ...T, name: 'convert', desc: 'Convertir (convert 10 km mi | 20 c f)' }, m => {
  const v = parseFloat(m.args[0]), f = (m.args[1] || '').toLowerCase(), t = (m.args[2] || '').toLowerCase();
  if (isNaN(v) || !f || !t) return m.reply(`Usage : ${m.prefix}convert 10 km mi\nUnités : km m cm mi ft in kg g lb oz c f k`);
  let r;
  if ('cfk'.includes(f) && 'cfk'.includes(t) && f.length === 1 && t.length === 1) { const c = f === 'c' ? v : f === 'f' ? (v - 32) * 5 / 9 : v - 273.15; r = t === 'c' ? c : t === 'f' ? c * 9 / 5 + 32 : c + 273.15; }
  else if (LEN[f] && LEN[t]) r = v * LEN[f] / LEN[t];
  else if (MASS[f] && MASS[t]) r = v * MASS[f] / MASS[t];
  else return m.reply('Conversion impossible entre ces unités.');
  m.reply(`🔁 ${v} ${f} = ${+r.toFixed(4)} ${t}`);
});
cmd({ ...T, name: 'currency', alias: ['devise'], desc: 'Convertir une devise (currency 100 USD EUR)' }, async m => {
  const v = parseFloat(m.args[0]), f = (m.args[1] || '').toUpperCase(), t = (m.args[2] || '').toUpperCase();
  if (isNaN(v) || !f || !t) return m.reply(`Usage : ${m.prefix}currency 100 USD EUR`);
  const r = (await getJson(`https://open.er-api.com/v6/latest/${f}`)).rates?.[t];
  m.reply(r ? `💱 ${v} ${f} = ${(v * r).toFixed(2)} ${t}` : 'Devise inconnue.');
});
cmd({ ...T, name: 'crypto', desc: 'Prix d\'une crypto (crypto bitcoin)' }, async m => {
  if (need(m, 'crypto bitcoin')) return;
  const id = m.args[0].toLowerCase(), r = (await getJson(`https://api.coingecko.com/api/v3/simple/price?ids=${enc(id)}&vs_currencies=usd,eur&include_24hr_change=true`))[id];
  m.reply(r ? `🪙 ${id}\n💵 ${r.usd} USD\n💶 ${r.eur} EUR\n📈 24h : ${r.usd_24h_change?.toFixed(2)}%` : 'Crypto introuvable (utilise le nom complet : bitcoin, ethereum…).');
});
cmd({ ...T, name: 'country', alias: ['pays'], desc: 'Infos sur un pays' }, async m => {
  if (need(m, 'country france')) return;
  const c = (await getJson(`https://restcountries.com/v3.1/name/${enc(m.q)}?fields=name,capital,population,region,flags,currencies,languages`))[0];
  m.image(c.flags.png, `🌍 ${c.name.common}\n🏛️ Capitale : ${(c.capital || ['?'])[0]}\n🗺️ Région : ${c.region}\n👥 Population : ${c.population.toLocaleString('fr-FR')}\n💰 Monnaie : ${Object.values(c.currencies || {}).map(x => x.name).join(', ')}\n🗣️ Langues : ${Object.values(c.languages || {}).join(', ')}`);
});
cmd({ ...T, name: 'github', desc: 'Profil GitHub' }, async m => {
  if (need(m, 'github <utilisateur>')) return;
  const u = await getJson(`https://api.github.com/users/${enc(m.args[0])}`);
  m.image(u.avatar_url, `🐙 ${u.name || u.login}\n📦 Dépôts : ${u.public_repos}\n👥 Abonnés : ${u.followers}\n📝 ${u.bio || ''}\n\n🔗 ${u.html_url}`);
});
cmd({ ...T, name: 'isprime', desc: 'Nombre premier ?' }, m => {
  const n = parseInt(m.args[0]);
  if (!n || n < 1 || n > 1e12) return m.reply(`Usage : ${m.prefix}isprime 97`);
  let p = n > 1; for (let i = 2; i * i <= n && p; i++) if (n % i === 0) p = false;
  m.reply(`${n} ${p ? 'est' : 'n\'est pas'} un nombre premier.`);
});
cmd({ ...T, name: 'factorial', desc: 'Factorielle (jusqu\'à 100)' }, m => {
  const n = parseInt(m.args[0]);
  if (isNaN(n) || n < 0 || n > 100) return m.reply(`Usage : ${m.prefix}factorial 10 (0 à 100)`);
  let r = 1n; for (let i = 2n; i <= BigInt(n); i++) r *= i; m.reply(`${n}! = ${r}`);
});
cmd({ ...T, name: 'fibonacci', alias: ['fib'], desc: 'Suite de Fibonacci (fibonacci 10)' }, m => {
  const n = Math.min(parseInt(m.args[0]) || 10, 90); const a = [0n, 1n];
  for (let i = 2; i < n; i++) a.push(a[i - 1] + a[i - 2]);
  m.reply(a.slice(0, n).join(', '));
});
