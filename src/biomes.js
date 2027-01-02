import { insidePolygon } from './functions.js';

//each tiled texture is a square. lines = lists of [x, y] points, from 0 to size
const TILES = {
  hatch: {
    size: 8,
    lines: [
      [
        [0, 8],
        [8, 0],
      ],
    ],
  },
};

//brightness of an image, from 0 (black) to 100 (very bright)
const DARK = 45; //darker than this: forest
const BRIGHT = 65; //this or brighter: hatch. In between: plains

//the biome of a settlement, from the average brightness of its image
export function biomeOf({ brightness }) {
  if (brightness < DARK) return 'trees';
  if (brightness < BRIGHT) return 'plains';
  return 'hatch';
}

//colours are [saturation, brightness], the hue is the settlement's.
//sizes are in pixels. distance = drawings are never closer than this
const LAND = {
  trees: [30, 80],
  plains: [22, 88],
  hatch: [10, 100],
};
const LEAVES = [70, 48];
const TRUNK = [80, 22];
const GRASS = [70, 48];
const TREES = { min: 9, max: 20, distance: 13 };
const TUFTS = { min: 4, max: 9, distance: 15 };
const SEA_LINES = '#8fb9c9';
const WAVES = { min: 2.5, max: 4.5, distance: 30 };

//colour of the land under a texture
export function landColour(name, hue) {
  return [hue, ...LAND[name]];
}

//random numbers from 0 to 1, always the same ones for the same seed
function randomFrom(seed) {
  let n = Math.floor(seed);
  return () => {
    n = (n + 0x6d2b79f5) | 0;
    let t = Math.imul(n ^ (n >>> 15), 1 | n);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

//random spots { x, y, h } over the map, y = bottom and h = height of the
//drawing. ratio = its width / height.
//site = any point, such as the settlement: the same one always gets the same
//spots, so they don't move when another settlement is removed.
//fits(x, y) = is this point in the area to cover?
//isFree(box) = false where nothing should be drawn
function scatter(s, fits, site, isFree, { min, max, distance }, ratio) {
  const random = randomFrom(site.x * 1000 + site.y * 7919);

  //scatter over the whole map, then keep the ones that fit in the area
  const spots = [];
  for (let i = 0; i < 6000; i++) {
    const x = random() * s.width;
    const y = random() * s.height;
    const h = min + random() * (max - min);
    if (spots.some((p) => Math.hypot(p.x - x, p.y - y) < distance)) continue;
    spots.push({ x, y, h });
  }

  return spots
    .filter(({ x, y, h }) => {
      const w = h * ratio;
      const corners = [
        [x - w / 2, y - h],
        [x + w / 2, y - h],
        [x - w / 2, y],
        [x + w / 2, y],
      ];
      return (
        corners.every(([px, py]) => fits(px, py)) &&
        isFree({ x: x - w / 2, y: y - h, w, h })
      );
    })
    .sort((a, b) => a.y - b.y); //the ones in front are drawn last
}

const inside = (cell) => (x, y) => insidePolygon(x, y, cell);

//forest: triangles with a line for the trunk
export function drawTrees(s, cell, site, isFree) {
  s.push();
  for (const { x, y, h } of scatter(s, inside(cell), site, isFree, TREES, 0.6)) {
    const w = h * 0.6;
    const base = y - h * 0.25; //where the leaves start

    s.stroke(site.colour, ...TRUNK);
    s.strokeWeight(1);
    s.line(x, base, x, y);
    s.noStroke();
    s.fill(site.colour, ...LEAVES);
    s.triangle(x, y - h, x - w / 2, base, x + w / 2, base);
  }
  s.pop();
}

//plains: small tufts of grass, three blades each
export function drawPlains(s, cell, site, isFree) {
  s.push();
  s.stroke(site.colour, ...GRASS);
  s.strokeWeight(0.8);
  const tufts = scatter(s, inside(cell), site, isFree, TUFTS, 1);
  for (const { x, y, h } of tufts) {
    s.line(x - h * 0.15, y, x - h * 0.5, y - h * 0.7);
    s.line(x, y, x, y - h);
    s.line(x + h * 0.15, y, x + h * 0.5, y - h * 0.7);
  }
  s.pop();
}

//sea: short wavy lines all around the island
export function drawSea(s, island, isFree) {
  const ratio = 6; //length of a wave / its height
  const atSea = (x, y) =>
    x > 0 &&
    y > 0 &&
    x < s.width &&
    y < s.height &&
    !insidePolygon(x, y, island);

  s.push();
  s.noFill();
  s.stroke(SEA_LINES);
  s.strokeWeight(1);
  for (const { x, y, h } of scatter(s, atSea, island[0], isFree, WAVES, ratio)) {
    const w = h * ratio;
    const steps = 24;
    s.beginShape();
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      //two full waves from left to right
      s.vertex(x - w / 2 + w * t, y - h / 2 - (Math.sin(t * Math.PI * 4) * h) / 2);
    }
    s.endShape();
  }
  s.pop();
}

//repeat the tile over the cell's bounding box
export function drawTexture(s, cell, name, scale = 1) {
  if (cell.length < 3) return;
  const { size, lines } = TILES[name];
  const step = size * scale;
  const xs = cell.map((p) => p.x);
  const ys = cell.map((p) => p.y);
  const startX = Math.floor(Math.min(...xs) / step) * step;
  const startY = Math.floor(Math.min(...ys) / step) * step;

  for (let x = startX; x < Math.max(...xs); x += step) {
    for (let y = startY; y < Math.max(...ys); y += step) {
      for (const line of lines) {
        for (let i = 1; i < line.length; i++) {
          const a = {
            x: x + line[i - 1][0] * scale,
            y: y + line[i - 1][1] * scale,
          };
          const b = { x: x + line[i][0] * scale, y: y + line[i][1] * scale };
          maskedLine(s, a, b, cell);
        }
      }
    }
  }
}

//the mask: cut a-b wherever it crosses the border, draw only the inside pieces
function maskedLine(s, a, b, cell) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const cuts = [0, 1]; //positions along the line: 0 = a, 1 = b
  for (let i = 0, j = cell.length - 1; i < cell.length; j = i++) {
    const p = cell[j];
    const ex = cell[i].x - p.x;
    const ey = cell[i].y - p.y;
    const d = dx * ey - dy * ex;
    if (d === 0) continue; //parallel
    const t = ((p.x - a.x) * ey - (p.y - a.y) * ex) / d;
    const u = ((p.x - a.x) * dy - (p.y - a.y) * dx) / d;
    if (t > 0 && t < 1 && u >= 0 && u <= 1) cuts.push(t);
  }
  cuts.sort((m, n) => m - n);
  for (let i = 1; i < cuts.length; i++) {
    const t0 = cuts[i - 1];
    const t1 = cuts[i];
    const mid = (t0 + t1) / 2;
    if (insidePolygon(a.x + dx * mid, a.y + dy * mid, cell)) {
      s.line(a.x + dx * t0, a.y + dy * t0, a.x + dx * t1, a.y + dy * t1);
    }
  }
}
