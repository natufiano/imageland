import p5 from 'p5';
import { analyseAll } from './detection.js';
import { drawSettlements, drawLabels } from './settlements.js';
import { drawRoad } from './roads.js';
import { drawTexture, TEXTURES } from './biomes.js';
import { nameOf, mapNameOf } from './labels.js';

import {
  makeIsland,
  territoryOf,
  insidePolygon,
  orderByNearest,
  crossesEdge,
} from './functions.js';

const generateInput = document.getElementById('generate');

new p5((s) => {
  //settlements and voronoi
  let settlements = [];

  let analysed = [];

  let island = []; //outline of the land as a list of {x, y} points
  let map;
  let mapName = ''; //title of the whole map
  let font;

  s.setup = async () => {
    s.createCanvas(842, 595); //A3 landscape ratio

    font = await s.loadFont('/Alegreya-Regular.ttf');

    analysed = await analyseAll(s, (done, total) =>
      console.log(`${done} / ${total}`),
    );
    (console.log(analysed), console.log(analysed));

    generate(analysed);
    //rebuild the map whenever the number of images changes
    generateInput.addEventListener('click', generate);
  };

  function generate() {
    const count = analysed.length;
    settlements = [];
    mapName = mapNameOf(s, analysed);

    //new random island every time; more images = more detailed coastline
    island = makeIsland(s, count);

    //place settlements: pick random points, keep only those inside the island
    while (settlements.length < count) {
      const x = s.random(s.width);
      const y = s.random(s.height);
      if (insidePolygon(x, y, island)) {
        const image = analysed[settlements.length]; //next image in the list
        settlements.push({
          x,
          y,
          image,
          colour: image.specs.hue,
          name: nameOf(image),
        });
      }
    }

    settlements = orderByNearest(settlements);

    //voronoi: each settlement gets the part of the island closer to it
    //than to any other settlement
    for (const sets of settlements) {
      sets.territory = territoryOf(sets, settlements, island);
    }

    //record everything (land + settlements) so it all ends up in the SVG
    map = s.buildShape(() => {
      s.background('#cfe3ea');

      //territories (the island is fully covered by them)
      s.colorMode(s.HSB, 360, 100, 100);
      s.stroke('#4a3b2a');
      s.strokeWeight(1);
      for (const [i, sets] of settlements.entries()) {
        s.strokeWeight(1);
        s.fill(sets.colour, 10, 200); //cell colour
        s.beginShape();
        s.noStroke();
        for (const p of sets.territory) s.vertex(p.x, p.y);
        s.endShape(s.CLOSE);

        s.strokeWeight(0.5);
        s.stroke(sets.colour, 90, 150); //cell colour
        drawTexture(s, sets.territory, TEXTURES[i % TEXTURES.length]);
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

      for (let i = 1; i < settlements.length; i++) {
        const a = settlements[i - 1];
        const b = settlements[i];
        if (crossesEdge(a, b, island)) continue; //goes over the sea: skip it
        drawRoad(s, a, b);
      }

      //settlements on top of the roads
      drawSettlements(s, settlements);
    });
  }

  s.draw = () => {
    if (!map) return;
    s.shape(map);
    drawLabels(s, settlements, font); //settlement names

    //map title, top left corner
    s.push();
    s.fill('#4a3b2a');
    s.noStroke();
    s.textFont(font);
    s.textSize(32);
    s.textAlign(s.LEFT, s.TOP);
    s.text(mapName, 24, 20);
    s.pop();
  };

  s.keyPressed = () => {
    if (s.key === 's') s.saveSVG(map, 'island.svg');
  };
});
