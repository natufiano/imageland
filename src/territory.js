import { createNoise2D } from 'simplex-noise';
import { polygonArea } from 'd3';

export function generateTerritory(
  n,
  rng,
  {
    areaPerImage = 1,
    roughness = 0.35,
    octaves = 4,
    detail = 0.6,
    steps = 360,
  } = {},
) {
  const noise = createNoise2D(rng); //create a noise object with the random seed
  const target = Math.max(n, 3) * areaPerImage; //territory island
  const r0 = Math.sqrt(target / Math.PI); //radius of the circle
  const f = detail * r0; //frequency (detail), the larger, the more detailed

  let pts = [];
  //loop through the circle
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    let v = 0,
      amp = 1,
      norm = 0;
    //implement fractal noise
    for (let o = 0; o < octaves; o++) {
      const k = f * 2 ** o;
      v += amp * noise(Math.cos(a) * k, Math.sin(a) * k);
      norm += amp;
      amp *= 0.5;
    }
    const r = Math.max(0.3 * r0, r0 * (1 + roughness * (v / norm)));
    pts.push([Math.cos(a) * r, Math.sin(a) * r]);
  }

  //Rescale the area
  const s = Math.sqrt(target / Math.abs(polygonArea(pts)));
  pts = pts.map(([x, y]) => [x * s, y * s]);
  return { polygon: pts, area: target, n };
}
