// Téléchargements SANS clé API : services publics gratuits (YouTube, TikTok, Instagram).
// Chaîne de services : si l'un échoue ou est bloqué par l'hébergeur, le suivant est essayé.
const { getJson } = require('./functions');
const ytId = u => (u.match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([\w-]{11})/) || [])[1];

async function chain(steps) {
  const err = [];
  for (const [name, fn] of steps) {
    try { const r = await fn(); if (r?.url) return { ...r, source: name }; }
    catch (e) { err.push(`${name}: ${e.message}`); }
  }
  throw new Error(err.join(' | '));
}

const ytAudioSteps = url => [
  ['EliteProTech', async () => { const r = await getJson(`https://eliteprotech-apis.zone.id/ytdown?url=${encodeURIComponent(url)}&format=mp3`); if (!r.success || !r.downloadURL) throw new Error('vide'); return { url: r.downloadURL, title: r.title }; }],
  ['Yupra', async () => { const r = await getJson(`https://api.yupra.my.id/api/downloader/ytmp3?url=${encodeURIComponent(url)}`); if (!r.success || !r.data?.download_url) throw new Error('vide'); return { url: r.data.download_url, title: r.data.title }; }],
  ['Okatsu', async () => { const r = await getJson(`https://okatsu-rolezapiiz.vercel.app/downloader/ytmp3?url=${encodeURIComponent(url)}`); if (!r.dl) throw new Error('vide'); return { url: r.dl, title: r.title }; }],
  ['Siputzx', async () => { const r = await getJson(`https://api.siputzx.my.id/api/d/ytmp3?url=${encodeURIComponent(url)}`); const u = r.data?.dl || r.data?.url || r.url; if (!u) throw new Error('vide'); return { url: u, title: r.data?.title || r.metadata?.title }; }],
  ['Izumi', async () => { const r = await getJson(`https://izumiiiiiiii.dpdns.org/downloader/youtube?url=${encodeURIComponent(url)}&format=mp3`); if (!r.result?.download) throw new Error('vide'); return { url: r.result.download, title: r.result.title }; }],
  ['Dreaded', async () => { const r = await getJson(`https://api.dreaded.site/api/ytdl/audio?url=${encodeURIComponent(url)}`); const u = r.result?.download || r.download || r.url; if (!u) throw new Error('vide'); return { url: u, title: r.result?.title }; }],
  ['Ryzendesu', async () => { const r = await getJson(`https://api.ryzendesu.vip/api/downloader/ytmp3?url=${encodeURIComponent(url)}`); const u = r.url || r.downloadUrl || r.result?.downloadUrl || r.result?.url; if (!u) throw new Error('vide'); return { url: u, title: r.title }; }],
];
const ytVideoSteps = url => [
  ['EliteProTech', async () => { const r = await getJson(`https://eliteprotech-apis.zone.id/ytdown?url=${encodeURIComponent(url)}&format=mp4`); if (!r.success || !r.downloadURL) throw new Error('vide'); return { url: r.downloadURL, title: r.title }; }],
  ['Yupra', async () => { const r = await getJson(`https://api.yupra.my.id/api/downloader/ytmp4?url=${encodeURIComponent(url)}`); if (!r.success || !r.data?.download_url) throw new Error('vide'); return { url: r.data.download_url, title: r.data.title }; }],
  ['Okatsu', async () => { const r = await getJson(`https://okatsu-rolezapiiz.vercel.app/downloader/ytmp4?url=${encodeURIComponent(url)}`); const u = r.dl || r.url; if (!u) throw new Error('vide'); return { url: u, title: r.title }; }],
];
// On cherche aussi le titre sur YouTube (yt-search), pour donner un nom même si l'API ne le renvoie pas.
exports.ytAudio = async urlOrId => { const url = /^https?:\/\//.test(urlOrId) ? urlOrId : `https://youtu.be/${urlOrId}`; return chain(ytAudioSteps(url)); };
exports.ytVideo = async urlOrId => { const url = /^https?:\/\//.test(urlOrId) ? urlOrId : `https://youtu.be/${urlOrId}`; return chain(ytVideoSteps(url)); };
exports.ytId = ytId;

exports.tiktok = url => chain([
  ['tikwm', async () => { const r = await getJson(`https://www.tikwm.com/api/?url=${encodeURIComponent(url)}`); if (!r.data?.play) throw new Error('vide'); return { url: r.data.play, title: r.data.title }; }],
  ['Siputzx', async () => { const r = await getJson(`https://api.siputzx.my.id/api/d/tiktok?url=${encodeURIComponent(url)}`); const d = r.data; const u = d?.urls?.[0] || d?.video_url || d?.url || d?.download_url; if (!u) throw new Error('vide'); return { url: u, title: d?.metadata?.title }; }],
]);
exports.instagram = url => chain([
  ['Siputzx', async () => { const r = await getJson(`https://api.siputzx.my.id/api/d/igdl?url=${encodeURIComponent(url)}`); const d = r.data?.[0] || r.data; const u = d?.url || d?.download_url || (Array.isArray(r.data) && r.data[0]?.url); if (!u) throw new Error('vide'); return { url: u }; }],
]);
// Facebook, Twitter/X : service universel (gratuit, sans clé)
exports.cobalt = async url => {
  const r = await getJson('https://api.cobalt.tools/api/json', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ url, vQuality: '720', isAudioOnly: false }) });
  if (!r.url) throw new Error('Cobalt : vide');
  return { url: r.url, source: 'Cobalt' };
};
