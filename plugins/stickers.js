// Stickers : image -> sticker, vidéo/GIF -> sticker animé (ffmpeg)
const fs = require('fs'), os = require('os'), path = require('path');
const { spawn } = require('child_process');
const { cmd } = require('../system/commands');
const config = require('../config');
const X = { cat: 'misc', wa: true };

const ffmpegBin = () => { try { return require('ffmpeg-static') || 'ffmpeg'; } catch { return 'ffmpeg'; } };
// Vidéo -> webp animé 512x512 (8 s max). Si le fichier dépasse 900 Ko, on réessaie plus léger.
function toAnimatedWebp(buf) {
  const tries = [{ fps: 15, q: 55 }, { fps: 12, q: 40 }, { fps: 10, q: 28 }];
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stk-')), inp = path.join(dir, 'in'), out = path.join(dir, 'out.webp');
  fs.writeFileSync(inp, buf);
  const run = t => new Promise((resolve, reject) => {
    const p = spawn(ffmpegBin(), ['-y', '-i', inp, '-t', '8', '-vf', `fps=${t.fps},scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000`, '-vcodec', 'libwebp', '-lossless', '0', '-q:v', String(t.q), '-loop', '0', '-an', '-vsync', '0', out], { stdio: 'ignore' });
    const timer = setTimeout(() => p.kill('SIGKILL'), 60000);
    p.on('error', () => { clearTimeout(timer); reject(new Error('ffmpeg introuvable sur cet hébergeur (ajoute-le ou installe ffmpeg-static)')); });
    p.on('close', c => { clearTimeout(timer); c === 0 && fs.existsSync(out) ? resolve(fs.readFileSync(out)) : reject(new Error('Conversion de la vidéo impossible')); });
  });
  return (async () => {
    try { let r; for (const t of tries) { r = await run(t); if (r.length <= 900 * 1024) break; } return r; }
    finally { fs.rmSync(dir, { recursive: true, force: true }); }
  })();
}
// Image -> sticker (avec nom du pack si wa-sticker-formatter est installé, sinon conversion simple)
async function toStaticWebp(buf, m) {
  try {
    const { Sticker } = require('wa-sticker-formatter');
    return await new Sticker(buf, { pack: m.pushName || config.botName, author: config.botName, type: 'full', quality: 60 }).toBuffer();
  } catch {
    return require('sharp')(buf).resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).webp({ quality: 70 }).toBuffer();
  }
}
const kind = m => (/video/i.test(m.mediaType || '') ? 'video' : /image|sticker/i.test(m.mediaType || '') ? 'image' : null);

cmd({ ...X, name: 'sticker', alias: ['s', 'stiker'], desc: 'Image ou vidéo en sticker (animé si vidéo/GIF)' }, async m => {
  const k = kind(m);
  if (!k) return m.reply(`📎 Envoie ou réponds à une image / vidéo / GIF avec ${m.prefix}sticker`);
  await m.react('⏳');
  const buf = await m.download();
  await m.send({ sticker: k === 'video' ? await toAnimatedWebp(buf) : await toStaticWebp(buf, m) });
});
cmd({ ...X, name: 'animsticker', alias: ['gifsticker', 'stickergif'], desc: 'Vidéo / GIF en sticker animé' }, async m => {
  if (kind(m) !== 'video') return m.reply(`📎 Réponds à une vidéo ou un GIF (8 s max) avec ${m.prefix}animsticker.\nNote : un sticker WhatsApp ne peut pas contenir de son.`);
  await m.react('⏳');
  await m.send({ sticker: await toAnimatedWebp(await m.download()) });
});
module.exports = { toAnimatedWebp, toStaticWebp };
