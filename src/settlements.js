//how each settlement is drawn, based on what ml5 found in its image.
//for now: a test marker per kind of object, to check detection works.

//groups of COCO-SSD labels
const ANIMALS = [
  'bird',
  'cat',
  'dog',
  'horse',
  'sheep',
  'cow',
  'elephant',
  'bear',
  'zebra',
  'giraffe',
];
const PLANTS = ['potted plant'];
const FOOD = [
  'banana',
  'apple',
  'sandwich',
  'orange',
  'broccoli',
  'carrot',
  'hot dog',
  'pizza',
  'donut',
  'cake',
];

const BIOLOGICAL = [...ANIMALS, ...PLANTS, ...FOOD];

//COCO-SSD label → 'human', 'biological', 'artificial', or null if nothing was found
export function groupOf(label) {
  if (label === null) return null;
  if (label === 'person') return 'human';
  if (BIOLOGICAL.includes(label)) return 'biological';
  return 'artificial';
}

//the label ml5 is most sure about, or null if nothing was found
export function topLabel(image) {
  let best = null;
  for (const d of image.detections) {
    if (!best || d.confidence > best.confidence) best = d;
  }
  return best ? best.label : null;
}

//draw every settlement (call inside buildShape so it ends up in the SVG)
export function drawSettlements(s, settlements) {
  s.push();
  s.colorMode(s.HSB, 360, 100, 100);
  for (const sets of settlements) {
    const label = topLabel(sets.image);
    const group = groupOf(label);
    if (group === 'biological') {
      drawTower(s, sets.x, sets.y, {
        hue: sets.colour,
        height: towerHeight(label),
      });
    } else if (group === 'human') {
      drawCity(s, sets.x, sets.y, { hue: sets.colour });
    } else if (group === 'artificial') {
      drawChurch(s, sets.x, sets.y, { hue: sets.colour });
    } else {
      drawMarker(s, sets.x, sets.y, sets.colour); //nothing detected
    }
  }
  s.pop();
}

//tower height per kind of biological label: animals < plants < food.
//in the units of tower.svg, where the original drawing is 294 high
function towerHeight(label) {
  if (ANIMALS.includes(label)) return 200;
  if (PLANTS.includes(label)) return 250;
  return 300; //food
}

export function drawTower(s, x, y, { hue, height = 294, width = 16 }) {
  const k = width / 165; //SVG units → pixels
  //SVG point → canvas point
  const point = (px, py) =>
    s.vertex(x + (px - 82.5) * k, y + (py - height) * k);

  s.push();
  s.fill(hue, 70, 80);
  s.noStroke();
  //s.stroke(0);
  //s.strokeWeight(1);
  s.beginShape();

  //battlements, then down the wall
  point(0, 0);
  point(36, 0);
  point(36, 27);
  point(64, 27);
  point(64, 0);
  point(101, 0);
  point(101, 27);
  point(129, 27);
  point(129, 0);
  point(165, 0);
  point(165, height);
  point(0, height);

  //window: a hole with a round top (centre 82, 122, radius 17)
  s.beginContour();
  const steps = 12;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI;
    point(82 + Math.cos(a) * 17, 115 - Math.sin(a) * 17);
  }
  point(65, 165);
  point(99, 165);
  s.endContour(s.CLOSE);

  s.endShape(s.CLOSE);
  s.pop();
}

export function drawCity(s, x, y, { hue, width = 40 }) {
  const k = width / 445; //SVG units → pixels

  s.push();
  s.fill(hue, 70, 80);
  s.noStroke();

  //left edge of each house, in SVG units
  for (const left of [0, 153, 306]) {
    //SVG point → canvas point
    const point = (px, py) =>
      s.vertex(x + (left + px - 222.5) * k, y + (py - 222) * k);

    s.beginShape();
    //roof and right wall
    point(0, 92);
    point(69.5, 0);
    point(139, 92);
    point(139, 222);
    //door: an opening with a round top (centre 70, 170, radius 16)
    point(86, 222);
    const steps = 12;
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI;
      point(70 + Math.cos(a) * 16, 170 - Math.sin(a) * 16);
    }
    point(54, 222);
    //back to the left wall
    point(0, 222);
    s.endShape(s.CLOSE);
  }
  s.pop();
}

