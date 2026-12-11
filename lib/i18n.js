// Langue du bot : choix par compte + traduction automatique des messages (français -> langue choisie)
const db = require('./database');
const { getJson } = require('./functions');
const { ask } = require('./prompts');
const MARK = '\u2063'; // une ligne qui contient ce caractère invisible n'est jamais traduite (titres, noms…)
const LANGS = [
  ['fr', '🇫🇷 Français'], ['en', '🇬🇧 English'], ['es', '🇪🇸 Español'], ['pt', '🇧🇷 Português'], ['ar', '🇸🇦 العربية'], ['de', '🇩🇪 Deutsch'],
  ['it', '🇮🇹 Italiano'], ['nl', '🇳🇱 Nederlands'], ['ru', '🇷🇺 Русский'], ['tr', '🇹🇷 Türkçe'], ['hi', '🇮🇳 हिन्दी'], ['id', '🇮🇩 Indonesia'],
  ['ms', '🇲🇾 Melayu'], ['tl', '🇵🇭 Filipino'], ['vi', '🇻🇳 Tiếng Việt'], ['th', '🇹🇭 ไทย'], ['zh-CN', '🇨🇳 中文'], ['ja', '🇯🇵 日本語'],
  ['ko', '🇰🇷 한국어'], ['bn', '🇧🇩 বাংলা'], ['ur', '🇵🇰 اردو'], ['fa', '🇮🇷 فارسی'], ['he', '🇮🇱 עברית'], ['el', '🇬🇷 Ελληνικά'],
  ['pl', '🇵🇱 Polski'], ['uk', '🇺🇦 Українська'], ['ro', '🇷🇴 Română'], ['cs', '🇨🇿 Čeština'], ['sk', '🇸🇰 Slovenčina'], ['hu', '🇭🇺 Magyar'],
  ['sv', '🇸🇪 Svenska'], ['no', '🇳🇴 Norsk'], ['da', '🇩🇰 Dansk'], ['fi', '🇫🇮 Suomi'], ['is', '🇮🇸 Íslenska'], ['bg', '🇧🇬 Български'],
  ['sr', '🇷🇸 Српски'], ['hr', '🇭🇷 Hrvatski'], ['sl', '🇸🇮 Slovenščina'], ['lt', '🇱🇹 Lietuvių'], ['lv', '🇱🇻 Latviešu'], ['et', '🇪🇪 Eesti'],
  ['ca', '🇪🇸 Català'], ['eu', '🇪🇸 Euskara'], ['gl', '🇪🇸 Galego'], ['sq', '🇦🇱 Shqip'], ['mk', '🇲🇰 Македонски'], ['hy', '🇦🇲 Հայերեն'],
  ['ka', '🇬🇪 ქართული'], ['az', '🇦🇿 Azərbaycan'], ['kk', '🇰🇿 Қазақша'], ['uz', '🇺🇿 Oʻzbek'], ['mn', '🇲🇳 Монгол'], ['ne', '🇳🇵 नेपाली'],
  ['si', '🇱🇰 සිංහල'], ['ta', '🇮🇳 தமிழ்'], ['te', '🇮🇳 తెలుగు'], ['kn', '🇮🇳 ಕನ್ನಡ'], ['ml', '🇮🇳 മലയാളം'], ['mr', '🇮🇳 मराठी'],
  ['gu', '🇮🇳 ગુજરાતી'], ['pa', '🇮🇳 ਪੰਜਾਬੀ'], ['km', '🇰🇭 ខ្មែរ'], ['lo', '🇱🇦 ລາວ'], ['my', '🇲🇲 မြန်မာ'], ['ku', '🇮🇶 Kurdî'],
  ['ps', '🇦🇫 پښتو'], ['sw', '🇰🇪 Kiswahili'], ['ha', '🇳🇬 Hausa'], ['yo', '🇳🇬 Yorùbá'], ['ig', '🇳🇬 Igbo'], ['zu', '🇿🇦 isiZulu'],
  ['xh', '🇿🇦 isiXhosa'], ['af', '🇿🇦 Afrikaans'], ['st', '🇱🇸 Sesotho'], ['sn', '🇿🇼 chiShona'], ['ny', '🇲🇼 Chichewa'], ['rw', '🇷🇼 Kinyarwanda'],
  ['ln', '🇨🇩 Lingála'], ['lg', '🇺🇬 Luganda'], ['mg', '🇲🇬 Malagasy'], ['am', '🇪🇹 አማርኛ'], ['so', '🇸🇴 Soomaali'], ['ti', '🇪🇷 ትግርኛ'],
  ['bm', '🇲🇱 Bambara'], ['ee', '🇬🇭 Eʋegbe'], ['ak', '🇬🇭 Twi'], ['ht', '🇭🇹 Kreyòl ayisyen'],
];
const raw = t => t.split('\n').map(l => (l ? MARK + l : l)).join('\n');
const getLang = acc => db.get('settings').langs?.[acc] || 'fr';
const setLang = (acc, code) => { const s = db.get('settings'); (s.langs ||= {})[acc] = code; db.save('settings'); };

