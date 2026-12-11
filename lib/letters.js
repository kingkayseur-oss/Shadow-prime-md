// Lettre -> emojis de réaction (plusieurs styles ; WhatsApp n'en accepte pas toujours le même)
exports.variants = ch => {
  const n = String(ch).toUpperCase().charCodeAt(0) - 65;
  if (!(n >= 0 && n < 26)) return [];
  return [String.fromCodePoint(0x1F1E6 + n), String.fromCodePoint(0x24B6 + n), String.fromCodePoint(0x1F170 + n)]; // 🇰  Ⓚ  🅺
};