export function drawChurch(s, x, y, { hue, width = 36 }) {
  const k = width / 457; //SVG units → pixels
  //SVG point → canvas point (the base goes from 27 to 457, middle = 242)
  const point = (px, py) => s.vertex(x + (px - 242) * k, y + (py - 452) * k);
  const steps = 12; //points per curve

  //SVG curve → points. a, d = ends, b, c = handles, each [x, y]
  const curve = (a, b, c, d) => {
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      point(
        s.bezierPoint(a[0], b[0], c[0], d[0], t),
        s.bezierPoint(a[1], b[1], c[1], d[1], t),
      );
    }
  };

  s.push();
  s.fill(hue, 70, 80);
  s.noStroke();
  s.beginShape();

  //bell tower roof, then the nave on the right
  point(0, 189);
  point(36, 132);
  point(93, 0);
  point(150, 132);
  point(185, 189);
  point(159, 189);
  point(159, 301);
  point(457, 301);
  point(457, 452);

  //door: a large pointed arch, open at the bottom
  point(392.9, 452);
  curve([392.9, 440.8], [392.9, 388.5], [354.9, 345], [305, 336.5]);
  curve([305, 336.5], [257.1, 344.6], [220.5, 386.4], [220.5, 436.6]);
  point(220.5, 452);

  //back up the left wall
  point(27, 452);
  point(27, 189);

  //window: a hole with a round top (centre 92.5, 251.5, radius 14.5)
  s.beginContour();
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI;
    point(92.5 + Math.cos(a) * 14.5, 251.5 - Math.sin(a) * 14.5);
  }
  point(78, 289);
  point(107, 289);
  s.endContour(s.CLOSE);

  s.endShape(s.CLOSE);
  s.pop();
}

//test marker for images where nothing was detected: a triangle filled
//with the image's average hue. Expects HSB colour mode.
function drawMarker(s, x, y, hue) {
  const r = 6;
  s.push();
  s.fill(hue, 70, 80);
  s.stroke(0);
  s.strokeWeight(1);

  s.triangle(x, y - r, x - r, y + r, x + r, y + r);
  s.pop();
}

//space taken by a settlement's drawing, as { x, y, w, h } from the top left
export function iconBox({ x, y, image }) {
  const label = topLabel(image);
  const group = groupOf(label);
  if (group === 'human') return { x: x - 20, y: y - 20, w: 40, h: 20 };
  if (group === 'artificial') return { x: x - 19, y: y - 36, w: 36, h: 36 };
  if (group === 'biological') {
    const h = (towerHeight(label) * 16) / 165;
    return { x: x - 8, y: y - h, w: 16, h };
  }
  return { x: x - 6, y: y - 6, w: 12, h: 12 };
}

//write a text: { text, x, y, size, colour }, y = baseline
export function drawText(s, font, { text, x, y, size, colour }) {
  s.push();
  s.fill(colour);
  s.noStroke();
  s.textFont(font);
  s.textSize(size);
  s.textAlign(s.LEFT, s.BASELINE);
  s.text(text, x, y);
  s.pop();
}

//write each settlement's name, with a thin line to it if it is far away
export function drawLabels(s, settlements, font) {
  s.push();
  s.stroke('#4a3b2a');
  s.strokeWeight(0.5);
  for (const { label } of settlements) {
    if (label?.line) {
      s.line(label.line.x1, label.line.y1, label.line.x2, label.line.y2);
    }
  }
  s.pop();
  for (const { label } of settlements) {
    if (label) drawText(s, font, label);
  }
}
