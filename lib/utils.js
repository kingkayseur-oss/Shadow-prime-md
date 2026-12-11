const num = j => String(j || '').split('@')[0].split(':')[0];
const isUrl = s => /^https?:\/\/\S+$/i.test(s || '');
const isAdminIn = (meta, jid) => meta.participants.some(p => p.admin && [p.id, p.phoneNumber, p.jid].some(x => x && num(x) === num(jid)));
const target = m => m.mentions[0] || m.quoted?.sender || ((m.q || '').replace(/\D/g, '').length > 6 ? m.q.replace(/\D/g, '') + '@s.whatsapp.net' : null);
const metaCache = new Map();
const groupMeta = async (sock, chat) => {
  const c = metaCache.get(chat);
  if (c && Date.now() - c.t < 45000) return c.v;
  const v = await sock.groupMetadata(chat);
  metaCache.set(chat, { v, t: Date.now() });
  if (metaCache.size > 400) metaCache.delete(metaCache.keys().next().value);
  return v;
};
const peekMeta = chat => metaCache.get(chat)?.v;
const dropMeta = chat => metaCache.delete(chat);
module.exports = { groupMeta, peekMeta, dropMeta, num, isUrl, isAdminIn, target };
