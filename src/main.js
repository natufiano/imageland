import p5 from 'p5';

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
    island = makeIsland(count);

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

  //irregular island outline. Every call is a new random shape, and the
  //higher the image count the more vertices and noise octaves it gets,
  //so the coastline becomes more jagged and detailed.
  function makeIsland(count) {
    //0..1, log scale so the detail keeps growing without exploding
    const detail = s.constrain(Math.log10(count + 1) / 3, 0, 1);

    const steps = s.floor(48 + detail * 900); //vertices on the coastline
    const octaves = 2 + s.round(detail * 6); //layers of noise (fine detail)
    const roughness = 0.45 + detail * 0.15; //how strong the small layers are
    s.noiseSeed(s.random(100000));
    s.noiseDetail(octaves, roughness);

    //random sample position in noise space so each island is different
    const ox = s.random(1000);
    const oy = s.random(1000);
    const freq = s.random(1.2, 2.2);

    //a few random bulges / peninsulas pushing out from one side
    const bulges = [];
    const nBulges = s.floor(s.random(2, 5));
    for (let i = 0; i < nBulges; i++) {
      bulges.push({
        angle: s.random(s.TWO_PI),
        width: s.random(0.25, 0.8), //in radians
        strength: s.random(-0.25, 0.55), //negative = bay
      });
    }

    //uneven stretch + rotation so it is not centred/symmetric
    const stretchX = s.random(0.9, 1.4);
    const stretchY = s.random(0.6, 1.0);
    const rot = s.random(s.TWO_PI);

    const pts = [];
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * s.TWO_PI;

      let r = s.noise(ox + s.cos(a) * freq, oy + s.sin(a) * freq);
      r = s.map(r, 0.2, 0.8, 0.45, 1.15);

      for (const b of bulges) {
        //shortest angular distance, so bulges wrap around 0/TWO_PI
        const d = Math.atan2(s.sin(a - b.angle), s.cos(a - b.angle));
        r += b.strength * Math.exp(-(d * d) / (2 * b.width * b.width));
      }
      r = Math.max(r, 0.15);

      const x = s.cos(a) * r * stretchX;
      const y = s.sin(a) * r * stretchY;
      pts.push({
        x: x * s.cos(rot) - y * s.sin(rot),
        y: x * s.sin(rot) + y * s.cos(rot),
      });
    }

    s.noiseDetail(4, 0.5); //restore p5 defaults
    return fitToCanvas(pts, 30);
  }

  //scale and move the points so the shape fills the canvas (minus a margin)
  function fitToCanvas(pts, margin) {
    let minX = Infinity,
      minY = Infinity,
      maxX = -Infinity,
      maxY = -Infinity;
    for (const p of pts) {
      minX = Math.min(minX, p.x);
      minY = Math.min(minY, p.y);
      maxX = Math.max(maxX, p.x);
      maxY = Math.max(maxY, p.y);
    }
    const scale = Math.min(
      (s.width - margin * 2) / (maxX - minX),
      (s.height - margin * 2) / (maxY - minY),
    );
    //centre the bounding box
    const offX = (s.width - (maxX - minX) * scale) / 2 - minX * scale;
    const offY = (s.height - (maxY - minY) * scale) / 2 - minY * scale;
    return pts.map((p) => ({ x: p.x * scale + offX, y: p.y * scale + offY }));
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

  //reorder so each settlement is followed by the closest unused one
  function orderByNearest(pts) {
    if (pts.length === 0) return pts;
    const remaining = pts.slice(1);
    const ordered = [pts[0]];
    while (remaining.length > 0) {
      const last = ordered[ordered.length - 1];
      let best = 0;
      let bestD = Infinity;
      for (let k = 0; k < remaining.length; k++) {
        const d =
          (remaining[k].x - last.x) ** 2 + (remaining[k].y - last.y) ** 2;
        if (d < bestD) {
          bestD = d;
          best = k;
        }
      }
      ordered.push(remaining.splice(best, 1)[0]);
    }
    return ordered;
  }

  //true if the segment a-b crosses any edge of the polygon
  function crossesEdge(a, b, poly) {
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      if (segmentsIntersect(a, b, poly[j], poly[i])) return true;
    }
    return false;
  }

  //do segments p1-p2 and p3-p4 cross each other?
  function segmentsIntersect(p1, p2, p3, p4) {
    const cross = (o, p, q) =>
      (p.x - o.x) * (q.y - o.y) - (p.y - o.y) * (q.x - o.x);
    const d1 = cross(p3, p4, p1);
    const d2 = cross(p3, p4, p2);
    const d3 = cross(p1, p2, p3);
    const d4 = cross(p1, p2, p4);
    return d1 > 0 !== d2 > 0 && d3 > 0 !== d4 > 0;
  }
});
