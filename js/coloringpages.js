// coloringpages.js – the coloring pages (värityskuvat) of the drawing house.
// Each page is a black line drawing on a see-through canvas.
// The drawing house puts it on top of the paper, so the colors go under the lines.
// The pictures are made with simple shapes, the same way as everything else in the game.
// The paper is 224 × 126 game units.
window.MP = window.MP || {};

(function () {
  const MP = window.MP;
  const PI = Math.PI;

  // ---------- little helpers for drawing lines ----------
  // Every helper uses the canvas `c` that is being drawn on right now.
  let c = null;

  // A closed shape: first rub out what is inside it (so lines behind it disappear),
  // then draw its edge. That way things in front hide things behind them.
  function shape(makePath) {
    makePath();
    c.globalCompositeOperation = 'destination-out';
    c.fill();
    c.globalCompositeOperation = 'source-over';
    c.stroke();
  }
  // only rub out (no edge)
  function rubOut(makePath) {
    makePath();
    c.globalCompositeOperation = 'destination-out';
    c.fill();
    c.globalCompositeOperation = 'source-over';
  }
  const E = (x, y, rx, ry, rot) => shape(() => { c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, PI * 2); });
  const C = (x, y, r) => E(x, y, r, r);
  const R = (x, y, w, h, r) => shape(() => MP.roundRect(c, x, y, w, h, r || 0));
  // a polygon from a list of [x, y] points
  const P = (pts) => shape(() => {
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
  });
  // a plain line
  const L = (x1, y1, x2, y2) => { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
  // a curve that bends towards (qx, qy)
  const Q = (x1, y1, qx, qy, x2, y2) => { c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo(qx, qy, x2, y2); c.stroke(); };
  // a piece of a circle (a smile, for example)
  const A = (x, y, r, a1, a2) => { c.beginPath(); c.arc(x, y, r, a1, a2); c.stroke(); };
  // a rounded box turned by `rot` around its middle (cx, cy)
  const RR = (cx, cy, w, h, r, rot) => {
    c.save(); c.translate(cx, cy); c.rotate(rot);
    shape(() => MP.roundRect(c, -w / 2, -h / 2, w, h, r));
    c.restore();
  };
  // a fluffy cloud: lots of small circles around an oval
  function cloud(cx, cy, rx, ry, n, r) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * PI * 2;
      C(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, r);
    }
    rubOut(() => { c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, PI * 2); });
  }
  // a five-pointed star
  function star(x, y, r) {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = -PI / 2 + (i * PI) / 5, rr = i % 2 ? r * 0.45 : r;
      pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]);
    }
    P(pts);
  }
  function heart(x, y, s) {
    shape(() => {
      c.beginPath();
      c.moveTo(x, y + s * 0.9);
      c.bezierCurveTo(x - s * 1.4, y, x - s * 0.7, y - s * 1.1, x, y - s * 0.35);
      c.bezierCurveTo(x + s * 0.7, y - s * 1.1, x + s * 1.4, y, x, y + s * 0.9);
      c.closePath();
    });
  }
  function note(x, y) {   // a music note
    E(x, y, 3, 2.2, -0.4);
    L(x + 2.7, y - 0.6, x + 2.7, y - 12);
    Q(x + 2.7, y - 12, x + 7, y - 9, x + 6, y - 5);
  }
  function flower(x, y) {
    L(x, y, x, y + 12);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2; C(x + Math.cos(a) * 3.6, y + Math.sin(a) * 3.6, 2.6); }
    C(x, y, 2);
  }
  function sun(x, y, r) {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * PI * 2;
      L(x + Math.cos(a) * (r + 3), y + Math.sin(a) * (r + 3), x + Math.cos(a) * (r + 8), y + Math.sin(a) * (r + 8));
    }
    C(x, y, r);
  }
  function snowflake(x, y, r) {
    for (let i = 0; i < 3; i++) { const a = (i / 3) * PI; L(x - Math.cos(a) * r, y - Math.sin(a) * r, x + Math.cos(a) * r, y + Math.sin(a) * r); }
  }
  // an arm from the shoulder (sx, sy) pointing at angle `ang`; gives back where the hand is
  function arm(sx, sy, len, ang) {
    const dx = Math.cos(ang), dy = Math.sin(ang);
    RR(sx + dx * len / 2, sy + dy * len / 2, len, 7, 3.5, ang);
    const hx = sx + dx * len, hy = sy + dy * len;
    C(hx, hy, 4);
    return { x: hx, y: hy };
  }
  function mic(h) {      // a microphone in the hand h
    RR(h.x, h.y - 4, 3, 9, 1.5, 0);
    C(h.x, h.y - 10, 3.6);
  }

  // A person standing, head on top at y0, about 100 units tall.
  // o: { hair: 'long' | 'bob' | 'spiky' | 'none', skirt, tail, armUp: 'left' | 'right', mic, face: false }
  function figure(cx, y0, o) {
    const hy = y0 + 15;
    // hair behind the head
    if (o.hair === 'long') R(cx - 18, y0 - 2, 36, 48, 14);
    if (o.hair === 'bob') E(cx, hy + 2, 19, 18);
    // legs, a skirt or a mermaid tail
    if (o.tail) {
      E(cx - 2, y0 + 104, 10, 4, 0.5);
      E(cx + 16, y0 + 104, 10, 4, -0.5);
      shape(() => {
        c.beginPath();
        c.moveTo(cx - 14, y0 + 58); c.lineTo(cx + 14, y0 + 58);
        c.quadraticCurveTo(cx + 15, y0 + 88, cx + 12, y0 + 100);
        c.lineTo(cx + 2, y0 + 100);
        c.quadraticCurveTo(cx - 15, y0 + 86, cx - 14, y0 + 58);
        c.closePath();
      });
      // scales
      for (let row = 0; row < 3; row++) {
        for (let k = -1; k <= 1; k++) A(cx + k * 7 + (row % 2) * 3, y0 + 68 + row * 8, 3.5, 0.2, PI - 0.2);
      }
    } else if (o.skirt) {
      R(cx - 9, y0 + 70, 6, 28, 3); R(cx + 3, y0 + 70, 6, 28, 3);
      E(cx - 7, y0 + 99, 7, 3.5); E(cx + 7, y0 + 99, 7, 3.5);
    } else {
      R(cx - 12, y0 + 60, 10, 38, 4); R(cx + 2, y0 + 60, 10, 38, 4);
      E(cx - 8, y0 + 99, 8, 3.8); E(cx + 8, y0 + 99, 8, 3.8);
    }
    // the body
    P([[cx - 12, y0 + 30], [cx + 12, y0 + 30], [cx + 14, y0 + 64], [cx - 14, y0 + 64]]);
    if (o.skirt) {
      P([[cx - 14, y0 + 60], [cx + 14, y0 + 60], [cx + 22, y0 + 78], [cx - 22, y0 + 78]]);
      for (let k = -2; k <= 2; k++) L(cx + k * 4, y0 + 61, cx + k * 6.5, y0 + 77);
    }
    // arms: one up (with a microphone), one down
    const upR = o.armUp !== 'left';
    const hR = arm(cx + 12, y0 + 33, 26, upR ? -1.1 : 1.15);
    const hL = arm(cx - 12, y0 + 33, 26, upR ? PI - 1.15 : PI + 1.1);
    const up = upR ? hR : hL;
    if (o.mic) mic(up);
    // the head
    C(cx, hy, 14);
    if (o.hair === 'long' || o.hair === 'bob') {
      shape(() => {
        c.beginPath();
        c.moveTo(cx - 15, hy - 1);
        c.quadraticCurveTo(cx - 15, y0 - 2, cx, y0 - 1);
        c.quadraticCurveTo(cx + 15, y0 - 2, cx + 15, hy - 1);
        c.quadraticCurveTo(cx, hy - 9, cx - 15, hy - 1);
        c.closePath();
      });
    }
    if (o.hair === 'spiky') {
      P([[cx - 15, hy - 2], [cx - 16, y0 - 2], [cx - 9, y0 + 2], [cx - 6, y0 - 6], [cx, y0 + 1], [cx + 5, y0 - 7],
        [cx + 9, y0 + 2], [cx + 16, y0 - 3], [cx + 15, hy - 2], [cx, hy - 7]]);
    }
    if (o.face !== false) {
      C(cx - 5, hy + 1, 2); C(cx + 5, hy + 1, 2);
      A(cx, hy + 4, 5, 0.3, PI - 0.3);
    }
    return { up, hy };
  }

  // ---------- the pictures ----------
  const PAGES = [
    {
      name: 'Spidey',
      draw() {
        // a spider web in the corner
        for (let i = 0; i <= 5; i++) { const a = (i / 5) * (PI / 2); L(224, 0, 224 - Math.cos(a) * 60, Math.sin(a) * 60); }
        [18, 34, 50].forEach((r) => A(224, 0, r, PI / 2, PI));
        // our hero, one hand up shooting a web line
        const f = figure(112, 14, { hair: 'none', armUp: 'right', face: false });
        L(f.up.x + 3, f.up.y - 3, 200, 24);
        // a belt and boots
        L(99, 72, 125, 72);
        L(100, 102, 110, 102); L(114, 102, 124, 102);
        // web lines on the face, then the big eyes on top
        c.save();
        c.beginPath(); c.arc(112, f.hy, 13.4, 0, PI * 2); c.clip();
        for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; L(112, f.hy + 2, 112 + Math.cos(a) * 16, f.hy + 2 + Math.sin(a) * 16); }
        A(112, f.hy + 2, 6, 0, PI * 2); A(112, f.hy + 2, 11, 0, PI * 2);
        c.restore();
        E(106, f.hy - 1, 5.5, 3.8, 0.45); E(118, f.hy - 1, 5.5, 3.8, -0.45);
        // a spider on the chest
        for (let k = -1; k <= 1; k += 2) {
          L(112, 52, 112 + k * 6, 48); L(112, 53, 112 + k * 7, 53);
          L(112, 54, 112 + k * 6, 58); L(112, 55, 112 + k * 5, 61);
        }
        E(112, 54, 2.2, 3.6);
        // buildings
        R(10, 66, 22, 60, 0); R(34, 84, 18, 42, 0);
        [72, 82, 92, 102].forEach((y) => { R(15, y, 5, 5, 0); R(23, y, 5, 5, 0); });
        R(166, 80, 24, 46, 0); R(192, 70, 22, 56, 0);
      },
    },
    {
      name: 'Panda',
      draw() {
        L(0, 118, 224, 118);
        sun(198, 22, 10);
        // bamboo
        R(150, 22, 8, 96, 2);
        [46, 70, 94].forEach((y) => L(150, y, 158, y));
        E(166, 40, 9, 3.5, -0.5); E(164, 62, 9, 3.5, 0.4); E(142, 30, 8, 3, 0.5);
        // the panda
        E(88, 110, 13, 9); E(136, 110, 13, 9);
        E(112, 86, 34, 28);
        E(112, 92, 20, 18);
        C(93, 27, 8); C(131, 27, 8);
        C(112, 47, 24);
        E(102, 46, 6.5, 9, 0.5); E(122, 46, 6.5, 9, -0.5);
        C(103, 45, 2.5); C(121, 45, 2.5);
        E(112, 56, 4, 2.6);
        Q(106, 60, 109, 64, 112, 60); Q(112, 60, 115, 64, 118, 60);
        E(84, 78, 8, 14, 0.5); E(142, 76, 8, 14, -0.9);
        flower(30, 100); flower(46, 104);
      },
    },
    {
      name: 'Pingviini',
      draw() {
        P([[0, 112], [60, 106], [170, 108], [224, 114], [224, 126], [0, 126]]);
        [[24, 20], [60, 40], [176, 30], [204, 60], [30, 70], [206, 86]].forEach(([x, y]) => snowflake(x, y, 5));
        // the penguin
        E(100, 112, 11, 4.5); E(124, 112, 11, 4.5);
        E(80, 72, 7, 22, 0.35); E(144, 72, 7, 22, -0.35);
        E(112, 68, 30, 44);
        E(112, 80, 20, 30);
        E(105, 36, 8, 9); E(119, 36, 8, 9);
        C(106, 37, 2.4); C(118, 37, 2.4);
        P([[106, 45], [118, 45], [112, 53]]);
        // a scarf
        R(90, 55, 44, 7, 3.5);
        RR(126, 68, 7, 16, 2, -0.2);
        [94, 102, 110, 118, 126].forEach((x) => L(x, 55.5, x, 61.5));
        // a fish
        E(172, 98, 10, 5); P([[181, 98], [188, 93], [188, 103]]); C(167, 97, 1.2);
      },
    },
    {
      name: 'Possu',
      draw() {
        L(0, 118, 224, 118);
        E(112, 120, 64, 5);
        sun(30, 24, 9);
        flower(180, 102); flower(196, 98); flower(30, 100);
        // the pig
        R(88, 100, 11, 18, 4); R(125, 100, 11, 18, 4);
        // a curly tail
        c.beginPath(); c.moveTo(147, 84);
        for (let i = 0; i < 30; i++) { const a = i * 0.35, r = 2 + i * 0.25; c.lineTo(152 + Math.cos(a) * r, 80 + Math.sin(a) * r); }
        c.stroke();
        E(112, 84, 38, 26);
        P([[90, 34], [92, 16], [106, 28]]); P([[118, 28], [132, 16], [134, 34]]);
        C(112, 50, 25);
        E(112, 58, 10, 7);
        E(108, 58, 1.8, 3); E(116, 58, 1.8, 3);
        C(102, 44, 2.6); C(122, 44, 2.6);
        A(112, 62, 8, 0.5, PI - 0.5);
        C(94, 56, 4); C(130, 56, 4);
      },
    },
    {
      name: 'Lammas',
      draw() {
        L(0, 118, 224, 118);
        [[20, 110], [40, 114], [180, 112], [200, 108]].forEach(([x, y]) => { L(x, y + 8, x - 2, y); L(x, y + 8, x + 2, y - 1); });
        flower(186, 94); flower(204, 100);
        cloud(170, 24, 18, 6, 8, 6);
        // a butterfly
        E(40, 30, 6, 4, -0.6); E(40, 38, 5, 3.5, 0.6); E(50, 30, 6, 4, 0.6); E(50, 38, 5, 3.5, -0.6); E(45, 34, 1.5, 6);
        // the lamb
        R(92, 92, 7, 26, 3); R(104, 94, 7, 24, 3); R(128, 94, 7, 24, 3); R(140, 92, 7, 26, 3);
        cloud(120, 80, 32, 16, 14, 9);
        E(76, 58, 9, 3.5, 0.5); E(100, 56, 9, 3.5, -0.5);
        E(88, 64, 12, 15);
        cloud(88, 48, 7, 3, 7, 4);
        C(83, 64, 2); C(93, 64, 2);
        E(88, 72, 2.4, 1.6);
        A(88, 73, 4, 0.5, PI - 0.5);
      },
    },
    {
      name: 'Pop-tähti',
      draw() {
        // spotlights from the top corners
        P([[0, 0], [16, 0], [68, 92], [54, 98]]);
        P([[208, 0], [224, 0], [170, 98], [156, 92]]);
        L(0, 118, 224, 118);
        // the singer dances with a microphone
        const f = figure(112, 14, { hair: 'spiky', armUp: 'right', mic: true });
        // a jacket with a zip and a star
        L(112, 45, 112, 78); star(104, 54, 4);
        note(34, 104); note(196, 70); note(30, 82);
        star(196, 98, 6); star(40, 14, 5); star(160, 20, 4);
        return f;
      },
    },
    {
      name: 'K-pop',
      draw() {
        // the stage and lots of hearts and stars
        R(10, 112, 204, 14, 3);
        heart(112, 20, 8); heart(24, 30, 6); heart(200, 30, 6);
        star(60, 16, 5); star(164, 16, 5); star(20, 80, 5); star(206, 80, 5);
        // two singers
        figure(80, 12, { hair: 'long', skirt: true, armUp: 'left', mic: true });
        figure(146, 12, { hair: 'bob', armUp: 'right', mic: true });
        note(112, 60); note(118, 88);
      },
    },
    {
      name: 'K-pop-merenneito',
      draw() {
        // the sea: bubbles, seaweed, a fish and a big rock
        [[30, 40, 4], [36, 28, 3], [40, 18, 2], [188, 60, 4], [194, 46, 3]].forEach(([x, y, r]) => C(x, y, r));
        [20, 30, 200].forEach((x) => Q(x, 126, x - 8, 100, x + 2, 80));
        E(176, 30, 10, 6); P([[186, 30], [194, 24], [194, 36]]); C(171, 29, 1.3);
        E(112, 122, 50, 14);
        // the mermaid singer
        figure(112, 10, { hair: 'long', tail: true, armUp: 'right', mic: true });
        // a shell top
        A(106, 48, 4, PI, 0); A(118, 48, 4, PI, 0);
        star(112, 8, 4);
        note(150, 40); note(70, 50);
        heart(160, 80, 5);
      },
    },
    {
      name: 'Kilpa-autot',
      draw() {
        // the road with a dotted middle line
        L(0, 96, 224, 96);
        [10, 50, 90, 130, 170, 210].forEach((x) => L(x, 111, x + 18, 111));
        // a checkered flag
        L(12, 10, 12, 60);
        R(12, 10, 30, 18, 0);
        for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) if ((i + k) % 2 === 0) R(12 + i * 10, 10 + k * 9, 10, 9, 0);
        // two race cars
        raceCar(62, 64, 1, 7);
        L(120, 52, 224, 52);
        raceCar(140, 30, 0.6, 3);
      },
    },
    {
      name: 'Monsteriauto',
      draw() {
        // a hill of dirt
        shape(() => {
          c.beginPath(); c.moveTo(0, 126); c.lineTo(0, 118);
          c.quadraticCurveTo(40, 108, 70, 120); c.quadraticCurveTo(140, 116, 224, 112); c.lineTo(224, 126); c.closePath();
        });
        star(20, 20, 6); star(200, 18, 5);
        // the cabin and the body
        P([[86, 46], [94, 22], [136, 22], [148, 46]]);
        P([[98, 42], [102, 28], [116, 28], [116, 42]]); P([[120, 42], [120, 28], [132, 28], [140, 42]]);
        R(46, 44, 132, 26, 6);
        R(40, 50, 8, 10, 2); R(176, 50, 8, 10, 2);
        // flames on the side
        shape(() => {
          c.beginPath(); c.moveTo(60, 64); c.quadraticCurveTo(70, 50, 82, 56); c.quadraticCurveTo(86, 48, 96, 52);
          c.quadraticCurveTo(102, 46, 110, 50); c.quadraticCurveTo(100, 60, 110, 64); c.closePath();
        });
        // springs
        [70, 154].forEach((x) => {
          c.beginPath(); c.moveTo(x - 4, 70);
          for (let i = 0; i < 5; i++) c.lineTo(x + (i % 2 ? -4 : 4), 72 + i * 2);
          c.stroke();
        });
        // big wheels with bumpy tyres
        [70, 154].forEach((x) => {
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * PI * 2;
            RR(x + Math.cos(a) * 22, 98 + Math.sin(a) * 22, 6, 8, 1.5, a);
          }
          C(x, 98, 22); C(x, 98, 11); C(x, 98, 4);
        });
      },
    },
  ];

  // A race car seen from the side. (x, y) is the top-left corner of its body.
  function raceCar(x, y, s, num) {
    c.save(); c.translate(x, y); c.scale(s, s);
    // a spoiler at the back
    L(6, 4, 6, -4); R(-4, -8, 18, 4, 1);
    P([[0, 20], [4, 6], [36, 3], [48, -6], [70, -6], [80, 3], [98, 8], [102, 20]]);
    P([[51, -3], [67, -3], [75, 3], [47, 3]]);
    // flames at the front
    shape(() => {
      c.beginPath(); c.moveTo(102, 18); c.lineTo(86, 18);
      c.quadraticCurveTo(80, 12, 84, 8); c.quadraticCurveTo(88, 14, 92, 10); c.quadraticCurveTo(96, 14, 100, 9);
      c.closePath();
    });
    C(28, 11, 6);
    c.font = 'bold 9px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth /= s * 1.6; c.strokeText(String(num), 28, 11.5); c.lineWidth *= s * 1.6;
    [20, 82].forEach((wx) => { C(wx, 22, 10); C(wx, 22, 4); });
    c.restore();
  }

  MP.COLORING_PAGES = PAGES;

  // Makes the line drawing of page i on its own see-through canvas
  // (res = canvas pixels per game unit). Made only once, then remembered.
  const made = {};
  MP.makeColoringPage = function (i, res) {
    const key = i + ':' + res;
    if (made[key]) return made[key];
    const cv = document.createElement('canvas');
    cv.width = 224 * res; cv.height = 126 * res;
    c = cv.getContext('2d');
    c.setTransform(res, 0, 0, res, 0, 0);
    c.lineWidth = 1.3; c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = '#2b2340';
    PAGES[i].draw();
    c = null;
    made[key] = cv;
    return cv;
  };
})();
