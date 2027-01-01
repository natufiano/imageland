import p5 from 'p5';
import { analyseAll, keyOf } from './detection.js';
import {
  drawSettlements,
  drawLabels,
  drawText,
  iconBox,
} from './settlements.js';
import { placeLabels, boxesOverlap, lineHitsBox } from './placement.js';
import { exportSVG, exportPDF } from './export.js';
import { loadCompass, compassBox, drawCompass } from './compass.js';
import { drawRoad } from './roads.js';
import {
  drawTexture,
  drawTrees,
  drawPlains,
  drawSea,
  landColour,
  TEXTURES,
} from './biomes.js';
import { nameOf, mapNameOf } from './labels.js';

import {
  makeIsland,
  territoryOf,
  insidePolygon,
  orderByNearest,
  crossesEdge,
} from './functions.js';

const generateButton = document.getElementById('generate');
const filesInput = document.getElementById('files');
const folderInput = document.getElementById('folder');
const statusTexts = document.querySelectorAll('.status');
const svgButton = document.getElementById('export-svg');
const pdfButton = document.getElementById('export-pdf');
const restartButton = document.getElementById('restart');
const settlementList = document.getElementById('settlements');

function setStatus(text) {
  for (const el of statusTexts) el.textContent = text;
}

//no clicking while images are being analysed
function setBusy(busy) {
  //looked up every time, because the list of settlements changes
  const buttons = document.querySelectorAll('button');
  for (const button of buttons) button.disabled = busy;
}

