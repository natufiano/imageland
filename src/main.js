import p5 from 'p5';
import ml5 from 'ml5';

import {
  makeIsland,
  territoryOf,
  insidePolygon,
  orderByNearest,
  crossesEdge,
} from './functions.js';

const countInput = document.getElementById('image-count');

new p5((s) => {
  //settlements and voronoi
  let settlements = [];

  let island = []; //outline of the land as a list of {x, y} points
  let map;

  s.setup = () => {
    s.createCanvas(842, 595); //A3 landscape ratio

    generate();
    //rebuild the map whenever the number of images changes
    countInput.addEventListener('change', generate);
  };

  function generate() {
    const count = Number(countInput.value) || 0;
    settlements = [];

    //new random island every time; more images = more detailed coastline
    island = makeIsland(s, count);

    //place settlements: pick random points, keep only those inside the island
    while (settlements.length < count) {
      const x = s.random(s.width);
      const y = s.random(s.height);
      if (insidePolygon(x, y, island)) {
        settlements.push({ x, y, colour: s.random(360) }); //colour = hue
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
      for (const sets of settlements) {
        //s.fill(sets.colour, 30, 92); //COLORING THE VORONOI CELLS!!!
        /*
        s.beginShape();
        for (const p of sets.territory) s.vertex(p.x, p.y);
        s.endShape(s.CLOSE);
        */
      }
      s.colorMode(s.RGB, 255);

      //coastline drawn on top so borders don't cover it
      s.fill('#FFFFFF'); //COLOUR OF THE ISLAND
      s.stroke('#4a3b2a');
      s.strokeWeight(3);
      s.beginShape();
      for (const p of island) {
        s.vertex(p.x, p.y);
      }

      s.endShape(s.CLOSE);

      s.fill(0);
      s.noStroke();
      for (const sets of settlements) {
        s.ellipse(sets.x, sets.y, 8, 8);
      }

      for (let i = 1; i < settlements.length; i++) {
        const a = settlements[i - 1];
        const b = settlements[i];
        if (crossesEdge(a, b, island)) continue; //goes over the sea: skip it
        s.stroke(0);
        s.line(a.x, a.y, b.x, b.y);
      }
    });
  }

  s.draw = () => {
    s.shape(map);
  };

  s.keyPressed = () => {
    if (s.key === 's') s.saveSVG(map, 'island.svg');
  };
});
