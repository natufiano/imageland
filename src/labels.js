import { topLabel, groupOf } from './settlements.js';

const ROOTS = {
  person: ['folk', 'kin'],
  car: ['wheel', 'axle'],

  //animals
  bird: ['wing', 'wren', 'rook'],
  cat: ['mouser', 'whisker', 'purr'],
  dog: ['hound', 'whelp', 'bark'],
  horse: ['mare', 'colt', 'hoof'],
  sheep: ['lamb', 'fleece', 'wool'],
  cow: ['ox', 'calf', 'horn'],
  elephant: ['tusk', 'trunk', 'ivory'],
  bear: ['bruin', 'claw', 'cub'],
  zebra: ['stripe', 'dazzle', 'mane'],
  giraffe: ['longneck', 'dapple', 'tallow'],

  //plants
  'potted plant': ['leaf', 'root', 'clay'],

  //food
  banana: ['peel', 'bunch', 'crescent'],
  apple: ['pip', 'orchard', 'cider'],
  sandwich: ['crust', 'loaf', 'butter'],
  orange: ['zest', 'grove', 'rind'],
  broccoli: ['floret', 'sprout', 'stalk'],
  carrot: ['taper', 'furrow', 'burrow'],
  'hot dog': ['mustard', 'bun', 'link'],
  pizza: ['oven', 'slice', 'basil'],
  donut: ['ring', 'glaze', 'sugar'],
  cake: ['crumb', 'candle', 'honey'],
};
const SUFFIXES = {
  human: ['ton', 'bury', 'ham'],
  artificial: ['minster', 'kirk', 'stow'],
  biological: ['keep', 'watch', 'hold'],
  none: ['moor', 'fell', 'end'],
};
const HUES = [
  ['ember', 'rust'],
  ['gold', 'barley'],
  ['fern', 'moss'],
  ['mere', 'frost'],
  ['blue', 'rain'],
  ['heather', 'plum'],
];

export function nameOf({ id, specs, detections }) {
  // seeded by file name: same photo = same name
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const pick = (list, shift) => list[(h >>> shift) % list.length];

  const label = topLabel({ detections });
  const prefix =
    specs.brightness < 25
      ? ['murk', 'night']
      : specs.hueStrength < 5
        ? ['ash', 'stone'] // no clear colour
        : HUES[Math.floor(((specs.hue + 30) % 360) / 60)];
  const root = ROOTS[label] ?? [''];
  const name =
    pick(prefix, 0) +
    pick(root, 4) +
    pick(SUFFIXES[groupOf(label) ?? 'none'], 8);
  return name[0].toUpperCase() + name.slice(1);
}
