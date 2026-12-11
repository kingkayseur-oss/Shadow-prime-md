const list = new Map();
const cmd = (o, fn) => {
  const c = { cat: 'misc', alias: [], desc: '', ...o, fn };
  [c.name, ...c.alias].forEach(n => list.set(n, c));
};
const all = () => [...new Set(list.values())];
module.exports = { cmd, list, all, get: n => list.get(n) };
