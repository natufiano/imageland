//roads: a tile of stones, traced from path.svg, repeated between two points.

//every stone of the tile, in SVG units: centre (cx, cy) and radii (rx, ry).
//the road runs along the y axis of the drawing
const STONES = [
  { cx: 66.5, cy: 17.5, rx: 17, ry: 17 },
  { cx: 34.5, cy: 44, rx: 7.5, ry: 9 },
  { cx: 15.5, cy: 78.5, rx: 15.5, ry: 16.5 },
  { cx: 66.5, cy: 87, rx: 17.5, ry: 23 },
  { cx: 27, cy: 129, rx: 15, ry: 25 },
  { cx: 81, cy: 132.5, rx: 8, ry: 11.5 },
  { cx: 58, cy: 174, rx: 12, ry: 20 },
  { cx: 17.5, cy: 204.5, rx: 17.5, ry: 30.5 },
  { cx: 73, cy: 227.5, rx: 13, ry: 19.5 },
];
const TILE_WIDTH = 89;
const TILE_LENGTH = 250; //247 in the SVG + a small gap before the next tile

//road from a to b ({x, y} points). width: in pixels
export function drawRoad(s, a, b, { width = 8 } = {}) {
  const k = width / TILE_WIDTH; //SVG units → pixels
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  if (length === 0) return;

  //direction of the road (1 pixel long)
  const dx = (b.x - a.x) / length;
  const dy = (b.y - a.y) / length;

  //along = distance from a, side = distance from the middle of the road
  const point = (along, side) =>
    s.vertex(a.x + dx * along - dy * side, a.y + dy * along + dx * side);

  s.push();
  s.noFill();
  s.stroke(161, 93, 10, 150);
  s.strokeWeight(0.5);

  //repeat the tile until the road is covered
  for (let start = 0; start < length; start += TILE_LENGTH * k) {
    for (const { cx, cy, rx, ry } of STONES) {
      const along = start + cy * k;
      if (along + ry * k > length) continue; //would go past b: skip it
      const side = (cx - TILE_WIDTH / 2) * k;

      //one stone: an ellipse turned to follow the road
      s.beginShape();
      const steps = 20;
      for (let i = 0; i < steps; i++) {
        const t = (i / steps) * Math.PI * 2;
        point(along + Math.sin(t) * ry * k, side + Math.cos(t) * rx * k);
      }
      s.endShape(s.CLOSE);
    }
  }
  s.pop();
}
