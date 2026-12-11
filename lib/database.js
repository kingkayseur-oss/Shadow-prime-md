const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'database');
const data = {}, timers = {};
for (const n of ['users', 'groups', 'settings', 'warnings', 'reports']) {
  try { data[n] = JSON.parse(fs.readFileSync(path.join(dir, n + '.json'), 'utf8')); } catch { data[n] = {}; }
}
const save = n => {
  clearTimeout(timers[n]);
  timers[n] = setTimeout(() => fs.writeFile(path.join(dir, n + '.json'), JSON.stringify(data[n], null, 2), () => {}), 500);
};
module.exports = {
  get: n => data[n], save,
  user: id => (data.users[id] ||= { name: '', banned: false, count: 0, coins: 100, last: 0 }),
  group: id => (data.groups[id] ||= { welcome: false, antilink: false }),
  reports: () => (data.reports.list ||= []),
};
