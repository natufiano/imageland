//how each settlement is drawn, based on what ml5 found in its image.
//for now: a test marker per kind of object, to check detection works.

//groups of COCO-SSD labels
const VEHICLES = ['car', 'bus', 'truck', 'bicycle', 'motorcycle', 'boat', 'train', 'airplane'];
const ANIMALS = ['dog', 'cat', 'bird', 'horse', 'sheep', 'cow', 'elephant', 'bear', 'zebra', 'giraffe'];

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
    drawMarker(s, sets.x, sets.y, topLabel(sets.image), sets.colour);
  }
  s.pop();
}

//test marker: a different shape per kind of object, filled with the
//image's average hue. Expects HSB colour mode.
function drawMarker(s, x, y, label, hue) {
  const r = 6;
  s.push();
  s.fill(hue, 70, 80);
  s.stroke(0);
  s.strokeWeight(1);

  if (label === null) {
    //nothing detected → small hollow circle
    s.noFill();
    s.ellipse(x, y, r, r);
  } else if (label === 'person') {
    //triangle
    s.triangle(x, y - r, x - r, y + r, x + r, y + r);
  } else if (VEHICLES.includes(label)) {
    //square
    s.rectMode(s.CENTER);
    s.rect(x, y, r * 2, r * 2);
  } else if (ANIMALS.includes(label)) {
    //cross
    s.stroke(hue, 70, 60);
    s.strokeWeight(3);
    s.line(x - r, y - r, x + r, y + r);
    s.line(x - r, y + r, x + r, y - r);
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
