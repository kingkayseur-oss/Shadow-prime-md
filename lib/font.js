const mk = (u, l, d) => t => [...String(t)].map(c => {
  const x = c.codePointAt(0);
  if (x >= 65 && x <= 90) return String.fromCodePoint(u + x - 65);
  if (x >= 97 && x <= 122) return String.fromCodePoint(l + x - 97);
  if (d && x >= 48 && x <= 57) return String.fromCodePoint(d + x - 48);
  return c;
}).join('');
const fonts = {
  bold: mk(0x1D5D4, 0x1D5EE, 0x1D7EC), italic: mk(0x1D608, 0x1D622), mono: mk(0x1D670, 0x1D68A, 0x1D7F6),
  script: mk(0x1D4D0, 0x1D4EA), gothic: mk(0x1D56C, 0x1D586), bubble: mk(0x24B6, 0x24D0),
};
module.exports = { fonts, fancy: fonts.bold };
