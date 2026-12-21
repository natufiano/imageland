import p5 from 'p5';

new p5((s) => {
  let map;

  s.setup = () => {
    s.createCanvas(842, 595); //A3 landscape ratio

    map = s.buildShape(
      () => {
        s.background('#cfe3ea');
        s.fill('#e9dcb8');
        s.stroke('#4a3b2a');
        s.strokeWeight(3);
        s.circle(s.width / 2, s.height / 2, 300);
      },
      { draw: true },
    );
  };

  s.keyPressed = () => {
    if (s.key === 's') s.saveSVG(map, 'island.svg');
  };
});
