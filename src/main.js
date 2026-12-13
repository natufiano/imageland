import * as d3 from 'd3';
import { mulberry32 } from './rng.js';
import { generateTerritory } from './territory.js';

// ── Page setup: A3 landscape, all units in millimetres (plotter-friendly) ──
const PAGE = { width: 420, height: 297, margin: 25 };
const PEN = 0.35; // stroke width in mm, a typical fineliner

// ── Input: count the placeholder images (later: entries in features.json) ──
const placeholders = import.meta.glob('./placeholders/*.{jpg,jpeg,png}', {
  eager: true,
  query: '?url',
  import: 'default',
});
const imageCount = Object.keys(placeholders).length;

// ── DOM ──
const nInput = document.querySelector('#n');
const nOut = document.querySelector('#n-out');
const seedInput = document.querySelector('#seed');
const info = document.querySelector('#info');

const svg = d3
  .select('#map')
  .attr('viewBox', `0 0 ${PAGE.width} ${PAGE.height}`)
  .attr('width', `${PAGE.width}mm`) // real size when exported / plotted
  .attr('height', `${PAGE.height}mm`);

// Layers, from bottom to top. Later: terrain, biomes, roads, settlements, labels.
const frameLayer = svg.append('g').attr('id', 'frame');
const coastLayer = svg.append('g').attr('id', 'coast');

frameLayer
  .append('rect')
  .attr('x', PAGE.margin / 2)
  .attr('y', PAGE.margin / 2)
  .attr('width', PAGE.width - PAGE.margin)
  .attr('height', PAGE.height - PAGE.margin)
  .attr('fill', 'none')
  .attr('stroke', 'black')
  .attr('stroke-width', PEN);

const line = d3.line().curve(d3.curveLinearClosed).digits(2);

// ── World units → page millimetres. Returns the scale for a future scale bar. ──
function fitToPage(points) {
  const [x0, x1] = d3.extent(points, (p) => p[0]);
  const [y0, y1] = d3.extent(points, (p) => p[1]);
  const w = PAGE.width - 2 * PAGE.margin;
  const h = PAGE.height - 2 * PAGE.margin;
  const k = Math.min(w / (x1 - x0), h / (y1 - y0)); // mm per world unit
  const ox = PAGE.margin + (w - (x1 - x0) * k) / 2 - x0 * k;
  const oy = PAGE.margin + (h - (y1 - y0) * k) / 2 - y0 * k;
  return { points: points.map(([x, y]) => [x * k + ox, y * k + oy]), scale: k };
}

// ── Generate → fit → draw ──
function render() {
  const n = +nInput.value;
  const seed = +seedInput.value;
  nOut.textContent = n;

  const territory = generateTerritory(n, mulberry32(seed));
  const { points, scale } = fitToPage(territory.polygon);

  coastLayer
    .selectAll('path')
    .data([points])
    .join('path')
    .attr('d', line)
    .attr('fill', 'none') // attributes, not CSS: they survive the export
    .attr('stroke', 'black')
    .attr('stroke-width', PEN)
    .attr('stroke-linejoin', 'round');

  info.textContent =
    `Placeholders found: ${imageCount}\n` +
    `Territory area: ${territory.area} units²\n` +
    `Scale: 1 unit = ${scale.toFixed(1)} mm`;
}

// ── Export the current SVG as a file ──
function downloadSVG() {
  const source = new XMLSerializer().serializeToString(svg.node());
  const blob = new Blob([source], { type: 'image/svg+xml' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `imageland_n${nInput.value}_s${seedInput.value}.svg`;
  a.click();
  URL.revokeObjectURL(a.href);
}

// ── Wiring ──
nInput.value = Math.max(1, imageCount);
nInput.addEventListener('input', render);
seedInput.addEventListener('input', render);
document.querySelector('#reseed').onclick = () => {
  seedInput.value = Math.floor(Math.random() * 1e6); // the only Math.random: choosing a seed
  render();
};
document.querySelector('#reset').onclick = () => {
  nInput.value = Math.max(1, imageCount);
  render();
};
document.querySelector('#download').onclick = downloadSVG;

render();
