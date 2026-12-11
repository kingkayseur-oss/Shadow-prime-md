const sleep = ms => new Promise(r => setTimeout(r, ms));
const pick = a => a[Math.floor(Math.random() * a.length)];
const rand = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const UA = { 'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124 Safari/537.36' };
const req = async (u, o = {}) => {
  let r;
  try { r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(20000), ...o }); }
  catch (e) { throw new Error(`Connexion impossible à ${new URL(u).host} (${e.cause?.code || e.cause?.message || e.name})`); }
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r;
};
const getJson = async (u, o) => (await req(u, o)).json();
const getText = async (u, o) => (await req(u, o)).text();
const getBuf = async (u, o) => Buffer.from(await (await req(u, o)).arrayBuffer());
const runtime = s => { s = Math.floor(s); const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60); return `${d ? d + 'j ' : ''}${h}h ${m}m ${s % 60}s`; };
module.exports = { sleep, pick, rand, getJson, getText, getBuf, runtime };
