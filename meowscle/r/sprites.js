// FitPet sprite generator: pixel-art tabby blob cat whose upper body, arms, legs
// and glutes each grow with training.
// Works in the browser (window.FitPet) and Node (require).
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.FitPet = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const W = 48;
  const H = 48;
  const FLOOR = 48; // row just below the feet (bottom of the cell)

  const PALETTE = [
    null, // 0 transparent
    '#7d6c5b', // 1 fur
    '#64554a', // 2 fur shade (part separation)
    '#4d3f2c', // 3 tabby stripe
    '#281f14', // 4 inner ear
    '#0e0e0e', // 5 eye
    '#d7d7d7', // 6 eye highlight
    '#652a27', // 7 mouth
    '#9c6a60', // 8 blush
    '#93816e', // 9 fur light (belly / muscle highlight)
    '#a33f35', // 10 headband
    '#c25a4c', // 11 headband light
    '#2c2c2c', // 12 iron
    '#626262', // 13 iron light
    '#8fb8cc', // 14 sweat
    '#efe2b0', // 15 sparkle
    '#716253', // 16 fur edge (soft corner)
    '#6c5d4f', // 17 muscle crease
    '#1e1d26', // 18 lens
    '#7b7a94', // 19 lens glint
    '#e0b04a', // 20 gold
    '#a8752a', // 21 gold dark
    '#3b2a1e', // 22 leather
    '#5c4431', // 23 leather light
    '#3f5f8f', // 24 ribbon
    '#5b7fb3', // 25 ribbon light
    '#141414', // 26 shades frame
    '#7e6c5b', // 27 point: face mask, ears, paws, tail (fur unless the fur has points)
    '#726253', // 28 point edge (soft corner)
    '#4e3f2c', // 29 point stripe (tail tip)
  ];
  const C = {
    fur: 1, shade: 2, stripe: 3, ear: 4, eye: 5, hi: 6, mouth: 7, blush: 8, light: 9,
    band: 10, bandHi: 11, iron: 12, ironHi: 13, sweat: 14, spark: 15, edge: 16, crease: 17,
    lens: 18, lensHi: 19, gold: 20, goldDark: 21, leather: 22, leatherHi: 23, ribbon: 24, ribbonHi: 25,
    frame: 26, point: 27, pointEdge: 28, pointStripe: 29,
  };
  // Point colours a fur doesn't set are the colours they stand in for, so only pointed furs show them.
  const POINT_OF = { point: 'fur', pointEdge: 'edge', pointStripe: 'stripe' };

  // Fur colour variants as palette overrides. Every palette colour is unique, so a
  // native app can recolour the exported tabby PNGs by exact colour match.
  const FURS = [
    { id: 'tabby', name: '虎斑', colors: {} },
    {
      id: 'orange', name: '橘貓',
      colors: { fur: '#c8834a', shade: '#a5683a', stripe: '#8a4c24', ear: '#4a2412', light: '#dda46e', edge: '#ba7942', crease: '#b37140' },
    },
    {
      id: 'gray', name: '灰貓',
      colors: { fur: '#868a94', shade: '#6c707a', stripe: '#53565f', ear: '#25272e', light: '#a2a5ae', edge: '#7b7f89', crease: '#767a84' },
    },
    {
      id: 'black', name: '黑貓',
      colors: {
        fur: '#3b3536', shade: '#2b2627', stripe: '#211d1e', ear: '#151112', light: '#524a4b', edge: '#342f30', crease: '#312b2c',
        eye: '#e3c44f', mouth: '#c46a6a', blush: '#7a4a4f',
      },
    },
    {
      id: 'cream', name: '奶茶',
      colors: { fur: '#c9b08f', shade: '#a99071', stripe: '#8f7558', ear: '#6b4a3a', light: '#dcc8ab', edge: '#bca482', crease: '#b59d7d' },
    },
    {
      id: 'white', name: '白貓',
      colors: {
        fur: '#f6f3ec', shade: '#cdc6b8', stripe: '#d8d2c6', ear: '#e0a0a0', light: '#fefdf9', edge: '#e6e1d6', crease: '#ddd7cb',
        mouth: '#b25a5c', blush: '#efb4ad',
      },
    },
    {
      // White body, gray points.
      id: 'siamese', name: '暹羅',
      colors: {
        fur: '#efe7d9', shade: '#c8bdab', stripe: '#d6cdbd', ear: '#625a5b', light: '#f8f3ea', edge: '#e1d8c8', crease: '#d5cbba',
        point: '#8a8282', pointEdge: '#7f7777', pointStripe: '#6f6768',
        eye: '#4f97dc', mouth: '#463e3f', blush: '#a6898c',
      },
    },
  ];
  const paletteFor = (furId) => {
    const fur = FURS.find((f) => f.id === furId) || FURS[0];
    const pal = PALETTE.slice();
    for (const [name, hex] of Object.entries(fur.colors)) pal[C[name]] = hex;
    for (const [name, base] of Object.entries(POINT_OF)) if (!fur.colors[name]) pal[C[name]] = pal[C[base]];
    return pal;
  };

  // Accessory layers, bottom to top. Must match the draw order in renderFrame so
  // stacking the exported layer sheets reproduces a combined render exactly.
  const ACCESSORY_IDS = ['belt', 'medal', 'headband', 'shades', 'wristbands'];

  // 24x19 head, identical in every stage so the cat stays cute while the body grows.
  const HEAD = [
    '..ff................ff..',
    '..fff..............fff..',
    '..fkff............ffkf..',
    '.ffkkff..........ffkkff.',
    '.ffkkkff........ffkkkff.',
    '.ffkkkkffffffffffkkkkff.',
    '.ffkkkffffffffffffkkkff.',
    'ffffkffffsfsfsfffffkffff',
    'fffffffffffsffffffffffff',
    'ffffffffffffffffffffffff',
    'ffffffewfffffffewfffffff',
    'ffffffeefffffffeefffffff',
    'fffppffffmfmfmffffppffff',
    'ssffffffffmfmfffffffffss',
    'ffffffffffffffffffffffff',
    'sssffffffffffffffffffsss',
    '.ffffffffffffffffffffff.',
    '..ffffffffffffffffffff..',
    '....ffffffffffffffff....',
  ];
  const HEAD_KEY = { '.': 0, f: C.fur, k: C.ear, s: C.stripe, e: C.eye, w: C.hi, m: C.mouth, p: C.blush };
  const HEAD_W = HEAD[0].length;
  const HEAD_X = (W - HEAD_W) / 2;
  // Where a pointed fur (siamese) is dark: 'x' turns plain fur into C.point. Rows 0-7 are the ears.
  const HEAD_POINTS = [
    '..xx................xx..',
    '..xxx..............xxx..',
    '..xxxx............xxxx..',
    '.xxxxxx..........xxxxxx.',
    '.xxxxxxx........xxxxxxx.',
    '.xx....x........x....xx.',
    '.xx...x..........x...xx.',
    '...x.x............x.x...',
    '........................',
    '.......xxxxxxxxxx.......',
    '.....xxxxxxxxxxxxxx.....',
    '....xxxxxxxxxxxxxxxx....',
    '....xxxxxxxxxxxxxxxx....',
    '.....xxxxxxxxxxxxxx.....',
    '......xxxxxxxxxxxx......',
    '........xxxxxxxx........',
    '..........xxxx..........',
    '........................',
    '........................',
  ];
  const HEAD_EAR_ROWS = 8;
  // Fur colour under the face at a head pixel, for redrawing eyes and mouths.
  const skinAt = (c, r) => (HEAD_POINTS[r][c] === 'x' ? C.point : C.fur);

  // Arm poses for the LEFT arm. x > 0 points outward, y > 0 points down.
  // Vectors are multiplied by the stage's upper/fore arm lengths.
  const POSES = {
    rest: { upper: [0.35, 0.94], fore: [0.05, 1.0], bulge: [0, 0] },
    curlDown: { upper: [0.25, 0.97], fore: [0.2, 0.98], bulge: [0, 0] },
    curlMid: { upper: [0.25, 0.97], fore: [0.1, 0.35], bulge: [0.3, 0] },
    curlUp: { upper: [0.25, 0.97], fore: [-0.25, -0.9], bulge: [0.6, 0] },
    flex: { upper: [0.97, -0.25], fore: [0.08, -1.0], bulge: [0, -1] },
    // Waving with one raised arm: the forearm swings out and back in. Short arms stretch to `minUpper`/`minFore`
    // so small pets' paws still clear the head.
    waveOut: { upper: [0.9, -0.45], fore: [0.5, -0.87], bulge: [0, 0], minUpper: 4.4, minFore: 4.0 },
    waveIn: { upper: [0.9, -0.45], fore: [-0.25, -0.97], bulge: [0, 0], minUpper: 4.4, minFore: 4.0 },
  };

  // Per-part growth tables, index = level (0 = Lv1 .. 3 = Lv4). UPPER coordinates
  // assume the torso rests on the floor; bodySpec() lifts it to make room for the legs.
  const PART_IDS = ['upper', 'arms', 'legs', 'glutes'];
  const LEVELS = 4;
  const UPPER = [
    {
      headY: 18, waist: [40, 2], ribbon: 0,
      torso: [[24, 39, 8.5, 6.6]], belly: [24, 41, 4.5, 3.2],
      shoulder: [17, 37], upper: 2.6, fore: 2.2, delt: null, pecs: null, abs: false,
    },
    {
      headY: 15, waist: [40, 2], ribbon: 2,
      torso: [[24, 37.5, 9.5, 7.6]], belly: [24, 40, 5, 3.8],
      shoulder: [16.4, 34.6], upper: 3.6, fore: 3.4, delt: null, pecs: null, abs: false,
    },
    {
      headY: 12, waist: [40, 2], ribbon: 4,
      torso: [[24, 34.5, 11.5, 6.5], [24, 38.5, 8.2, 5]], belly: null,
      shoulder: [14.2, 31.8], upper: 4.4, fore: 4.0,
      delt: [14, 31.2, 3.4, 2.8], pecs: [19.8, 33.4, 4.4, 2.8], abs: 'small',
    },
    {
      headY: 8, waist: [39, 3], ribbon: 4,
      torso: [[24, 32.2, 13.5, 6.6], [24, 37.5, 9, 5]], belly: null,
      shoulder: [11.6, 29.4], upper: 5.4, fore: 5.0,
      delt: [11.4, 28.6, 4.2, 3.6], pecs: [19, 31.2, 5.4, 3.4], abs: 'full',
    },
  ];
  // Arm length follows the torso (UPPER); thickness and the dumbbell follow ARMS.
  const ARMS = [
    {
      armR: 1.6, bicep: 0, handR: 1.9, softArms: true, dumbbell: { bar: 3, plateW: 1, plateH: 3 },
      poses: {
        rest: { upper: [0.3, 0.95], fore: [0.25, 0.97], bulge: [0, 0] },
        flex: { upper: [1.0, -0.2], fore: [0.7, -0.7], bulge: [0, 0] },
      },
    },
    {
      armR: 1.8, bicep: 2.1, handR: 2.0, dumbbell: { bar: 4, plateW: 1, plateH: 4 },
      poses: { flex: { upper: [1.0, -0.2], fore: [0.7, -0.7], bulge: [0, -1] } },
    },
    {
      armR: 2.2, bicep: 3.0, handR: 2.4, dumbbell: { bar: 5, plateW: 2, plateH: 5 },
      poses: { rest: { upper: [0.45, 0.9], fore: [0.1, 1.0], bulge: [0.3, 0] } },
    },
    {
      armR: 2.9, bicep: 4.0, handR: 3.0, dumbbell: { bar: 7, plateW: 2, plateH: 7 },
      poses: { rest: { upper: [0.55, 0.84], fore: [0.12, 1.0], bulge: [0.4, 0] } },
    },
  ];
  // show = rows of leg visible between torso and floor.
  const LEGS = [
    { show: 0, hip: 20.2, legR: 0, foot: [2.4, 1.4], quad: 0 },
    { show: 2, hip: 20, legR: 2, foot: [2.6, 1.5], quad: 0 },
    { show: 4, hip: 19.6, legR: 2.7, foot: [2.9, 1.6], quad: 1 },
    { show: 7, hip: 19.2, legR: 3.3, foot: [3.3, 1.8], quad: 2 },
  ];
  // Butt cheek radii, only visible in the back view.
  const GLUTES = [{ cheek: [3.0, 2.6] }, { cheek: [3.8, 3.1] }, { cheek: [4.6, 3.7] }, { cheek: [5.4, 4.3] }];

  function normalizeLevels(levels) {
    if (typeof levels === 'number') return { upper: levels, arms: levels, legs: levels, glutes: levels };
    return levels;
  }

  function bodySpec(levels) {
    const lv = normalizeLevels(levels);
    const U = UPPER[lv.upper];
    const L = LEGS[lv.legs];
    const natural = Math.max(...U.torso.map(([, cy, , ry]) => cy + ry));
    const k = Math.round(FLOOR + 0.6 - L.show - natural);
    const lift = (e) => e && [e[0], e[1] + k, ...e.slice(2)];
    return {
      ...ARMS[lv.arms], ...L, ...GLUTES[lv.glutes],
      levels: lv,
      headY: U.headY + k, waist: [U.waist[0] + k, U.waist[1]], ribbon: U.ribbon,
      torso: U.torso.map(lift), belly: lift(U.belly), pecs: lift(U.pecs), delt: lift(U.delt),
      shoulder: lift(U.shoulder), upper: U.upper, fore: U.fore, abs: U.abs,
      torsoBottom: natural + k,
    };
  }

  // ---------- low level pixel buffer ----------
  function makeBuffer() {
    return new Uint8Array(W * H);
  }
  function set(buf, x, y, c) {
    if (x >= 0 && y >= 0 && x < W && y < H) buf[y * W + x] = c;
  }
  function get(buf, x, y) {
    return x >= 0 && y >= 0 && x < W && y < H ? buf[y * W + x] : 0;
  }

  // Masks are Set<int> of pixel indices.
  function ellipse(cx, cy, rx, ry) {
    const m = new Set();
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x + 0.5 - cx) / rx;
        const dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1 && x >= 0 && y >= 0 && x < W && y < H) m.add(y * W + x);
      }
    }
    return m;
  }
  function capsule(x1, y1, x2, y2, r) {
    const m = new Set();
    const vx = x2 - x1;
    const vy = y2 - y1;
    const len2 = vx * vx + vy * vy || 1e-6;
    for (let y = Math.floor(Math.min(y1, y2) - r); y <= Math.ceil(Math.max(y1, y2) + r); y++) {
      for (let x = Math.floor(Math.min(x1, x2) - r); x <= Math.ceil(Math.max(x1, x2) + r); x++) {
        const px = x + 0.5 - x1;
        const py = y + 0.5 - y1;
        const t = Math.max(0, Math.min(1, (px * vx + py * vy) / len2));
        const dx = px - t * vx;
        const dy = py - t * vy;
        if (dx * dx + dy * dy <= r * r && x >= 0 && y >= 0 && x < W && y < H) m.add(y * W + x);
      }
    }
    return m;
  }
  function union(...masks) {
    const m = new Set();
    for (const s of masks) for (const v of s) m.add(v);
    return m;
  }
  function mirror(mask) {
    const m = new Set();
    for (const v of mask) {
      const x = v % W;
      const y = (v - x) / W;
      m.add(y * W + (W - 1 - x));
    }
    return m;
  }

  // Fill a mask. With `outline`, pixels just outside the mask that already hold
  // something get the outline colour: separates overlapping parts without the
  // hard black outline the reference style avoids.
  function paint(buf, mask, color, outline) {
    if (outline) {
      for (const v of mask) {
        const x = v % W;
        const y = (v - x) / W;
        for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          const n = ny * W + nx;
          if (!mask.has(n) && buf[n] !== 0) buf[n] = outline;
        }
      }
    }
    for (const v of mask) buf[v] = color;
  }

  // ---------- body parts ----------
  // Thick thigh tapering into a thinner shin; trained legs get a quad highlight.
  function drawLegs(buf, s) {
    if (!s.legR) return;
    const knee = s.torsoBottom + s.show * 0.6;
    const thigh = capsule(s.hip + 0.3, s.torsoBottom - 3, s.hip, knee, s.legR);
    const shin = capsule(s.hip, knee, s.hip + 0.2, FLOOR - 2, s.legR * (s.quad ? 0.7 : 0.9));
    paint(buf, union(thigh, shin, mirror(thigh), mirror(shin)), C.fur);
    if (!s.quad) return;
    for (const m of [thigh, mirror(thigh)]) {
      for (const v of m) {
        const x = v % W;
        const y = (v - x) / W;
        if (y < s.torsoBottom || y > knee - 1) continue;
        const outer = x < 24 ? !m.has(v - 1) : !m.has(v + 1);
        const inner = x < 24 ? !m.has(v + 1) : !m.has(v - 1);
        if (outer) buf[x < 24 ? v + 1 : v - 1] = C.light;
        if (inner && s.quad > 1) buf[v] = C.crease;
      }
      // knee line under the quad
      for (const v of m) {
        const y = (v - (v % W)) / W;
        if (y === Math.round(knee) && !m.has(v + W)) buf[v] = C.crease;
      }
    }
  }

  function drawFeet(buf, s) {
    const foot = ellipse(s.hip, FLOOR - 0.1 - s.foot[1], s.foot[0], s.foot[1]);
    paint(buf, union(foot, mirror(foot)), C.point, C.shade);
  }

  // Pixel-art muscle: light rim on top, shade under the bulge. No full outline,
  // so muscles read as soft bumps on the same surface.
  function muscle(buf, mask, cx, cy, rx) {
    for (const v of mask) buf[v] = C.fur;
    for (const v of mask) {
      const x = v % W;
      const y = (v - x) / W;
      const below = v + W;
      if (y + 1 < H && !mask.has(below) && buf[below]) buf[below] = C.crease;
      if (y + 0.5 >= cy) {
        for (const n of [v - 1, v + 1]) if (!mask.has(n) && buf[n] && (n % W) !== 0) buf[n] = C.crease;
      }
      if (!mask.has(v - W) && mask.has(below) && Math.abs(x + 0.5 - cx) <= rx * 0.55) buf[below] = C.light;
    }
  }

  function mirroredMuscle(buf, spec, dy) {
    const [cx, cy, rx, ry] = spec;
    const left = ellipse(cx, cy + dy, rx, ry);
    muscle(buf, left, cx, cy + dy, rx);
    muscle(buf, mirror(left), W - cx, cy + dy, rx);
  }

  function drawTorso(buf, s, dy) {
    const torso = union(...s.torso.map(([cx, cy, rx, ry]) => ellipse(cx, cy + dy, rx, ry)));
    paint(buf, torso, C.fur, C.shade);
    if (s.belly) {
      const [cx, cy, rx, ry] = s.belly;
      paint(buf, ellipse(cx, cy + dy, rx, ry), C.light);
    }
    if (s.pecs) mirroredMuscle(buf, s.pecs, dy);
    if (s.abs) drawAbs(buf, s, dy);
  }

  function drawAbs(buf, s, dy) {
    const full = s.abs === 'full';
    const bw = full ? 3 : 2;
    const rows = full ? 3 : 2;
    const top = Math.round(s.pecs[1] + s.pecs[3] + dy) + 1;
    for (let r = 0; r < rows; r++) {
      const y = top + r * 3;
      for (const x0 of [23 - bw, 24]) {
        for (let i = 0; i < bw; i++) {
          if (i < bw - 1 || bw === 2) set(buf, x0 + (x0 < 23 ? i + (bw === 3 ? 1 : 0) : i), y, C.light);
          if (r < rows - 1) set(buf, x0 + i, y + 2, C.crease);
        }
      }
      for (let k = 0; k < (r < rows - 1 ? 3 : 2); k++) set(buf, 23, y + k, C.crease);
    }
  }

  function drawDelts(buf, s, dy) {
    if (s.delt) mirroredMuscle(buf, s.delt, dy);
  }

  function drawHead(buf, s, dy, face, acc) {
    const hy = s.headY + dy;
    const mask = new Set();
    for (let r = 0; r < HEAD.length; r++) {
      for (let c = 0; c < HEAD_W; c++) {
        if (HEAD[r][c] !== '.') mask.add((hy + r) * W + HEAD_X + c);
      }
    }
    paint(buf, mask, C.fur, C.shade);
    for (let r = 0; r < HEAD.length; r++) {
      for (let c = 0; c < HEAD_W; c++) {
        const k = HEAD_KEY[HEAD[r][c]];
        if (k) set(buf, HEAD_X + c, hy + r, k === C.fur ? skinAt(c, r) : k);
      }
    }
    applyFace(buf, HEAD_X, hy, face);
    if (acc.has('headband')) drawHeadband(buf, hy);
    if (acc.has('shades')) drawShades(buf, hy);
  }

  // Rows 10-12 of the head; '#' frame, 'o' lens, '*' glint.
  const SHADES = [
    '...#ooooo###ooooo##.',
    '....o*oo.....o*oo...',
    '.....oo.......oo....',
  ];
  function drawShades(buf, hy) {
    const key = { '#': C.frame, o: C.lens, '*': C.lensHi };
    SHADES.forEach((row, r) => {
      for (let c = 0; c < row.length; c++) {
        if (key[row[c]]) set(buf, HEAD_X + 1 + c, hy + 10 + r, key[row[c]]);
      }
    });
  }

  function torsoMask(s, dy) {
    return union(...s.torso.map(([cx, cy, rx, ry]) => ellipse(cx, cy + dy, rx, ry)));
  }

  function drawBelt(buf, s, dy, back) {
    const [waist, h] = s.waist;
    const y0 = waist + dy;
    for (const v of torsoMask(s, dy)) {
      const y = (v - (v % W)) / W;
      if (y === y0) buf[v] = C.leatherHi;
      else if (y > y0 && y < y0 + h) buf[v] = C.leather;
    }
    if (back) return;
    for (let y = y0 - 1; y <= y0 + h; y++) {
      for (let x = 22; x <= 25; x++) {
        const inner = x >= 23 && x <= 24 && y >= y0 && y < y0 + h;
        set(buf, x, y, inner ? C.leather : y === y0 - 1 ? C.gold : C.goldDark);
      }
    }
    set(buf, 22, y0 - 1, C.spark);
  }

  function drawMedal(buf, s, dy) {
    const chin = s.headY + dy + HEAD.length - 1;
    const n = s.ribbon;
    for (let i = 0; i < n; i++) {
      const off = 3 - n + 1 + i; // strap converges at the centre on its last row
      set(buf, 20 + off, chin + i, C.ribbonHi); set(buf, 21 + off, chin + i, C.ribbon);
      set(buf, 27 - off, chin + i, C.ribbonHi); set(buf, 26 - off, chin + i, C.ribbon);
    }
    const cy = chin + n + 1.4;
    const coin = ellipse(24, cy, 2.5, 2.1);
    for (const v of coin) {
      const x = v % W;
      const y = (v - x) / W;
      const rim = !coin.has(v + 1) || !coin.has(v + W);
      buf[v] = rim ? C.goldDark : C.gold;
      if (x === 23 && y === Math.floor(cy) - 1) buf[v] = C.spark;
    }
  }

  // Cuff just above the paw, a bit wider than the forearm.
  function drawWristband(buf, s, j) {
    const fr = Math.max(1.2, s.armR * 0.85);
    const len = Math.hypot(j.hx - j.ex, j.hy - j.ey) || 1;
    const ux = (j.hx - j.ex) / len;
    const uy = (j.hy - j.ey) / len;
    const t0 = Math.max(0, len - s.handR * 0.9 - 1.6);
    for (const v of capsule(j.ex, j.ey, j.hx, j.hy, fr + 0.6)) {
      const x = v % W;
      const y = (v - x) / W;
      const t = (x + 0.5 - j.ex) * ux + (y + 0.5 - j.ey) * uy;
      if (t >= t0 && t < t0 + 2) buf[v] = t < t0 + 1 ? C.bandHi : C.band;
    }
  }

  function applyFace(buf, hx, hy, face) {
    const p = (c, r, col) => set(buf, hx + c, hy + r, col);
    const skin = (c, r) => p(c, r, skinAt(c, r));
    if (face === 'normal') return;
    // clear default eyes
    for (const c of [6, 7, 15, 16]) for (const r of [10, 11]) skin(c, r);
    if (face === 'blink') {
      for (const c of [6, 7, 15, 16]) p(c, 11, C.eye);
    } else if (face === 'happy') {
      p(6, 11, C.eye); p(7, 10, C.eye); p(8, 11, C.eye);
      p(14, 11, C.eye); p(15, 10, C.eye); p(16, 11, C.eye);
      // open smile
      for (const c of [9, 10, 11, 12, 13]) skin(c, 12);
      for (const c of [10, 11, 12]) skin(c, 13);
      p(10, 12, C.mouth); p(11, 12, C.mouth); p(12, 12, C.mouth); p(11, 13, C.mouth);
    } else if (face === 'strain') {
      p(6, 9, C.eye); p(7, 10, C.eye); p(6, 11, C.eye);
      p(16, 9, C.eye); p(15, 10, C.eye); p(16, 11, C.eye);
      for (const c of [9, 10, 11, 12, 13]) { skin(c, 12); skin(c, 13); }
      p(10, 13, C.mouth); p(11, 12, C.mouth); p(12, 13, C.mouth);
    }
  }

  function drawHeadband(buf, hy) {
    for (let c = 0; c < HEAD_W; c++) {
      if (get(buf, HEAD_X + c, hy + 8)) set(buf, HEAD_X + c, hy + 8, C.bandHi);
      if (get(buf, HEAD_X + c, hy + 9)) set(buf, HEAD_X + c, hy + 9, C.band);
    }
    const x = HEAD_X + HEAD_W;
    set(buf, x, hy + 8, C.band); set(buf, x + 1, hy + 7, C.bandHi); set(buf, x + 2, hy + 7, C.band);
    set(buf, x, hy + 9, C.band); set(buf, x + 1, hy + 10, C.band); set(buf, x + 2, hy + 10, C.band);
    set(buf, x + 3, hy + 11, C.band);
  }

  function armJoints(s, poseName, dy, side) {
    const pose = (s.poses && s.poses[poseName]) || POSES[poseName];
    const sx = side < 0 ? s.shoulder[0] : W - s.shoulder[0];
    const sy = s.shoulder[1] + dy;
    const out = side < 0 ? -1 : 1;
    const upperLength = Math.max(s.upper, pose.minUpper || 0);
    const foreLength = Math.max(s.fore, pose.minFore || 0);
    const ex = sx + out * pose.upper[0] * upperLength;
    const ey = sy + pose.upper[1] * upperLength;
    const hx = ex + out * pose.fore[0] * foreLength;
    const hy = ey + pose.fore[1] * foreLength;
    return { sx, sy, ex, ey, hx, hy, out, pose };
  }

  function drawUpperArm(buf, s, j, pump) {
    let arm = capsule(j.sx, j.sy, j.ex, j.ey, s.armR);
    if (!s.bicep) {
      paint(buf, arm, C.fur, s.softArms ? 0 : C.shade);
      return;
    }
    const b = s.bicep + (pump ? 0.6 : 0);
    const bx = (j.sx + j.ex) / 2 + j.out * j.pose.bulge[0] * (b - s.armR);
    const by = (j.sy + j.ey) / 2 + j.pose.bulge[1] * (b - s.armR);
    const bicep = ellipse(bx, by, b * 0.85, b * 0.8);
    paint(buf, union(arm, bicep), C.fur, C.shade);
    for (const v of bicep) {
      const x = v % W;
      if (!bicep.has(v - W) && bicep.has(v + W) && Math.abs(x + 0.5 - bx) <= b * 0.45) buf[v + W] = C.light;
    }
  }

  function drawForearm(buf, s, j) {
    const fr = Math.max(1.2, s.armR * 0.85);
    const fore = capsule(j.ex, j.ey, j.hx, j.hy, fr);
    paint(buf, fore, C.fur, s.softArms ? 0 : C.shade);
    if (s.armR >= 1.8) {
      // tabby stripe across the forearm
      const t = 0.5;
      const fx = j.ex + (j.hx - j.ex) * t;
      const fy = j.ey + (j.hy - j.ey) * t;
      const len = Math.hypot(j.hx - j.ex, j.hy - j.ey) || 1;
      const nx = -(j.hy - j.ey) / len;
      const ny = (j.hx - j.ex) / len;
      for (let i = -Math.floor(fr); i <= Math.floor(fr); i++) {
        const v = Math.floor(fy + ny * i) * W + Math.floor(fx + nx * i);
        if (fore.has(v)) buf[v] = C.stripe;
      }
    }
  }

  function drawDumbbell(buf, s, x, y) {
    const d = s.dumbbell;
    const cx = Math.round(x - 0.5);
    const cy = Math.round(y - 0.5);
    for (let i = -d.bar; i <= d.bar; i++) set(buf, cx + i, cy, C.iron);
    const top = cy - Math.floor(d.plateH / 2);
    for (const side of [-1, 1]) {
      const px = side < 0 ? cx - d.bar - d.plateW + 1 : cx + d.bar;
      for (let j = 0; j < d.plateH; j++) {
        for (let i = 0; i < d.plateW; i++) set(buf, px + i, top + j, C.iron);
      }
      set(buf, px, top, C.ironHi);
    }
  }

  function drawHand(buf, s, j) {
    paint(buf, ellipse(j.hx, j.hy, s.handR, s.handR * 0.95), C.point, C.shade);
  }

  function drawSweat(buf, x, y) {
    set(buf, x, y, C.sweat); set(buf, x, y + 1, C.sweat); set(buf, x - 1, y + 1, C.sweat);
    set(buf, x - 1, y + 2, C.sweat); set(buf, x, y + 2, C.hi);
  }

  function drawSparkle(buf, x, y, big) {
    set(buf, x, y, C.spark);
    set(buf, x - 1, y, C.spark); set(buf, x + 1, y, C.spark);
    set(buf, x, y - 1, C.spark); set(buf, x, y + 1, C.spark);
    if (big) { set(buf, x - 2, y, C.spark); set(buf, x + 2, y, C.spark); set(buf, x, y - 2, C.spark); set(buf, x, y + 2, C.spark); }
  }

  // Soften stair-step corners of the silhouette like hand-made pixel art.
  function softenCorners(buf) {
    const out = buf.slice();
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const c = buf[y * W + x];
        if (c !== C.fur && c !== C.point) continue;
        const l = !get(buf, x - 1, y);
        const r = !get(buf, x + 1, y);
        const u = !get(buf, x, y - 1);
        const d = !get(buf, x, y + 1);
        if ((l && u && !r && !d) || (r && u && !l && !d) || (l && d && !r && !u) || (r && d && !l && !u)) {
          out[y * W + x] = c === C.point ? C.pointEdge : C.edge;
        }
      }
    }
    buf.set(out);
  }

  // ---------- back view (butt show-off) ----------
  // Back of the head: same silhouette, tabby stripes instead of a face.
  const HEAD_BACK_STRIPES = [[5, [11, 12]], [6, [8, 11, 12, 15]], [7, [8, 11, 12, 15]], [8, [11, 12]], [9, [11, 12]]];

  function drawHeadBack(buf, s, dy, acc) {
    const hy = s.headY + dy;
    const mask = new Set();
    for (let r = 0; r < HEAD.length; r++) {
      for (let c = 0; c < HEAD_W; c++) {
        if (HEAD[r][c] !== '.') mask.add((hy + r) * W + HEAD_X + c);
      }
    }
    paint(buf, mask, C.fur, C.shade);
    // the ears, inner ear included, are all point from behind
    for (let r = 0; r < HEAD_EAR_ROWS; r++) {
      for (let c = 0; c < HEAD_W; c++) {
        if (HEAD_POINTS[r][c] === 'x' || HEAD[r][c] === 'k') set(buf, HEAD_X + c, hy + r, C.point);
      }
    }
    for (let r = 13; r < HEAD.length; r++) {
      for (let c = 0; c < HEAD_W; c++) if (HEAD[r][c] === 's') set(buf, HEAD_X + c, hy + r, C.stripe);
    }
    for (const [r, cols] of HEAD_BACK_STRIPES) for (const c of cols) set(buf, HEAD_X + c, hy + r, C.stripe);
    if (acc.has('headband')) {
      for (let c = 0; c < HEAD_W; c++) {
        if (get(buf, HEAD_X + c, hy + 8)) set(buf, HEAD_X + c, hy + 8, C.bandHi);
        if (get(buf, HEAD_X + c, hy + 9)) set(buf, HEAD_X + c, hy + 9, C.band);
      }
      // knot at the back with two hanging tails
      const p = (c, r, col) => set(buf, HEAD_X + c, hy + r, col);
      p(11, 8, C.band); p(12, 8, C.band);
      p(11, 10, C.band); p(10, 11, C.band); p(10, 12, C.bandHi);
      p(12, 10, C.band); p(13, 11, C.band); p(13, 12, C.bandHi);
    }
  }

  // Keep the butt above the floor even when the torso sits on it.
  function buttY(s, dy) {
    const ry = s.cheek[1];
    return Math.min(s.torsoBottom - ry * 0.7, FLOOR - 0.5 - ry) + dy;
  }

  // Two round cheeks: shaded underside, dark cleft, highlight that grows with level.
  function drawButt(buf, s, dy, wiggle) {
    const [rx, ry] = s.cheek;
    const cy = buttY(s, dy);
    const cheeks = [-1, 1].map((side) => {
      const cx = 24 + side * rx * 0.8 + wiggle;
      return { cx, m: ellipse(cx, cy, rx, ry) };
    });
    const both = union(cheeks[0].m, cheeks[1].m);
    paint(buf, both, C.fur);
    for (const v of both) {
      const edge = !both.has(v + W) || !both.has(v - W) || !both.has(v - 1) || !both.has(v + 1);
      if (edge) buf[v] = C.shade;
    }
    const cleft = Math.round(24 + wiggle) - 1;
    for (let y = Math.floor(cy - ry * 0.3); y <= Math.ceil(cy + ry); y++) {
      if (both.has(y * W + cleft)) set(buf, cleft, y, C.stripe);
    }
    const lvl = s.levels.glutes;
    for (const { cx, m } of cheeks) {
      const hx = Math.round(cx + (cx < 24 ? -1 : 0) * 0.5 - 0.5);
      const hy = Math.round(cy - ry * 0.45);
      for (let i = -lvl; i <= Math.max(0, lvl - 1); i++) {
        const v = (hy + Math.floor(Math.abs(i + 0.5) / 2)) * W + hx + i;
        if (m.has(v)) buf[v] = C.light;
      }
    }
  }

  // Tabby tail from behind the butt, curling out past the body so it reads
  // against the background. sign(swing) = side, |swing| = how high the tip rises.
  function drawTail(buf, s, dy, swing, wiggle) {
    const dir = Math.sign(swing);
    const rise = Math.abs(swing);
    const reach = Math.max(...s.torso.map((t) => t[2])) + 2;
    const bx = 24 + wiggle;
    const by = buttY(s, dy) - 1;
    const pts = [
      [bx, by], [bx + dir * reach * 0.6, by + 1], [bx + dir * reach, by - 1],
      [bx + dir * (reach + 2), by - 1 - 4 * rise], [bx + dir * (reach + 1), by - 2 - 8 * rise],
    ];
    const tail = union(...pts.slice(1).map(([x, y], i) => capsule(pts[i][0], pts[i][1], x, y, 1.5 - i * 0.1)));
    paint(buf, tail, C.point, C.shade);
    const tip = pts[4];
    for (const v of tail) {
      const x = v % W;
      const y = (v - x) / W;
      if (Math.hypot(x + 0.5 - tip[0], y + 0.5 - tip[1]) < 1.6 || (dir * (x - bx) > reach * 0.7 && (x + y) % 3 === 0)) {
        buf[v] = C.pointStripe;
      }
    }
  }

  function drawMedalBack(buf, s, dy) {
    const y = s.headY + dy + HEAD.length;
    const torso = torsoMask(s, dy);
    for (let x = 19; x <= 28; x++) if (torso.has(y * W + x)) set(buf, x, y, x % 2 ? C.ribbon : C.ribbonHi);
  }

  function renderBack(buf, s, f, acc) {
    const dy = f.dy;
    const wiggle = f.wiggle || 0;
    drawLegs(buf, s);
    paint(buf, torsoMask(s, dy), C.fur, C.shade);
    if (s.pecs) mirroredMuscle(buf, s.pecs, dy); // lats
    drawFeet(buf, s);
    drawTail(buf, s, dy, f.tail, wiggle);
    drawButt(buf, s, dy, wiggle);
    if (acc.has('belt')) drawBelt(buf, s, dy, true);
    drawHeadBack(buf, s, dy, acc);
    if (acc.has('medal')) drawMedalBack(buf, s, dy);
    drawArms(buf, s, f, dy, acc);
  }

  function drawArms(buf, s, f, dy, acc) {
    // poseRight (optional) moves only the arm on the right of the picture, e.g. to wave.
    const joints = [-1, 1].map((side) => armJoints(s, side > 0 && f.poseRight ? f.poseRight : f.pose, dy, side));
    for (const j of joints) drawUpperArm(buf, s, j, f.pump);
    drawDelts(buf, s, dy);
    for (const j of joints) {
      drawForearm(buf, s, j);
      if (f.bell) drawDumbbell(buf, s, j.hx, j.hy);
      drawHand(buf, s, j);
      if (acc.has('wristbands')) drawWristband(buf, s, j);
    }
  }

  // ---------- animations ----------
  const ANIMS = {
    idle: [
      { pose: 'rest', dy: 0, face: 'normal' },
      { pose: 'rest', dy: 1, face: 'normal' },
      { pose: 'rest', dy: 1, face: 'normal' },
      { pose: 'rest', dy: 0, face: 'blink' },
    ],
    lift: [
      { pose: 'curlDown', dy: 0, face: 'normal', bell: true },
      { pose: 'curlMid', dy: 0, face: 'normal', bell: true },
      { pose: 'curlUp', dy: 1, face: 'effort', bell: true, sweat: true },
      { pose: 'curlMid', dy: 0, face: 'normal', bell: true },
    ],
    flex: [
      { pose: 'flex', dy: 0, face: 'happy' },
      { pose: 'flex', dy: 1, face: 'happy', pump: true, sparkle: true },
    ],
    butt: [
      // back double biceps while wiggling the butt and wagging the tail
      { pose: 'flex', dy: 0, back: true, tail: -1 },
      { pose: 'flex', dy: 1, back: true, tail: -0.6, wiggle: -1 },
      { pose: 'flex', dy: 0, back: true, tail: 1, pump: true },
      { pose: 'flex', dy: 1, back: true, tail: 0.6, wiggle: 1, pump: true, sparkle: true },
    ],
    // hello from a visiting pet (the inbox): one paw waves, a little hop on the in-swing
    wave: [
      { pose: 'rest', poseRight: 'waveOut', dy: 0, face: 'happy' },
      { pose: 'rest', poseRight: 'waveIn', dy: 1, face: 'happy' },
      { pose: 'rest', poseRight: 'waveOut', dy: 0, face: 'happy' },
      { pose: 'rest', poseRight: 'waveIn', dy: 1, face: 'blink' },
    ],
  };

  const ANIM_FRAME_MS = { idle: 260, lift: 150, flex: 320, butt: 200, wave: 220 };

  // levels: { upper, arms, legs, glutes } each 0..3, or one number for all parts.
  function renderFrame(levels, animName, frameIndex, options = {}) {
    const s = bodySpec(levels);
    const lv = s.levels;
    const total = lv.upper + lv.arms + lv.legs + lv.glutes;
    const anim = ANIMS[animName];
    const f = anim[frameIndex % anim.length];
    const buf = makeBuffer();
    const dy = f.dy;
    const acc = new Set(options.accessories || []);

    if (f.back) {
      renderBack(buf, s, f, acc);
    } else {
      let face = f.face;
      if (face === 'effort') face = lv.arms < 2 ? 'strain' : lv.arms === 3 ? 'happy' : 'normal';
      drawLegs(buf, s);
      drawTorso(buf, s, dy);
      if (acc.has('belt')) drawBelt(buf, s, dy);
      drawFeet(buf, s);
      drawHead(buf, s, dy, face, acc);
      if (acc.has('medal')) drawMedal(buf, s, dy);
      drawArms(buf, s, f, dy, acc);
    }
    softenCorners(buf);
    if (f.sweat && lv.arms < 3) drawSweat(buf, HEAD_X + HEAD_W + 1, s.headY + dy + 12);
    if (f.sparkle) {
      const big = total >= 9;
      drawSparkle(buf, 4, s.headY + 2, big);
      drawSparkle(buf, W - 4, s.headY + 6, false);
      if (total >= 6) drawSparkle(buf, 24, Math.max(2, s.headY - 4), big);
    }
    return buf;
  }

  // Only the pixels one accessory adds on top of the bare body (for layered export).
  function renderLayer(levels, animName, frameIndex, accessoryId) {
    const base = renderFrame(levels, animName, frameIndex);
    const full = renderFrame(levels, animName, frameIndex, { accessories: [accessoryId] });
    return full.map((c, i) => (c !== base[i] ? c : 0));
  }

  function hexToRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  // Convert a frame buffer to RGBA bytes in the given fur colour, or with furId null in the base palette
  // that sheets are exported in (point slots kept apart so the app can recolour them).
  function toRGBA(buf, furId = 'tabby') {
    const pal = furId === null ? PALETTE : paletteFor(furId);
    const out = new Uint8Array(W * H * 4);
    for (let i = 0; i < buf.length; i++) {
      const c = pal[buf[i]];
      if (!c) continue;
      const [r, g, b] = hexToRgb(c);
      out.set([r, g, b, 255], i * 4);
    }
    return out;
  }

  return { W, H, PALETTE, C, FURS, PART_IDS, LEVELS, ANIMS, ANIM_FRAME_MS, ACCESSORY_IDS, renderFrame, renderLayer, paletteFor, toRGBA };
});
