const { cmd } = require('../system/commands');
const db = require('../lib/database');
const config = require('../config');
const { getJson, getText, pick } = require('../lib/functions');
const T = { cat: 'tools' }, F = { cat: 'fun' };
const need = (m, u) => !m.q && (m.reply(`Usage : ${m.prefix}${u}`), true);
const enc = encodeURIComponent;

// ---- Paroles, blagues, jeux de texte
cmd({ ...F, name: 'lyrics', alias: ['paroles'], desc: 'Paroles d\'une chanson (lyrics artiste - titre)' }, async m => {
  const [artist, ...t] = (m.q || '').split('-').map(s => s.trim());
  if (!artist || !t.length) return m.reply(`Usage : ${m.prefix}lyrics artiste - titre`);
  const r = await getJson(`https://api.lyrics.ovh/v1/${enc(artist)}/${enc(t.join('-'))}`).catch(() => null);
  if (!r?.lyrics) return m.reply('Paroles introuvables.');
  m.reply(`🎤 ${artist} - ${t.join('-')}\n\n${r.lyrics.slice(0, 3500)}`);
});
const roasts = ['T\'as un visage qui ferait fuir un miroir.', 'T\'es la preuve que l\'évolution peut reculer.', 'Si la bêtise se vendait, t\'aurais un empire.', 'T\'as l\'air sympa… a dit personne jamais.', 'Même ton reflet évite de te regarder.'];
cmd({ ...F, name: 'roast', desc: 'Petite pique sans méchanceté' }, m => m.reply('🔥 ' + pick(roasts)));
const wyrs = ['Être invisible ou lire les pensées ?', 'Vivre sans musique ou sans films ?', 'Toujours dire la vérité ou toujours mentir sans te faire prendre ?', 'Être riche et seul ou pauvre et entouré ?', 'Voyager dans le futur ou dans le passé ?'];
cmd({ ...F, name: 'wyr', desc: 'Tu préfères... ?' }, m => m.reply('🤔 Tu préfères : ' + pick(wyrs)));

