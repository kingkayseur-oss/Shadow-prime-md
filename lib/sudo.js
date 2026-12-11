// Sudo : des numéros choisis par le propriétaire de CHAQUE compte peuvent utiliser les commandes "owner" sur ce compte
const db = require('./database');
const { num } = require('./utils');
const list = acc => (db.get('settings').sudo ||= {})[acc] ||= [];
exports.isSudo = m => m.platform === 'wa' && list(m.acc).includes(m.uid);
exports.add = (acc, n) => { const l = list(acc); if (!l.includes(n)) { l.push(n); db.save('settings'); return true; } return false; };
exports.remove = (acc, n) => { const l = list(acc), i = l.indexOf(n); if (i < 0) return false; l.splice(i, 1); db.save('settings'); return true; };
exports.list = list;
