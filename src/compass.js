//the compass in the bottom right corner of the map, drawn from
//public/compass.svg

const SIZE = 0.16; //height of the compass / height of the map
const MARGIN = 20; //distance to the edges of the map

let drawing; //{ width, height, paths }, filled in by loadCompass

//call once, before anything else here
export async function loadCompass() {
  const response = await fetch(`${import.meta.env.BASE_URL}compass.svg`);
  if (!response.ok) throw new Error('compass.svg could not be loaded');
  const svg = new DOMParser().parseFromString(
    await response.text(),
    'image/svg+xml',
  ).documentElement;

  drawing = {
    width: Number(svg.getAttribute('width')),
    height: Number(svg.getAttribute('height')),
    paths: [...svg.querySelectorAll('path')].map((path) => ({
      d: path.getAttribute('d'),
      fill: path.getAttribute('fill'),
      shape: new Path2D(path.getAttribute('d')),
    })),
  };
}

//space taken by the compass, as { x, y, w, h } from the top left
export function compassBox(s) {
  const h = s.height * SIZE;
  const w = (h * drawing.width) / drawing.height;
  return { x: s.width - w - MARGIN, y: s.height - h - MARGIN, w, h };
}

export function drawCompass(s) {
  const { x, y, h } = compassBox(s);
  const k = h / drawing.height; //SVG units → pixels
  const ctx = s.drawingContext;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  for (const { shape, fill } of drawing.paths) {
    ctx.fillStyle = fill;
    ctx.fill(shape);
  }
  ctx.restore();
}

//the same drawing as SVG text, for the exported files
export function compassSVG(s) {
  const { x, y, h } = compassBox(s);
  const k = h / drawing.height;
  const shapes = drawing.paths.map(
    ({ d, fill }) => `<path d="${d}" fill="${fill}"/>`,
  );
  return `<g id="compass" transform="translate(${x} ${y}) scale(${k})">${shapes.join('')}</g>`;
}
