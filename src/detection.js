import ml5 from 'ml5';

//results are saved here so ml5 only runs once per image
const CACHE_KEY = 'imageland-analysis-v2';

//the ml5 model, loaded the first time it is needed and then kept
let detector = null;

//identifies a photo: two different photos can both be called IMG_0001.jpg,
//so the name alone is not enough
export function keyOf(file) {
  return `${file.name}|${file.size}|${file.lastModified}`;
}

//analyse the files the user picked: detections + colour specs.
//returns { results, failed }: failed = names of files that couldn't be opened.
//images already in the cache are not detected again, and the model
//is only loaded if at least one image is new.
//onProgress(done, total) is optional, e.g. to show "3 / 12" on screen
export async function analyseAll(s, files, onProgress) {
  const cache = readCache();
  const results = [];
  const failed = [];

  for (const [i, file] of files.entries()) {
    const key = keyOf(file);

    if (!cache[key]) {
      if (!detector) detector = await ml5.objectDetection('cocossd');

      //temporary address for the file: it never leaves the browser
      const url = URL.createObjectURL(file);
      try {
        cache[key] = await analyse(s, detector, url);
        writeCache(cache);
      } catch (err) {
        console.warn('could not open', file.name, err);
        failed.push(file.name);
      } finally {
        URL.revokeObjectURL(url);
      }
    }

    //id = file name, used to pick the settlement's name
    if (cache[key]) results.push({ id: file.name, key, ...cache[key] });
    if (onProgress) onProgress(i + 1, files.length);
  }

  return { results, failed };
}

//detect objects and measure colours of one image.
//returns only plain data (no p5.Image) so it can be saved as JSON
export async function analyse(s, detector, url) {
  const img = await s.loadImage(url);

  let detections = [];
  try {
    const raw = await detector.detect(img.canvas); //still image, run once
    //keep only what is needed; positions are 0–1 so image size doesn't matter
    detections = raw.map((d) => ({
      label: d.label,
      confidence: d.confidence,
      x: d.normalized.x,
      y: d.normalized.y,
      w: d.normalized.width,
      h: d.normalized.height,
    }));
  } catch (err) {
    console.warn('detection failed for', url, err);
  }

  return {
    detections,
    specs: { ...imageSpecs(img), ...detectionSpecs(detections) },
  };
}

//numbers that summarise the detections
export function detectionSpecs(detections) {
  const n = detections.length;
  let conf = 0;
  let area = 0;
  const labels = {}; //label -> how many times it was found
  for (const d of detections) {
    conf += d.confidence;
    area += d.w * d.h;
    labels[d.label] = (labels[d.label] || 0) + 1;
  }
  return {
    objectCount: n,
    confidence: n ? conf / n : 0, //average certainty, 0–1
    coverage: Math.min(area, 1), //how much of the image is "objects", 0–1
    labels,
  };
}

//average colour + shape of an image
//hue: 0–360, saturation/brightness: 0–100, aspect: width / height
export function imageSpecs(img) {
  //work on a small copy: 64px wide is plenty for averages and much faster
  const small = img.get();
  small.resize(64, 0); //0 = keep proportions
  small.loadPixels();

  let sumX = 0,
    sumY = 0; //hue is an angle, so it is averaged as a vector
  let sumS = 0,
    sumB = 0;
  const px = small.pixels; //[r, g, b, a, r, g, b, a, ...]
  const n = px.length / 4;

  for (let i = 0; i < px.length; i += 4) {
    const { h, s, b } = rgbToHsb(px[i], px[i + 1], px[i + 2]);
    sumS += s;
    sumB += b;
    //weight by saturation: greys/whites/blacks have no real hue
    const a = (h * Math.PI) / 180;
    sumX += Math.cos(a) * s;
    sumY += Math.sin(a) * s;
  }

  let hue = (Math.atan2(sumY, sumX) * 180) / Math.PI;
  if (hue < 0) hue += 360;

  return {
    hue, //dominant hue
    hueStrength: Math.hypot(sumX, sumY) / n, //~0 = no clear main colour
    saturation: sumS / n, //0 = greyscale photo, 100 = very vivid
    brightness: sumB / n, //0 = black, 100 = very bright
    aspect: img.width / img.height, //>1 landscape, <1 portrait, 1 square
  };
}

//standard RGB (0–255) → HSB (h 0–360, s/b 0–100)
function rgbToHsb(r, g, b) {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;

  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s: max === 0 ? 0 : (d / max) * 100, b: max * 100 };
}

//---- cache ----

function readCache() {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY)) || {};
  } catch {
    return {};
  }
}

function writeCache(cache) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
  } catch (err) {
    console.warn('cache is full, results not saved', err);
  }
}

//forget all results (e.g. after replacing a photo with one of the same name)
export function clearAnalysis() {
  localStorage.removeItem(CACHE_KEY);
}

//download the results as images.json, to keep them outside the browser
export function downloadAnalysis() {
  const blob = new Blob([JSON.stringify(readCache(), null, 2)], {
    type: 'application/json',
  });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'images.json';
  a.click();
  URL.revokeObjectURL(a.href);
}
