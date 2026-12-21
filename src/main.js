import p5 from 'p5';

new p5((s) => {
  //settlements and voronoi
  let settlements = [];
  let count = 8;

  let island = []; //outline of the land as a list of {x, y} points
  let map;

  s.setup = () => {
    s.createCanvas(842, 595); //A3 landscape ratio

    //build the island outline as a polygon.
    island = makeIsland(s.width / 2, s.height / 2, 300, 64);

    //place settlements: pick random points, keep only those inside the island
    while (settlements.length < count) {
      const x = s.random(s.width);
      const y = s.random(s.height);
      if (insidePolygon(x, y, island)) {
        settlements.push({ x, y, colour: s.random(360) }); //colour = hue
      }
    }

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
        s.fill(sets.colour, 30, 92);
        s.beginShape();
        for (const p of sets.territory) s.vertex(p.x, p.y);
        s.endShape(s.CLOSE);
      }
      s.colorMode(s.RGB, 255);

      //coastline drawn on top so borders don't cover it
      s.noFill();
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
    });
  };

  s.draw = () => {
    s.shape(map);
  };

  s.keyPressed = () => {
    if (s.key === 's') s.saveSVG(map, 'island.svg');
  };

  //a circle as a polygon. Replace the radius line to get irregular coastlines
  function makeIsland(cx, cy, r, steps) {
    const pts = [];
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * s.TWO_PI;
      const radius =
        r * s.map(s.noise(s.cos(a) + 1, s.sin(a) + 1), 0, 1, 0.6, 0.9);
      pts.push({ x: cx + s.cos(a) * radius, y: cy + s.sin(a) * radius });
    }
    return pts;
  }

  //voronoi cell of one settlement, already cut to the island shape.
  //start with the whole island, then for every other settlement cut away
  //the half that is closer to that other settlement.
  function territoryOf(site, sites, land) {
    let cell = land;
    for (const other of sites) {
      if (other === site) continue;
      cell = keepCloserHalf(cell, site, other);
      if (cell.length === 0) break;
    }
    return cell;
  }

  //clip a polygon to the side of the perpendicular bisector of a-b that
  //contains a (Sutherland–Hodgman against one straight line)
  function keepCloserHalf(poly, a, b) {
    //side(p) < 0 means p is closer to a than to b
    const nx = b.x - a.x;
    const ny = b.y - a.y;
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    const side = (p) => (p.x - mx) * nx + (p.y - my) * ny;

    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const cur = poly[i];
      const next = poly[(i + 1) % poly.length];
      const dc = side(cur);
      const dn = side(next);

      if (dc <= 0) out.push(cur);
      //edge crosses the bisector: add the crossing point
      if ((dc < 0 && dn > 0) || (dc > 0 && dn < 0)) {
        const t = dc / (dc - dn);
        out.push({
          x: cur.x + (next.x - cur.x) * t,
          y: cur.y + (next.y - cur.y) * t,
        });
      }
    }
    return out;
  }

  //ray-casting point-in-polygon test: works for any closed shape
  function insidePolygon(x, y, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i];
      const b = poly[j];
      if (
        a.y > y !== b.y > y &&
        x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x
      ) {
        inside = !inside;
      }
    }
    return inside;
  }
});
