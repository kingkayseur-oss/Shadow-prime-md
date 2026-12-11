const pino = require('pino');
const baileys = pino({ level: 'silent' });
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
module.exports = { baileys, log };