new p5((s) => {
  //settlements and voronoi
  let settlements = [];

  let analysed = [];

  let island = []; //outline of the land as a list of {x, y} points
  let map;
  let title; //name of the whole map: { text, x, y, size, colour }
  let font;
  let highlighted = null; //settlement pointed at in the list

  s.setup = async () => {
    s.createCanvas(842, 595); //A3 landscape ratio

    font = await s.loadFont(`${import.meta.env.BASE_URL}Alegreya-Regular.ttf`);
    await loadCompass();

    //no map yet: it is created when the user picks the first images
    for (const button of document.querySelectorAll('[data-opens]')) {
      const input = document.getElementById(button.dataset.opens);
      button.addEventListener('click', () => input.click());
    }
    for (const input of [filesInput, folderInput]) {
      input.addEventListener('change', () => {
        const files = [...input.files];
        input.value = ''; //so the same files can be picked again
        addImages(files);
      });
    }
    generateButton.addEventListener('click', generate);
    svgButton.addEventListener('click', () =>
      exportSVG(s, map, { font, title, settlements }),
    );
    pdfButton.addEventListener('click', async () => {
      setBusy(true);
      setStatus('Creating the PDF…');
      try {
        await exportPDF(s, map, { font, title, settlements });
        setStatus('');
      } catch (err) {
        console.error(err);
        setStatus('The PDF could not be created. Try again.');
      } finally {
        setBusy(false);
      }
    });
    restartButton.addEventListener('click', restart);
    setBusy(false);
  };

  //analyse the picked files, add them to the ones already on the map
  //and rebuild it
  async function addImages(files) {
    //a folder can contain anything: keep only images that are not there yet
    const images = files.filter((file) => file.type.startsWith('image/'));
    const used = new Set(analysed.map((image) => image.key));
    const added = images.filter((file) => !used.has(keyOf(file)));

    if (added.length === 0) {
      setStatus(
        images.length === 0
          ? 'No images found there.'
          : 'Those images are already on the map.',
      );
      return;
    }

    setBusy(true);
    setStatus('Reading images…');
    try {
      const { results, failed } = await analyseAll(s, added, (done, total) =>
        setStatus(`Reading images: ${done} / ${total}`),
      );

      if (results.length > 0) {
        //name and thumbnail address of each new image
        const fileOf = new Map(added.map((file) => [keyOf(file), file]));
        //names are chosen here, once, so they stay the same on every new land
        const usedNames = new Set(analysed.map((image) => image.name));
        for (const image of results) {
          image.name = nameOf(image, usedNames);
          usedNames.add(image.name);
          image.url = URL.createObjectURL(fileOf.get(image.key));
        }
        analysed = [...analysed, ...results];
        generate();
        document.body.classList.add('has-map'); //swaps the prompt for the map
      }
      setStatus(
        failed.length > 0 ? `Could not open: ${failed.join(', ')}` : '',
      );
    } catch (err) {
      console.error(err);
      setStatus('Something went wrong while reading the images. Try again.');
    } finally {
      setBusy(false);
    }
  }

  //remove one settlement and its image. The island and the other
  //settlements stay where they are
  function removeSettlement(sets) {
    URL.revokeObjectURL(sets.image.url);
    analysed = analysed.filter((image) => image !== sets.image);
    settlements = settlements.filter((other) => other !== sets);
    setStatus('');

    if (settlements.length === 0) restart();
    else buildMap();
  }

  //forget every image and go back to the upload prompt
  function restart() {
    for (const image of analysed) URL.revokeObjectURL(image.url);
    analysed = [];
    settlements = [];
    island = [];
    map = undefined;
    title = undefined;
    listSettlements();
    setStatus('');
    document.body.classList.remove('has-map');
  }

  //the list in the sidebar: which image each settlement comes from
  function listSettlements() {
    highlighted = null;
    settlementList.replaceChildren(
      ...settlements.map((sets) => {
        const item = document.createElement('li');

        const photo = document.createElement('img');
        photo.src = sets.image.url;
        photo.alt = '';
        photo.loading = 'lazy';

        const text = document.createElement('div');
        const name = document.createElement('p');
        name.textContent = sets.name;
        const file = document.createElement('p');
        file.className = 'file-name';
        file.textContent = sets.image.id;
        file.title = sets.image.id;
        text.append(name, file);

        const remove = document.createElement('button');
        remove.type = 'button';
        remove.textContent = 'Remove';
        remove.setAttribute('aria-label', `Remove ${sets.name}`);
        remove.addEventListener('click', () => removeSettlement(sets));

        //circle the settlement on the map while pointing at it here
        const show = () => (highlighted = sets);
        const hide = () => (highlighted = null);
        item.addEventListener('mouseenter', show);
        item.addEventListener('mouseleave', hide);
        item.addEventListener('focusin', show);
        item.addEventListener('focusout', hide);

        item.append(photo, text, remove);
        return item;
      }),
    );
  }

  function generate() {
    const count = analysed.length;
    settlements = [];
    title = {
      text: mapNameOf(s, analysed),
      x: 24,
      y: 46,
      size: 32,
      colour: '#4a3b2a',
    };

    //new random island every time; more images = more detailed coastline
    island = makeIsland(s, count);

    //place settlements: pick random points, keep only those inside the island
    while (settlements.length < count) {
      const x = s.random(s.width);
      const y = s.random(s.height);
      if (insidePolygon(x, y, island)) {
        const image = analysed[settlements.length]; //next image in the list
        //keep the compass corner free
        if (boxesOverlap(iconBox({ x, y, image }), compassBox(s))) continue;
        settlements.push({
          x,
          y,
          image,
          colour: image.specs.hue,
          name: image.name,
          texture: TEXTURES[settlements.length % TEXTURES.length],
        });
      }
    }

    buildMap();
  }

  //territories, roads and drawing for the current island and settlements
  function buildMap() {
    settlements = orderByNearest(settlements);

    //voronoi: each settlement gets the part of the island closer to it
    //than to any other settlement
    for (const sets of settlements) {
      sets.territory = territoryOf(sets, settlements, island);
    }

    //roads between neighbours, except the ones that go over the sea
    const roads = [];
    for (let i = 1; i < settlements.length; i++) {
      const a = settlements[i - 1];
      const b = settlements[i];
      if (!crossesEdge(a, b, island)) roads.push([a, b]);
    }

    //no trees, grass or waves under the drawings and names, so they stay readable
    const taken = [compassBox(s), ...layOutLabels()];
    const isFree = (box) => {
      //4 = half the width of a road
      const wide = { x: box.x - 4, y: box.y - 4, w: box.w + 8, h: box.h + 8 };
      return (
        !taken.some((other) => boxesOverlap(box, other, 2)) &&
        !roads.some(([a, b]) =>
          lineHitsBox({ x1: a.x, y1: a.y, x2: b.x, y2: b.y }, wide),
        )
      );
    };

    //record everything (land + settlements) so it all ends up in the SVG
    map = s.buildShape(() => {
      s.background('#cfe3ea');
      drawSea(s, island, isFree);

      //territories (the island is fully covered by them)
      s.colorMode(s.HSB, 360, 100, 100);
      s.stroke('#4a3b2a');
      s.strokeWeight(1);
      for (const sets of settlements) {
        s.strokeWeight(1);
        s.fill(...landColour(sets.texture, sets.colour)); //cell colour
        s.beginShape();
        s.noStroke();
        for (const p of sets.territory) s.vertex(p.x, p.y);
        s.endShape(s.CLOSE);

        if (sets.texture === 'trees') {
          drawTrees(s, sets.territory, sets, isFree);
          continue;
        }
        if (sets.texture === 'plains') {
          drawPlains(s, sets.territory, sets, isFree);
          continue;
        }
        s.strokeWeight(0.5);
        s.stroke(sets.colour, 90, 150); //cell colour
        drawTexture(s, sets.territory, sets.texture);
      }
      s.colorMode(s.RGB, 255);

      //coastline drawn on top so borders don't cover it
      //s.fill('#FFFFFF'); //COLOUR OF THE ISLAND
      s.noFill();
      s.stroke('#4a3b2a');
      s.strokeWeight(3);
      s.noStroke();
      s.beginShape();
      for (const p of island) {
        s.vertex(p.x, p.y);
      }

      s.endShape(s.CLOSE);

      for (const [a, b] of roads) drawRoad(s, a, b);

      //settlements on top of the roads
      drawSettlements(s, settlements);
    });

    listSettlements();
  }

  //choose where each settlement's name goes, so that none of them overlap.
  //returns the boxes taken by the icons, the names and the title
  function layOutLabels() {
    const size = 12;
    const ascent = 10; //from the top of the letters to the baseline
    const height = 14;

    s.push();
    s.textFont(font);
    s.textSize(size);
    const items = settlements.map((sets) => ({
      icon: iconBox(sets),
      w: s.textWidth(sets.name),
      h: height,
    }));
    s.textSize(title.size);
    const titleBox = {
      x: title.x,
      y: title.y - 28,
      w: s.textWidth(title.text),
      h: 38,
    };
    s.pop();

    const area = { x: 4, y: 4, w: s.width - 8, h: s.height - 8 };
    const places = placeLabels(items, area, [titleBox, compassBox(s)]);
    for (const [i, sets] of settlements.entries()) {
      const place = places[i];
      sets.label = place && {
        text: sets.name,
        x: place.box.x,
        y: place.box.y + ascent,
        size,
        colour: '#000000',
        line: place.line,
      };
    }
    return [
      titleBox,
      ...items.map((item) => item.icon),
      ...places.filter(Boolean).map((place) => place.box),
    ];
  }

  s.draw = () => {
    if (!map) return;
    s.shape(map);
    drawCompass(s);
    drawLabels(s, settlements, font); //settlement names

    if (highlighted) {
      s.push();
      s.noFill();
      s.stroke('#4a3b2a');
      s.strokeWeight(2);
      s.circle(highlighted.x, highlighted.y - 10, 60);
      s.pop();
    }

    drawText(s, font, title);
  };
});
