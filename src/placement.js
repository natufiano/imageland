//finds a spot for every settlement's name so that names never overlap.
//boxes are { x, y, w, h } with x, y = top left corner

const GAP = 3; //empty space kept around every name
const STEP = 8; //how much further away each new attempt is, in pixels
const ANGLES = 16; //directions tried at every distance

export function boxesOverlap(a, b, gap = 0) {
  return (
    a.x < b.x + b.w + gap &&
    b.x < a.x + a.w + gap &&
    a.y < b.y + b.h + gap &&
    b.y < a.y + a.h + gap
  );
}

//does the line touch the box? Keeps the part of the line that is inside the
//box's left/right and top/bottom limits, and checks if anything is left
export function lineHitsBox({ x1, y1, x2, y2 }, box) {
  let from = 0;
  let to = 1;
  for (const [start, delta, min, max] of [
    [x1, x2 - x1, box.x, box.x + box.w],
    [y1, y2 - y1, box.y, box.y + box.h],
  ]) {
    if (delta === 0) {
      if (start < min || start > max) return false;
      continue;
    }
    const a = (min - start) / delta;
    const b = (max - start) / delta;
    from = Math.max(from, Math.min(a, b));
    to = Math.min(to, Math.max(a, b));
  }
  return from <= to;
}

//line from the icon to a name that ended up far from it, or null if it is close
function leaderLine(icon, box) {
  const clamp = (v, min, max) => Math.min(Math.max(v, min), max);
  const x1 = icon.x + icon.w / 2;
  const y1 = icon.y + icon.h / 2;
  const x2 = clamp(x1, box.x, box.x + box.w);
  const y2 = clamp(y1, box.y, box.y + box.h);
  if (!boxesOverlap(icon, box) && boxesOverlap(icon, box, 12)) return null;
  //start at the edge of the icon, not in its middle
  const t = Math.min(
    1,
    icon.w / 2 / Math.abs(x2 - x1 || 1e-6),
    icon.h / 2 / Math.abs(y2 - y1 || 1e-6),
  );
  return { x1: x1 + (x2 - x1) * t, y1: y1 + (y2 - y1) * t, x2, y2 };
}

//possible boxes for a name, closest to the icon first
function* spots(icon, w, h) {
  const cx = icon.x + icon.w / 2;
  const cy = icon.y + icon.h / 2;
  const right = icon.x + icon.w + GAP;
  const left = icon.x - w - GAP;
  const above = icon.y - h - GAP;
  const below = icon.y + icon.h + GAP;

  yield { x: right, y: below - GAP - h, w, h };
  yield { x: left, y: below - GAP - h, w, h };
  yield { x: cx - w / 2, y: below, w, h };
  yield { x: cx - w / 2, y: above, w, h };
  yield { x: right, y: above, w, h };
  yield { x: left, y: above, w, h };
  yield { x: right, y: below, w, h };
  yield { x: left, y: below, w, h };

  //then circle around the icon, further and further away
  for (let d = STEP; d < 1000; d += STEP) {
    for (let i = 0; i < ANGLES; i++) {
      const a = (i / ANGLES) * Math.PI * 2;
      const x = cx + Math.cos(a) * ((icon.w + w) / 2 + d) - w / 2;
      const y = cy + Math.sin(a) * ((icon.h + h) / 2 + d) - h / 2;
      yield { x, y, w, h };
    }
  }
}

//items: [{ icon: box, w, h }], w and h = size of the name.
//area: box the names have to stay inside. taken: boxes to keep free (title, compass).
//returns one { box, line } per item, in the same order. line is null when the
//name is next to its icon. An item gets null if there is no room left for it
export function placeLabels(items, area, taken = []) {
  const icons = items.map((item) => item.icon);
  const names = [...taken];
  const lines = [];

  const isInside = (b) =>
    b.x >= area.x &&
    b.y >= area.y &&
    b.x + b.w <= area.x + area.w &&
    b.y + b.h <= area.y + area.h;

  return items.map(({ icon, w, h }) => {
    let spare = null; //free of other names, but on top of an icon or a line

    for (const box of spots(icon, w, h)) {
      if (!isInside(box)) continue;
      if (names.some((other) => boxesOverlap(box, other, GAP))) continue;

      const line = leaderLine(icon, box);
      spare ??= { box, line };
      if (icons.some((other) => boxesOverlap(box, other))) continue;
      if (lines.some((other) => lineHitsBox(other, box))) continue;
      if (line && names.some((other) => lineHitsBox(line, other))) continue;

      spare = { box, line };
      break;
    }

    if (spare) {
      names.push(spare.box);
      if (spare.line) lines.push(spare.line);
    }
    return spare;
  });
}
