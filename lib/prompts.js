// Questions/réponses : le bot pose une question, puis attend la réponse de la même personne dans le même chat
const waiting = new Map();
const key = m => `${m.acc}:${m.chat}:${m.sender}`;
exports.ask = (m, question, ms = 120000) => new Promise(async resolve => {
  const k = key(m);
  waiting.get(k)?.(null);
  const timer = setTimeout(() => { waiting.delete(k); resolve(null); }, ms);
  waiting.set(k, text => { clearTimeout(timer); waiting.delete(k); resolve(text); });
  await m.reply(question).catch(() => {});
});
exports.feed = m => {
  const f = waiting.get(key(m));
  if (!f || !m.text) return false;
  f(m.text.trim());
  return true;
};

// Attend la prochaine réponse de la même personne, sans poser de question (le message précédent fait office de question)
exports.listen = (m, ms = 300000) => new Promise(resolve => {
  const k = key(m);
  waiting.get(k)?.(null);
  const timer = setTimeout(() => { waiting.delete(k); resolve(null); }, ms);
  waiting.set(k, text => { clearTimeout(timer); waiting.delete(k); resolve(text); });
});
