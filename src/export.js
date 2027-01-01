import { compassSVG } from './compass.js';

//the map as SVG text, names included.
//names are saved as outlines, so they look the same on computers
//that don't have the font
function buildSVG(s, map, { font, title, settlements }) {
  const lines = settlements
    .filter((sets) => sets.label?.line)
    .map(({ label: { line } }) => {
      const [x1, y1, x2, y2] = [line.x1, line.y1, line.x2, line.y2].map(round);
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#4a3b2a" stroke-width="0.5"/>`;
    });
  const names = settlements
    .filter((sets) => sets.label)
    .map((sets) => outline(s, font, sets.label));

  const labels = `<g id="labels">${lines.join('')}${names.join('')}${outline(s, font, title)}</g>`;
  return s
    .getSVG(map)
    .replace(/<\/svg>\s*$/, `${compassSVG(s)}${labels}</svg>`);
}

export function exportSVG(s, map, parts) {
  const svg = buildSVG(s, map, parts);
  download(new Blob([svg], { type: 'image/svg+xml' }), parts.title, 'svg');
}

//same drawing as the SVG, still made of vectors, on an A4 landscape page
export async function exportPDF(s, map, parts) {
  const svg = buildSVG(s, map, parts);
  const { width, height } = s;

  //only loaded when needed: these libraries are large
  const [{ jsPDF }, { svg2pdf }] = await Promise.all([
    import('jspdf'),
    import('svg2pdf.js'),
  ]);
  const pdf = new jsPDF({
    orientation: 'landscape',
    unit: 'pt', //842 x 595 points = A4
    format: [width, height],
  });
  const element = new DOMParser().parseFromString(
    svg,
    'image/svg+xml',
  ).documentElement;
  await svg2pdf(element, pdf, { x: 0, y: 0, width, height });
  download(pdf.output('blob'), parts.title, 'pdf');
}

//save a file, named after the map
function download(blob, title, extension) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `${title.text.toLowerCase().replaceAll(' ', '-')}.${extension}`;
  link.click();
  //later, so the browser has time to start the download
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

//one text as an SVG path
function outline(s, font, { text, x, y, size, colour }) {
  s.push();
  s.textFont(font);
  s.textSize(size);
  s.textAlign(s.LEFT, s.BASELINE);
  const d = font
    .textToPaths(text, x, y)
    .map(([type, ...numbers]) => type + numbers.map(round).join(' '))
    .join('');
  s.pop();
  return `<path d="${d}" fill="${colour}"/>`;
}

function round(n) {
  return Math.round(n * 100) / 100;
}
