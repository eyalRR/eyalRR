// One inlay per bar, in the order of projects.js. Each is drawn in a 100 x 100 box.
const CREAM = '#fbf4e1', INK = '#1d2d33', SAND = '#ecca86', CLAY = '#cf6f45', LEAF = '#5f8f62', OCEAN = '#2f6a86', MINT = '#a9d3c6';
const kit = g => ({
  fill(c, d) { g.fillStyle = c; g.fill(new Path2D(d)); },
  line(c, w, d) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(d)); },
  dot(c, x, y, r, ry = r, turn = 0) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, ry, turn, 0, 7); g.fill(); },
  box(c, x, y, w, h, r) { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); },
});
export const ICONS = [
  k => { // Nature Sounds: a note with leaves for flags
    k.line(CREAM, 8, 'M46 78V16'); k.dot(CREAM, 33, 79, 17, 13, -.35);
    k.fill(MINT, 'M46 14C62 4 86 10 92 34C70 40 52 34 46 14Z'); k.fill(SAND, 'M46 40C58 32 78 36 84 56C66 62 50 58 46 40Z');
    k.line(INK, 2.5, 'M52 18Q70 20 84 31M52 43Q66 45 77 53');
  },
  k => { // Market Bot: a robot reading a rising chart
    k.line(CREAM, 5, 'M50 22V10'); k.dot(CLAY, 50, 9, 7); k.box(SAND, 4, 42, 12, 26, 5); k.box(SAND, 84, 42, 12, 26, 5);
    k.box(CREAM, 12, 20, 76, 70, 18); k.box(INK, 21, 30, 58, 50, 10);
    k.dot(MINT, 37, 44, 6.5); k.dot(MINT, 63, 44, 6.5); k.line(SAND, 5.5, 'M29 71L42 61L53 67L71 55');
  },
  k => { // Model Registry: a stack, with one layer swapped in
    k.fill(INK, 'M50 52L94 73L50 95L6 73Z'); k.fill(OCEAN, 'M50 32L94 53L50 75L6 53Z'); k.fill(CREAM, 'M50 8L94 30L50 52L6 30Z');
    k.line(CLAY, 6, 'M34 30H64M55 21L65 30L55 39');
  },
  k => { // Dividends: a coin that grows
    k.dot(INK, 50, 70, 42, 26); k.dot(CLAY, 50, 63, 42, 26); k.dot(CREAM, 50, 63, 31, 17.5);
    k.line(INK, 6, 'M50 64V26'); k.fill(LEAF, 'M50 34C32 36 18 24 18 6C38 4 50 14 50 34Z'); k.fill(OCEAN, 'M50 42C50 26 62 16 82 18C82 36 68 46 50 42Z');
  },
  k => { // Falafel 3D: the hero of the game, headband and all
    k.line(INK, 7, 'M38 84V94H29M62 84V94H71'); k.dot('#6b3a20', 50, 54, 37, 35);
    for (const [x, y] of [[24, 62], [32, 74], [50, 83], [68, 75], [77, 61], [42, 70], [60, 68]]) k.dot(SAND, x, y, 2.6);
    k.line(CREAM, 11, 'M17 41Q50 27 83 41'); k.line(OCEAN, 3.5, 'M17 41Q50 27 83 41');
    k.fill('#f0d6a0', 'M20 30C20 8 80 8 80 30C62 21 38 21 20 30Z'); k.dot(LEAF, 36, 11, 7, 5); k.dot(CLAY, 50, 8, 7, 6); k.dot(LEAF, 64, 11, 7, 5);
    k.dot(CREAM, 38, 54, 9.5, 10.5); k.dot(CREAM, 62, 54, 9.5, 10.5); k.dot(INK, 40, 56, 4.6); k.dot(INK, 60, 56, 4.6); k.line(CREAM, 4, 'M41 72Q50 79 59 72');
  },
  k => { // GenAI Course: a graduation cap and a spark
    k.fill(INK, 'M24 56V76Q50 94 76 76V56Z'); k.fill(CREAM, 'M50 26L97 49L50 72L3 49Z'); k.line(SAND, 5, 'M50 49L86 56V78'); k.dot(CLAY, 86, 82, 6.5, 8);
    k.fill(SAND, 'M76 2Q79 16 93 19Q79 22 76 36Q73 22 59 19Q73 16 76 2Z');
  },
  k => { // Course Site: a browser window with a landscape in it
    k.box(CREAM, 5, 12, 90, 76, 11); k.box(SAND, 13, 32, 74, 48, 5); k.dot(CLAY, 18, 22, 4); k.dot(LEAF, 30, 22, 4); k.dot(OCEAN, 42, 22, 4);
    k.dot(CREAM, 66, 47, 8); k.fill(LEAF, 'M13 76L35 48L57 80H18Q13 80 13 76Z'); k.fill(OCEAN, 'M43 80L63 58L87 80Z');
    k.fill(INK, 'M64 60L96 73L82 79L76 94Z');
  },
].map(draw => g => draw(kit(g)));
