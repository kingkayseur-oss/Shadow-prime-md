const http = require('http');
const config = require('./config');
const { log } = require('./lib/logger');
require('./system/plugins');
const conn = require('./system/connection');

process.on('uncaughtException', e => log('ERR', e.message));
process.on('unhandledRejection', e => log('REJ', e?.message || e));

// Petit point de contrôle pour l'hébergeur (aucune page web)
http.createServer((_, res) => res.end(config.botName + ' en ligne')).on('error', () => {}).listen(config.port, '0.0.0.0');

// La connexion des comptes WhatsApp se fait uniquement par Telegram
require('./system/telegram').start();
setInterval(() => log(`💾 mémoire ${(process.memoryUsage().rss / 1048576).toFixed(0)} Mo | ${conn.list().filter(a => a.status === 'online').length}/${conn.list().length} comptes en ligne`), 300000).unref();
conn.restoreAll().then(() => log(`🚀 ${config.botName} prêt`));