const cache = new Map();
const CMD_ONLY = /^[^\p{L}\p{N}]*\.[\p{L}\p{N}_-]+\s*$/u; // ligne "┃ .ping" : jamais traduite
const protect = s => {
  const toks = [];
  const out = s.replace(/(^|[\s(])([.!\/#][A-Za-z][\w-]*)/g, (_, a, t) => { toks.push(t); return `${a}⟦${toks.length - 1}⟧`; })
    .replace(/@\d{6,}/g, t => { toks.push(t); return `⟦${toks.length - 1}⟧`; });
  return { out, toks };
};
const restore = (s, toks) => {
  for (let i = 0; i < toks.length; i++) if (!new RegExp(`⟦\\s*${i}\\s*⟧`).test(s)) return null;
  return s.replace(/⟦\s*(\d+)\s*⟧/g, (_, i) => toks[i]);
};
const google = async (q, lang) => (await getJson(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=fr&tl=${encodeURIComponent(lang)}&dt=t&q=${encodeURIComponent(q)}`))[0].map(x => x[0]).join('');

// Traduit un texte (décors, commandes, liens et lignes marquées restent intacts). En cas d'échec : texte d'origine.
async function translate(text, lang) {
  if (!text || !lang || lang === 'fr') return text;
  try {
    const lines = String(text).split('\n'), items = [];
    lines.forEach((l, i) => {
      if (l.includes(MARK) || /^\s*>/.test(l) || /https?:\/\//i.test(l) || CMD_ONLY.test(l)) return;
      const k = l.search(/\p{L}/u);
      if (k < 0) return;
      const prefix = l.slice(0, k), body = l.slice(k), hit = cache.get(`${lang}|${body}`);
      if (hit) { lines[i] = prefix + hit; return; }
      const { out, toks } = protect(body);
      items.push({ i, prefix, body, out, toks });
    });
    let single = 0;
    for (let s = 0; s < items.length;) {
      let e = s, len = 0;
      while (e < items.length && len + items[e].out.length < 1200) len += items[e++].out.length + 1;
      if (e === s) e++;
      const batch = items.slice(s, e); s = e;
      let parts = null;
      try { parts = (await google(batch.map(b => b.out).join('\n'), lang)).split('\n'); } catch {}
      if (!parts || parts.length !== batch.length) { // lignes mélangées : on essaie une par une (limité)
        parts = [];
        for (const b of batch) { try { parts.push(single++ < 15 ? await google(b.out, lang) : null); } catch { parts.push(null); } }
      }
      batch.forEach((b, j) => {
        const r = parts[j] != null ? restore(String(parts[j]).trim(), b.toks) : null;
        if (!r) return;
        lines[b.i] = b.prefix + r;
        if (cache.size > 5000) cache.clear();
        cache.set(`${lang}|${b.body}`, r);
      });
    }
    return lines.join('\n');
  } catch { return text; }
}

// Question : français / English / plus de langues (liste numérotée)
async function chooseLanguage(m) {
  const a = await ask(m, raw(`🌍 Choisis la langue du bot / Choose the bot language\n\n1️⃣ 🇫🇷 Français\n2️⃣ 🇬🇧 English\n3️⃣ 🌍 Plus de langues / More languages (${LANGS.length})\n\nRéponds 1, 2 ou 3 / Reply 1, 2 or 3`), 600000);
  if (a == null) return null;
  const t = a.trim().toLowerCase();
  if (t === '1') return 'fr';
  if (t === '2') return 'en';
  if (t !== '3') return LANGS.find(([c]) => c.toLowerCase() === t)?.[0] || null; // on accepte aussi un code : es, pt, ar…
  const b = await ask(m, raw(`🌍 Langues / Languages\n\n${LANGS.map(([, n], i) => `${i + 1}. ${n}`).join('\n')}\n\nRéponds avec le numéro / Reply with the number`), 600000);
  return b == null ? null : LANGS[parseInt(b) - 1]?.[0] || null;
}
async function apply(m, code) {
  setLang(m.acc, code);
  const name = LANGS.find(([c]) => c === code)?.[1] || code;
  await m.reply(raw(await translate(`✅ Langue du bot : ${name}. Je répondrai désormais dans cette langue.`, code)));
}
module.exports = { LANGS, MARK, raw, getLang, setLang, translate, chooseLanguage, apply };
