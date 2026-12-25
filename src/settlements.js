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
    } else {
      drawMarker(s, sets.x, sets.y, group, sets.colour);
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

//test marker: a different shape per kind of object, filled with the
//image's average hue. Expects HSB colour mode.
function drawMarker(s, x, y, group, hue) {
  const r = 6;
  s.push();
  s.fill(hue, 70, 80);
  s.stroke(0);
  s.strokeWeight(1);

  if (group === null) {
    //triangle
    s.triangle(x, y - r, x - r, y + r, x + r, y + r);
  } else if (group == 'human') {
    //square
    s.rectMode(s.CENTER);
    s.rect(x, y, r * 2, r * 2);
  } else {
    //anything else → diamond
    s.quad(x, y - r, x + r, y, x, y + r, x - r, y);
  }
  s.pop();
}

//debug: write each settlement's image id + labels next to it.
//call in draw(), after s.shape(map): it is not part of the SVG
export function drawLabels(s, settlements) {
  s.push();
  s.fill(0);
  s.noStroke();
  s.textSize(10);
  for (const sets of settlements) {
    const labels = Object.keys(sets.image.specs.labels).join(', ') || '—';
    s.text(`${sets.image.id.slice(0, 8)}: ${labels}`, sets.x + 10, sets.y + 4);
  }
  s.pop();
}
