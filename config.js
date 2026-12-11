const path = require('path');
require('dotenv').config();
const list = v => (v || '').split(',').map(s => s.trim()).filter(Boolean);
module.exports = {
  botName: process.env.BOT_NAME || 'SHADOW PRIME MD',
  ownerName: process.env.OWNER_NAME || 'KAYSEUR',
  prefix: process.env.PREFIX || '.',
  owners: list(process.env.OWNER_NUMBER),
  tgOwners: list(process.env.TELEGRAM_OWNER_ID),
  tgToken: process.env.TELEGRAM_TOKEN || '',
  port: +(process.env.SERVER_PORT || process.env.PORT || 3000),
  webKey: process.env.WEB_PASSWORD || '',
  maxAccounts: Math.min(100, Math.max(1, +(process.env.MAX_ACCOUNTS || 100))), // 100 comptes maximum
  maxRamMb: +(process.env.MAX_RAM_MB || 0), // 0 = désactivé (par défaut). Mets une valeur en Mo dans .env SEULEMENT si tu as mesuré ta vraie limite avec .stats
  channelLink: process.env.CHANNEL_LINK || 'https://whatsapp.com/channel/0029Vb8cfQn8V0te5K0atc1s',
  channelName: process.env.CHANNEL_NAME || process.env.BOT_NAME || 'SHADOW PRIME MD',
  channelJid: process.env.CHANNEL_JID || '',
  waGroup: process.env.WA_GROUP_LINK || '',
  waChannels: [process.env.WA_CHANNEL_1_LINK, process.env.WA_CHANNEL_2_LINK].filter(Boolean),
  tgBotLink: process.env.TG_BOT_LINK || 'https://t.me/Shadow_prime_md_pair_bot',
  tgChannel: process.env.TG_CHANNEL_LINK || '',
  tgGroup: process.env.TG_GROUP_LINK || '',
  menuGif: process.env.MENU_GIF === 'true',
  rapidKey: process.env.RAPIDAPI_KEY || '',
  sessionDir: path.join(__dirname, 'session'),
};