// ---- Outils réseau / web (sans clé)
cmd({ ...T, name: 'whois', desc: 'Infos sur un nom de domaine' }, async m => {
  if (need(m, 'whois exemple.com')) return;
  const r = await getJson(`https://rdap.org/domain/${enc(m.q.replace(/^https?:\/\//, '').split('/')[0])}`).catch(() => null);
  if (!r) return m.reply('Domaine introuvable.');
  m.reply(`🌐 ${r.ldhName || m.q}\n📅 Statut : ${(r.status || []).join(', ') || '?'}\n🏢 Registraire : ${r.entities?.find(e => e.roles?.includes('registrar'))?.vcardArray?.[1]?.find(v => v[0] === 'fn')?.[3] || '?'}`);
});
cmd({ ...T, name: 'urlexpand', desc: 'Voir où mène un lien raccourci' }, async m => {
  if (need(m, 'urlexpand <lien>')) return;
  try { const r = await fetch(m.q, { redirect: 'follow' }); m.reply(`🔗 ${r.url}`); } catch (e) { m.reply('Lien invalide ou injoignable.'); }
});
cmd({ ...T, name: 'headers', desc: 'En-têtes HTTP d\'un site' }, async m => {
  if (need(m, 'headers <lien>')) return;
  const r = await fetch(m.q);
  m.reply('📋 ' + [...r.headers.entries()].map(([k, v]) => `${k}: ${v}`).join('\n').slice(0, 1500));
});
cmd({ ...T, name: 'paste', desc: 'Publier un texte (lien en retour)' }, async m => {
  if (need(m, 'paste <texte>')) return;
  const r = await fetch('https://dpaste.org/api/', { method: 'POST', body: new URLSearchParams({ content: m.q, format: 'text', expiry_days: '7' }) });
  const url = (await r.text()).trim();
  m.reply(/^https?:\/\//.test(url) ? `📋 ${url}` : 'Service de paste indisponible.');
});
cmd({ ...T, name: 'idgen', desc: 'Générer un identifiant lisible' }, m => {
  const parts = ['nova', 'zeta', 'onyx', 'echo', 'luna', 'apex', 'void', 'mika'];
  m.reply('🆔 ' + pick(parts) + pick(parts) + Math.floor(Math.random() * 9000 + 1000));
});

// ---- Actualités / faits (sans clé)
cmd({ ...T, name: 'iss', desc: 'Position actuelle de la Station spatiale' }, async m => {
  const r = await getJson('http://api.open-notify.org/iss-now.json');
  m.reply(`🛰️ ISS\n🌍 Latitude : ${r.iss_position.latitude}\n🌍 Longitude : ${r.iss_position.longitude}`);
});
cmd({ ...T, name: 'earthquake', alias: ['seisme'], desc: 'Derniers séismes (24h, magnitude 4.5+)' }, async m => {
  const r = await getJson('https://earthquake.usgs.gov/earthquakefeed/v1.0/summary/4.5_day.geojson');
  const l = (r.features || []).slice(0, 6);
  m.reply(l.length ? '🌍 Séismes récents\n\n' + l.map(f => `• M${f.properties.mag} — ${f.properties.place}`).join('\n') : 'Aucun séisme majeur ces dernières 24h.');
});
cmd({ ...T, name: 'npm', desc: 'Infos sur un paquet npm' }, async m => {
  if (need(m, 'npm express')) return;
  const r = await getJson(`https://registry.npmjs.org/${enc(m.q)}/latest`).catch(() => null);
  if (!r) return m.reply('Paquet introuvable.');
  m.reply(`📦 ${r.name} v${r.version}\n📝 ${r.description || '-'}\n🔗 https://www.npmjs.com/package/${r.name}`);
});
// Film/série : nécessite une clé OMDB gratuite (laisse OMDB_KEY vide si tu n'en as pas)
cmd({ ...T, name: 'movie', alias: ['imdb'], desc: 'Infos sur un film ou une série' }, async m => {
  if (need(m, 'movie <titre>')) return;
  if (!process.env.OMDB_KEY) return m.reply('⚠️ Mets une clé gratuite dans OMDB_KEY (.env) : https://www.omdbapi.com/apikey.aspx');
  const r = await getJson(`https://www.omdbapi.com/?apikey=${enc(process.env.OMDB_KEY)}&t=${enc(m.q)}`);
  if (r.Response === 'False') return m.reply(r.Error || 'Introuvable.');
  const img = /^https?:\/\//.test(r.Poster) ? r.Poster : null;
  const text = `🎬 ${r.Title} (${r.Year})\n⭐ ${r.imdbRating}/10\n🎭 ${r.Genre}\n⏱️ ${r.Runtime}\n\n${r.Plot}`;
  img ? m.image(img, text) : m.reply(text);
});

// ---- Notes personnelles (par utilisateur)
const notes = m => (db.get('users')[m.uid] ||= db.user(m.uid)).notes ||= [];
cmd({ ...T, name: 'addnote', desc: 'Ajouter une note personnelle' }, m => { if (!m.q) return m.reply(`Usage : ${m.prefix}addnote <texte>`); notes(m).push(m.q); db.save('users'); m.reply(`✅ Note #${notes(m).length} enregistrée.`); });
cmd({ ...T, name: 'notes', desc: 'Voir tes notes' }, m => m.reply(notes(m).length ? notes(m).map((n, i) => `${i + 1}. ${n}`).join('\n') : 'Aucune note.'));
cmd({ ...T, name: 'delnote', desc: 'Supprimer une note (delnote 2)' }, m => { const i = parseInt(m.args[0]) - 1, l = notes(m); if (!(i >= 0 && i < l.length)) return m.reply(`Usage : ${m.prefix}delnote <numéro>`); l.splice(i, 1); db.save('users'); m.reply('🗑️ Note supprimée.'); });
cmd({ ...T, name: 'clearnotes', desc: 'Effacer toutes les notes' }, m => { db.user(m.uid).notes = []; db.save('users'); m.reply('🧹 Notes effacées.'); });

// ---- À faire (par utilisateur)
const todos = m => (db.get('users')[m.uid] ||= db.user(m.uid)).todos ||= [];
cmd({ ...T, name: 'addtodo', desc: 'Ajouter une tâche' }, m => { if (!m.q) return m.reply(`Usage : ${m.prefix}addtodo <tâche>`); todos(m).push({ t: m.q, done: false }); db.save('users'); m.reply(`✅ Tâche #${todos(m).length} ajoutée.`); });
cmd({ ...T, name: 'todos', alias: ['todo'], desc: 'Voir tes tâches' }, m => m.reply(todos(m).length ? todos(m).map((t, i) => `${t.done ? '✅' : '◻️'} ${i + 1}. ${t.t}`).join('\n') : 'Aucune tâche.'));
cmd({ ...T, name: 'donetodo', desc: 'Marquer une tâche comme faite' }, m => { const i = parseInt(m.args[0]) - 1, l = todos(m); if (!(i >= 0 && i < l.length)) return m.reply(`Usage : ${m.prefix}donetodo <numéro>`); l[i].done = true; db.save('users'); m.reply('✅ Fait.'); });
cmd({ ...T, name: 'deltodo', desc: 'Supprimer une tâche' }, m => { const i = parseInt(m.args[0]) - 1, l = todos(m); if (!(i >= 0 && i < l.length)) return m.reply(`Usage : ${m.prefix}deltodo <numéro>`); l.splice(i, 1); db.save('users'); m.reply('🗑️ Supprimée.'); });
cmd({ ...T, name: 'cleartodos', desc: 'Effacer toutes les tâches' }, m => { db.user(m.uid).todos = []; db.save('users'); m.reply('🧹 Tâches effacées.'); });

// ---- Listes utiles
cmd({ ...T, name: 'currencylist', desc: 'Codes de devises acceptés par .currency' }, m => m.reply('💱 EUR USD GBP JPY CNY XOF XAF NGN GHS KES ZAR CAD AUD CHF INR BRL MXN… (codes ISO à 3 lettres)'));
cmd({ ...T, name: 'cryptolist', desc: 'Exemples de cryptos pour .crypto' }, m => m.reply('🪙 bitcoin, ethereum, dogecoin, solana, cardano, ripple, litecoin, tron, polkadot, avalanche-2 (identifiants CoinGecko)'));

// ---- Protections de groupe supplémentaires (on/off, comme .antilink)
for (const [n, label] of [['antispam', 'Avertir après 6 messages en 10 s (flood)'], ['antiimage', 'Supprimer les images des non-admins']]) {
  cmd({ cat: 'group', group: true, wa: true, admin: true, name: n, desc: `${label} (on/off)` }, m => {
    const v = (m.args[0] || '').toLowerCase();
    if (!['on', 'off'].includes(v)) return m.reply(`Usage : ${m.prefix}${n} on|off\nÉtat : ${db.group(m.chat)[n] ? 'on' : 'off'}`);
    db.group(m.chat)[n] = v === 'on'; db.save('groups'); m.reply(`✅ ${n} : ${v}`);
  });
}
