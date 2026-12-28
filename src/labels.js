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

const DARK = ['murk', 'night'];
const GREY = ['ash', 'stone'];
//endings for the name of the whole map
const LANDS = {
  human: [' Realm', ' Shires', 'land'],
  artificial: [' Dominion', ' Reach', 'mark'],
  biological: [' Wilds', ' Isle', 'wold'],
  none: [' Waste', ' Barrens', ' Expanse'],
};

//colour words that fit an image
function prefixOf(specs) {
  if (specs.brightness < 25) return DARK;
  if (specs.hueStrength < 5) return GREY; // no clear colour
  return HUES[Math.floor(((specs.hue + 30) % 360) / 60)];
}

//the value that appears most often in a list, or null if it is empty
function mostCommon(list) {
  const counts = new Map();
  for (const v of list) counts.set(v, (counts.get(v) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}

//name of the whole map, from what most of the images have in common.
//random: every new island gets a new name
export function mapNameOf(s, images) {
  if (images.length === 0) return 'Terra Incognita';

  const labels = images.map(topLabel);
  const prefix = mostCommon(images.map((image) => prefixOf(image.specs)));
  const root = ROOTS[mostCommon(labels.filter(Boolean))] ?? [''];
  const land = LANDS[mostCommon(labels.map(groupOf)) ?? 'none'];

  const name = s.random(prefix) + s.random(root) + s.random(land);
  return name[0].toUpperCase() + name.slice(1);
}

export function nameOf({ id, specs, detections }) {
  // seeded by file name: same photo = same name
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const pick = (list, shift) => list[(h >>> shift) % list.length];

  const label = topLabel({ detections });
  const prefix = prefixOf(specs);
  const root = ROOTS[label] ?? [''];
  const name =
    pick(prefix, 0) +
    pick(root, 4) +
    pick(SUFFIXES[groupOf(label) ?? 'none'], 8);
  return name[0].toUpperCase() + name.slice(1);
}
