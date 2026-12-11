const fs = require('fs'), path = require('path');
const { log } = require('../lib/logger');
const dir = path.join(__dirname, '..', 'plugins');
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js'))) {
  try { require(path.join(dir, f)); } catch (e) { log(`❌ plugin ${f}:`, e.message); }
}
log(`🔌 ${require('./commands').all().length} commandes chargées`);
