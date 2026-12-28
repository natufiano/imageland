import { insidePolygon } from './functions.js';

//each texture is a square tile. lines = lists of [x, y] points, from 0 to size
const TILES = {
  waves: {
    size: 20,
    lines: [
      [
        [0, 10],
        [5, 6],
        [10, 10],
        [15, 14],
        [20, 10],
      ],
    ],
  },
  grass: {
    size: 24,
    lines: [
      [
        [6, 16],
        [4, 9],
      ],
      [
        [7, 16],
        [7, 7],
      ],
      [
        [8, 16],
        [10, 9],
      ],
    ],
  },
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
export const TEXTURES = Object.keys(TILES);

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
