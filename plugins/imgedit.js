// Retouche d'image (sharp, déjà utilisé pour les stickers)
const { cmd } = require('../system/commands');
const X = { cat: 'tools', wa: true };
const isImg = m => /image/i.test(m.mediaType || '');
const need = m => m.reply(`📎 Envoie ou réponds à une image avec cette commande.`);

cmd({ ...X, name: 'blur', desc: 'Flouter une image' }, async m => { if (!isImg(m)) return need(m); const b = await m.download(); m.image(await require('sharp')(b).blur(12).toBuffer(), '🌫️ Floutée'); });
cmd({ ...X, name: 'grayscale', alias: ['bw', 'noir'], desc: 'Image en noir et blanc' }, async m => { if (!isImg(m)) return need(m); const b = await m.download(); m.image(await require('sharp')(b).grayscale().toBuffer(), '⬛ Noir et blanc'); });
cmd({ ...X, name: 'invert', alias: ['negative'], desc: 'Inverser les couleurs' }, async m => { if (!isImg(m)) return need(m); const b = await m.download(); m.image(await require('sharp')(b).negate().toBuffer(), '🎨 Couleurs inversées'); });
cmd({ ...X, name: 'rotate', desc: 'Pivoter une image (rotate 90)' }, async m => { if (!isImg(m)) return need(m); const b = await m.download(); m.image(await require('sharp')(b).rotate(parseInt(m.args[0]) || 90).toBuffer(), '🔄 Pivotée'); });
cmd({ ...X, name: 'resize', desc: 'Redimensionner (resize 512 512)' }, async m => {
  if (!isImg(m)) return need(m);
  const w = Math.min(parseInt(m.args[0]) || 512, 2000), h = Math.min(parseInt(m.args[1]) || w, 2000);
  const b = await m.download(); m.image(await require('sharp')(b).resize(w, h, { fit: 'inside' }).toBuffer(), `📐 ${w}x${h}`);
});
cmd({ ...X, name: 'sharpen', desc: 'Augmenter la netteté' }, async m => { if (!isImg(m)) return need(m); const b = await m.download(); m.image(await require('sharp')(b).sharpen().toBuffer(), '✨ Nette'); });
cmd({ ...X, name: 'circle', alias: ['round'], desc: 'Découper en cercle' }, async m => {
  if (!isImg(m)) return need(m);
  const sharp = require('sharp'), b = await m.download();
  const { width, height } = await sharp(b).metadata(), s = Math.min(width, height);
  const mask = Buffer.from(`<svg width="${s}" height="${s}"><circle cx="${s / 2}" cy="${s / 2}" r="${s / 2}" fill="#fff"/></svg>`);
  const out = await sharp(b).resize(s, s, { fit: 'cover' }).composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
  m.image(out, '⚪ Image ronde');
});
cmd({ ...X, name: 'togif', desc: 'Vidéo courte en GIF réel' }, async m => {
  if (!/video/i.test(m.mediaType || '')) return m.reply('📎 Réponds à une vidéo courte (8 s max) avec cette commande.');
  const fs = require('fs'), os = require('os'), path = require('path'), { spawn } = require('child_process');
  const ffmpeg = () => { try { return require('ffmpeg-static') || 'ffmpeg'; } catch { return 'ffmpeg'; } };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gif-')), inp = path.join(dir, 'in'), out = path.join(dir, 'o.gif');
  fs.writeFileSync(inp, await m.download());
  await m.react('⏳');
  try {
    await new Promise((res, rej) => {
      const p = spawn(ffmpeg(), ['-y', '-i', inp, '-t', '8', '-vf', 'fps=12,scale=420:-1:flags=lanczos', out], { stdio: 'ignore' });
      const timer = setTimeout(() => p.kill('SIGKILL'), 60000);
      p.on('error', () => { clearTimeout(timer); rej(new Error('ffmpeg introuvable sur cet hébergeur')); });
      p.on('close', c => { clearTimeout(timer); c === 0 && fs.existsSync(out) ? res() : rej(new Error('Conversion impossible')); });
    });
    const buf = fs.readFileSync(out);
    await m.send({ video: buf, gifPlayback: true, caption: '🎞️ GIF' });
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
