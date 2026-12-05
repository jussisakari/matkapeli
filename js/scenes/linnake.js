// linnake.js – LINNAKE, the fortress game on top of the Great Wall of China.
// Kapteeni Kipinä waits by the gate of the wall in Kiina. Tap him and the game
// starts:
//   1. Glide down onto the wall: tap where you want to land.
//   2. Pick up coins and open gift boxes (water balloons and building blocks).
//   3. Tap a friend to throw a water balloon at them. Two splashes and they
//      are out ("Hyvä peli!"). Nobody gets hurt – everyone just gets wet!
//   4. "Rakenna" builds a wooden wall next to you – your own linnake (fortress).
//      The friends' water balloons splash on it instead of on you.
//   5. A purple storm comes from both sides, so everybody moves to the middle.
//   6. When everyone is out: a victory dance by the tower, confetti and stars.
// The friends are our own made-up characters (MP.LINNAKE_CAST).
window.MP = window.MP || {};

(function () {
  const MP = window.MP;
  const O = () => MP.COLORS.outline;

  const FLOOR = 150;            // the top of the wall, where everyone walks
  const WORLD = 640;            // the wall is two screens long
  const TOWER_X = 320;          // the watchtower in the middle
  const BACK = { x: 4, y: 4, w: 66, h: 18 };
  const BUILD = { x: 4, y: 157, w: 72, h: 20 };
  const AGAIN = { x: 244, y: 157, w: 72, h: 20 };
  const STORM_START = 12, STORM_END = 85;   // seconds after landing
  const SAFE = { l: 240, r: 400 };          // the storm stops here
  const BLOCK = 13;                         // the size of one building block

  // ---------------------------------------------------------------------------
  // THE CHARACTERS – chunky, big-headed and colorful. Our own designs.
  //   look   what they wear (drawn in drawFighter)
  //   dance  their own victory dance
  //   wet    what they say when a water balloon hits them
  // ---------------------------------------------------------------------------
  MP.LINNAKE_CAST = [
    { id: 'kipina', name: 'Kapteeni Kipinä', look: 'helmet', skin: '#f1c7a0', body: '#ff8a2a', legs: '#2b4fa8', shoes: '#2b2340', dance: 'spin',
      wet: 'Plits! Kapteeni kastui!' },
    { id: 'nyytti', name: 'Nyytti', look: 'dumpling', skin: '#e8b48a', body: '#f6efe2', legs: '#f6efe2', shoes: '#d8342c', dance: 'bounce',
      wet: 'Plits! Nyt olen höyrytetty nyytti! Hihii!' },
    { id: 'lilja', name: 'Lohikäärme-Lilja', look: 'dragon', skin: '#c98d5e', body: '#d8342c', legs: '#d8342c', shoes: '#f2c230', dance: 'spin',
      wet: 'Pssst! Lohikäärmeen tuli sammui! Hihii!' },
    { id: 'rasmus', name: 'Robo-Rasmus', look: 'robot', skin: '#f1c7a0', body: '#c8ccd6', legs: '#9aa0ae', shoes: '#5a6070', dance: 'robot',
      wet: 'Bip bup! Märkä robotti! Kutittaa!' },
    { id: 'neppari', name: 'Ninja Neppari', look: 'ninja', skin: '#8d5a3b', body: '#23305a', legs: '#23305a', shoes: '#1b1b2a', dance: 'jump',
      wet: 'Ninja ei ehtinyt väistää! Hahaa!' },
    { id: 'kalle', name: 'Kumiankka-Kalle', look: 'duck', skin: '#f1c7a0', body: '#ffd23f', legs: '#ff9f1c', shoes: '#ff9f1c', dance: 'wiggle',
      wet: 'Piip piip! Ankka tykkää vedestä!' },
    { id: 'tiia', name: 'Tiikeri-Tiia', look: 'tiger', skin: '#a86b45', body: '#ff8f2a', legs: '#ff8f2a', shoes: '#ffffff', dance: 'jump',
      wet: 'Märkä tiikeri! Rrrauh… hihii!' },
    { id: 'ukko', name: 'Lumiukko-Ukko', look: 'snowman', skin: '#ffffff', body: '#ffffff', legs: '#ffffff', shoes: '#2b2340', dance: 'wiggle',
      wet: 'Hups, porkkananenä putosi!' },
  ];
  const HOST = MP.LINNAKE_CAST[0];

  // small drawing helpers
  function circle(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); }
  function ellipse(c, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, Math.PI * 2); }
  function fs(c, color) { c.fillStyle = color; c.fill(); c.stroke(); }
  function rr(c, x, y, w, h, r) { MP.roundRect(c, x, y, w, h, r); }

  // ---------------------------------------------------------------------------
  // Draws one character. (x, y) = feet. o = { s, flip, walking, t, dance (seconds
  // dancing), throwing (0..1), laugh, wetAt, noseOff, wave }
  // ---------------------------------------------------------------------------
  function drawFighter(c, x, y, f, o) {
    o = o || {};
    const t = MP.time;
    const s = o.s || 1;
    const sw = o.walking ? Math.sin((o.t || t) * 11) : 0;
    let bob = o.walking ? -Math.abs(sw) * 0.8 : 0;
    let armUp = o.throwing || 0, spin = 1, tilt = 0;
    const d = o.dance;
    if (d != null) {
      if (f.dance === 'spin') spin = Math.cos(d * 7);
      if (f.dance === 'bounce') bob = -Math.abs(Math.sin(d * 8)) * 6;
      if (f.dance === 'jump') { bob = -Math.max(0, Math.sin(d * 6)) * 10; armUp = 1; }
      if (f.dance === 'wiggle') tilt = Math.sin(d * 10) * 0.25;
      if (f.dance === 'robot') armUp = Math.sin(d * 6) > 0 ? 1 : 0.4;
    }
    if (o.wave) armUp = 0.7 + Math.sin(t * 8) * 0.2;
    c.save();
    c.translate(x, y + bob * s);
    c.scale((o.flip ? -s : s) * (Math.abs(spin) < 0.15 ? 0.15 * Math.sign(spin || 1) : spin), s);
    c.rotate(tilt);
    c.lineWidth = 0.7;
    c.strokeStyle = O();
    c.lineJoin = 'round';
    const look = f.look;

    // --- things behind the body ---
    if (look === 'helmet') { rr(c, -10.5, -28, 5, 13, 2); fs(c, '#4a78c8'); }          // the glider backpack
    if (look === 'dragon') {                                                             // the dragon tail
      c.beginPath(); c.moveTo(-5, -14); c.quadraticCurveTo(-14, -12, -17, -4 + Math.sin(t * 4) * 2);
      c.lineWidth = 3.4; c.strokeStyle = O(); c.stroke();
      c.lineWidth = 2.4; c.strokeStyle = f.body; c.stroke();
      c.lineWidth = 0.7; c.strokeStyle = O();
      c.beginPath(); c.moveTo(-17, -6 + Math.sin(t * 4) * 2); c.lineTo(-20, -4 + Math.sin(t * 4) * 2); c.lineTo(-16.5, -2 + Math.sin(t * 4) * 2); c.closePath(); fs(c, '#f2c230');
    }
    if (look === 'ninja') {                                                              // the red scarf flutters
      c.beginPath(); c.moveTo(-3, -27);
      c.quadraticCurveTo(-11, -27 + Math.sin(t * 9) * 2, -18, -25 + Math.sin(t * 9 + 1) * 3);
      c.lineWidth = 3; c.strokeStyle = O(); c.stroke();
      c.lineWidth = 2; c.strokeStyle = '#e0303a'; c.stroke();
      c.lineWidth = 0.7; c.strokeStyle = O();
    }

    // --- legs ---
    for (const side of [-1, 1]) {
      c.save();
      c.translate(side * 3, -13);
      c.rotate(side * sw * 0.35);
      rr(c, -2, 0, 4, 13, 2); fs(c, f.legs);
      ellipse(c, 1, 13, 3.2, 1.8); fs(c, f.shoes);
      c.restore();
    }
    if (look === 'snowman' && o.noseOff) {                                               // the carrot on the ground
      c.beginPath(); c.moveTo(6, -1); c.lineTo(6, 1); c.lineTo(13, 0.4); c.closePath(); fs(c, '#ff8a2a');
    }

    // --- body ---
    if (look === 'dumpling') {
      ellipse(c, 0, -19, 12, 12.5); fs(c, f.body);
      c.beginPath(); for (const px of [-6, -2, 2, 6]) { c.moveTo(px, -30); c.quadraticCurveTo(px * 1.3, -24, px * 1.1, -17); } c.stroke();
    } else if (look === 'snowman') {
      circle(c, 0, -18, 10.5); fs(c, f.body);
      c.fillStyle = '#2b2340';
      for (const by of [-23, -18, -13]) { circle(c, 0, by, 1); c.fill(); }
    } else if (look === 'duck') {
      ellipse(c, 0, -19, 10.5, 11.5); fs(c, f.body);
    } else {
      rr(c, -7, -27, 14, 15, 4); fs(c, f.body);
      c.save(); rr(c, -7, -27, 14, 15, 4); c.clip();
      if (look === 'tiger') {
        c.strokeStyle = '#2b2340'; c.lineWidth = 1.2;
        c.beginPath(); for (const sy of [-24, -19, -14]) { c.moveTo(-8, sy); c.lineTo(-3, sy + 2); c.moveTo(8, sy); c.lineTo(3, sy + 2); } c.stroke();
      } else if (look === 'helmet') {
        c.fillStyle = '#ffd23f'; c.fillRect(-8, -21, 16, 2.5);                          // a yellow stripe
      } else if (look === 'robot') {
        c.fillStyle = '#9aa0ae'; c.fillRect(-8, -16, 16, 1.2);
      } else if (look === 'dragon') {
        c.fillStyle = '#f2c230'; ellipse(c, 0, -17, 4, 6); c.fill();                    // the gold belly
      } else if (look === 'ninja') {
        c.fillStyle = '#e0303a'; c.fillRect(-8, -16.5, 16, 2.2);                         // the red belt
      }
      c.restore();
      rr(c, -7, -27, 14, 15, 4); c.stroke();
      if (look === 'robot') {                                                            // the blinking chest light
        circle(c, 0, -21.5, 2.3); fs(c, Math.sin(t * 5) > 0 ? '#5ff0ff' : '#2bb3a3');
      }
    }

    // --- arms (the throwing arm goes up) ---
    for (const side of [-1, 1]) {
      c.save();
      c.translate(side * 7, -25);
      const rest = side * 0.2 - side * sw * 0.45;
      const up = -side * (Math.PI - 0.4);
      const k = side === 1 ? armUp : 0;
      c.rotate(rest + (up - rest) * (f.dance === 'jump' && d != null ? 1 : k));
      if (look === 'snowman') {
        c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 11); c.moveTo(0, 9); c.lineTo(-2, 12); c.moveTo(0, 9); c.lineTo(2, 12);
        c.lineWidth = 1.2; c.strokeStyle = '#8a5a32'; c.stroke(); c.lineWidth = 0.7; c.strokeStyle = O();
      } else if (look === 'duck') {
        ellipse(c, 0, 5, 2.8, 6); fs(c, f.body);                                         // a little wing
      } else {
        rr(c, -2, 0, 4, 10, 2); fs(c, look === 'robot' ? '#9aa0ae' : f.body);
        circle(c, 0, 10.5, 2.1); fs(c, look === 'robot' ? '#5a6070' : look === 'ninja' ? '#23305a' : f.skin);
      }
      c.restore();
    }

    // --- head and what is on it ---
    const HY = -36;    // the middle of the head
    if (look === 'dragon' || look === 'duck') {
      // a hood around the face
      if (look === 'dragon') {
        for (let i = -2; i <= 2; i++) {                                                 // gold spikes on top
          const a = -Math.PI / 2 + i * 0.4;
          c.beginPath();
          c.moveTo(Math.cos(a - 0.15) * 11, HY + Math.sin(a - 0.15) * 11);
          c.lineTo(Math.cos(a) * 15, HY + Math.sin(a) * 15);
          c.lineTo(Math.cos(a + 0.15) * 11, HY + Math.sin(a + 0.15) * 11);
          c.closePath(); fs(c, '#f2c230');
        }
      }
      circle(c, 0, HY, 11.5); fs(c, f.body);
      circle(c, 0, HY + 1, 8); fs(c, f.skin);
      if (look === 'duck') {
        ellipse(c, 0, HY - 10.6, 4.4, 1.7); fs(c, '#ff9f1c');                            // the beak on the hood
        for (const sd of [-1, 1]) { circle(c, sd * 4.4, HY - 8.6, 1.3); fs(c, '#ffffff'); c.fillStyle = O(); circle(c, sd * 4.4, HY - 8.4, 0.5); c.fill(); }
      } else {
        for (const sd of [-1, 1]) {                                                      // little horns
          c.beginPath(); c.moveTo(sd * 6, HY - 8); c.lineTo(sd * 9.5, HY - 14); c.lineTo(sd * 8.5, HY - 7); c.closePath(); fs(c, '#f2c230');
        }
      }
    } else if (look === 'robot') {
      rr(c, -10.5, HY - 10.5, 21, 20, 5); fs(c, f.body);
      c.beginPath(); c.moveTo(0, HY - 10.5); c.lineTo(0, HY - 15); c.stroke();
      circle(c, 0, HY - 16, 1.6); fs(c, Math.sin(t * 5) > 0 ? '#e0303a' : '#ff9a9a');
      circle(c, 0, HY + 0.5, 7.4); fs(c, f.skin);
    } else if (look === 'ninja') {
      circle(c, 0, HY, 10); fs(c, f.body);
      rr(c, -8, HY - 3.5, 16, 6, 3); fs(c, f.skin);                                      // only the eyes show
    } else {
      circle(c, 0, HY, 10); fs(c, f.skin);
    }

    // the face
    if (look === 'ninja') {
      c.fillStyle = O();
      for (const sd of [-1, 1]) { ellipse(c, sd * 3.2, HY - 0.6, 1, o.laugh ? 0.4 : 1.4); c.fill(); }
    } else {
      const ey = HY - 0.5;
      c.fillStyle = O();
      for (const sd of [-1, 1]) {
        if (o.laugh) { c.beginPath(); c.arc(sd * 3.2, ey + 0.6, 1.2, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
        else { ellipse(c, sd * 3.2, ey, 1, 1.5); c.fill(); c.fillStyle = '#fff'; circle(c, sd * 3.2 + 0.3, ey - 0.5, 0.4); c.fill(); c.fillStyle = O(); }
      }
      c.fillStyle = 'rgba(255,120,140,0.45)';
      circle(c, -5.4, HY + 3, 1.5); c.fill(); circle(c, 5.4, HY + 3, 1.5); c.fill();
      if (o.laugh || d != null) { ellipse(c, 0, HY + 4.2, 2.2, 1.8); fs(c, '#7a2e3a'); }
      else { c.beginPath(); c.arc(0, HY + 2.4, 2.2, 0.2 * Math.PI, 0.8 * Math.PI); c.stroke(); }
    }

    if (look === 'helmet') {
      // an orange helmet with a blue visor pushed up
      c.beginPath(); c.arc(0, HY - 1, 10.8, Math.PI, 2 * Math.PI); c.closePath(); fs(c, f.body);
      rr(c, -8.5, HY - 7, 17, 4, 2); fs(c, 'rgba(95,200,255,0.85)');
      c.fillStyle = '#ffd23f'; c.fillRect(-1, HY - 11.5, 2, 4.5);
    } else if (look === 'dumpling') {
      // the dumpling's twisted top over the head
      c.beginPath(); c.moveTo(-8, HY - 6); c.quadraticCurveTo(-4, HY - 12, 0, HY - 17); c.quadraticCurveTo(4, HY - 12, 8, HY - 6);
      c.quadraticCurveTo(0, HY - 9, -8, HY - 6); c.closePath(); fs(c, f.body);
      c.beginPath(); c.moveTo(-3, HY - 9); c.lineTo(-1, HY - 15); c.moveTo(3, HY - 9); c.lineTo(1, HY - 15); c.stroke();
    } else if (look === 'tiger') {
      c.beginPath(); c.arc(0, HY - 1, 10.3, Math.PI * 1.05, Math.PI * 1.95); c.closePath(); fs(c, '#3a2418');   // hair
      for (const sd of [-1, 1]) {                                                         // tiger ears
        c.beginPath(); c.moveTo(sd * 3.5, HY - 9); c.lineTo(sd * 8, HY - 15); c.lineTo(sd * 9.5, HY - 7); c.closePath(); fs(c, f.body);
        c.beginPath(); c.moveTo(sd * 5.5, HY - 10); c.lineTo(sd * 7.8, HY - 13); c.lineTo(sd * 8.3, HY - 9); c.closePath(); c.fillStyle = '#2b2340'; c.fill();
      }
      c.beginPath(); for (const sd of [-1, 1]) for (const wy of [2, 3.6]) { c.moveTo(sd * 4, HY + wy); c.lineTo(sd * 8, HY + wy - 0.6); } c.lineWidth = 0.4; c.stroke(); c.lineWidth = 0.7;
    } else if (look === 'snowman') {
      rr(c, -9.5, HY - 10, 19, 2.4, 1); fs(c, '#2b2340');                              // the top hat
      rr(c, -6, HY - 19, 12, 10, 1.5); fs(c, '#2b2340');
      c.fillStyle = '#e0303a'; c.fillRect(-6, HY - 12.5, 12, 1.8);
      if (!o.noseOff) { c.beginPath(); c.moveTo(0, HY + 0.4); c.lineTo(0, HY + 2.4); c.lineTo(8, HY + 1.6); c.closePath(); fs(c, '#ff8a2a'); }
    }

    // splashed with water: drops all around for a moment
    const wu = t - (o.wetAt != null ? o.wetAt : -9);
    if (wu >= 0 && wu < 2.2) {
      c.fillStyle = 'rgba(76,170,240,0.85)';
      for (let i = 0; i < 9; i++) {
        const a = i / 9 * Math.PI * 2;
        const r = 10 + wu * 14;
        const dx = Math.cos(a) * r, dy = HY + 4 + Math.sin(a) * r * 0.7 + wu * wu * 20;
        ellipse(c, dx, dy, 1.1, 1.6); c.fill();
      }
      c.fillStyle = 'rgba(120,200,255,0.25)';
      circle(c, 0, -22, 16); c.fill();
    }
    c.restore();
  }
  MP.drawLinnakeHero = drawFighter;

  // the glider over a character (x, y = feet)
  function drawGlider(c, x, y, color) {
    c.save();
    c.lineWidth = 0.5; c.strokeStyle = O();
    c.beginPath(); c.moveTo(x - 6, y - 32); c.lineTo(x - 16, y - 58); c.moveTo(x + 6, y - 32); c.lineTo(x + 16, y - 58); c.stroke();
    c.lineWidth = 0.8;
    c.beginPath(); c.moveTo(x - 24, y - 56); c.quadraticCurveTo(x, y - 74, x + 24, y - 56); c.quadraticCurveTo(x, y - 62, x - 24, y - 56); c.closePath();
    c.fillStyle = color; c.fill(); c.stroke();
    c.beginPath(); c.moveTo(x, y - 65); c.lineTo(x, y - 60); c.stroke();
    c.restore();
  }

  const rand = (a, b) => a + Math.random() * (b - a);

  MP.scenes.linnake = {
    noRestart: true,

    enter() {
      this.reset();
    },

    reset() {
      this.phase = 'drop';
      this.t0 = MP.time;
      this.bubble = null;
      this.player = new MP.Player(80, { minX: 16, maxX: WORLD - 16, speed: 80 });
      this.player.place(80, 1);
      this.drop = { x: 80, tx: 80, y: 62 };
      this.camX = 0;
      this.balloons = 6;
      this.blocks = 3;
      this.coins = 0;
      this.hits = 0;                // how many times you got wet
      this.wetAt = -9;
      this.throwAt = -9;
      this.flying = [];             // water balloons in the air
      this.splats = [];             // splashes on the ground / walls
      this.walls = {};              // built blocks: column → { n, hits, at }
      this.stormSaid = false;
      this.endAt = null;
      // three random friends to play with (not the captain – he is the host)
      const pool = MP.LINNAKE_CAST.slice(1).sort(() => Math.random() - 0.5).slice(0, 3);
      this.ops = pool.map((f, i) => ({
        f, x: 260 + i * 140 + rand(-20, 20), tx: 0, dropY: -20 - i * 25, wet: 0, out: false, outAt: 0,
        wetAt: -9, throwAnim: -9, nextThrow: MP.time + rand(9, 13) + i * 2, facing: -1, walkT: 0, walking: false, noseOff: false,
      }));
      for (const op of this.ops) op.tx = op.x;
      this.coinList = [];
      for (let i = 0; i < 14; i++) this.coinList.push({ x: 40 + i * 43 + rand(-8, 8), got: false });
      this.chests = [110, 250, 395, 545].map((x) => ({ x, open: false, openAt: -99 }));
      this.say('LINNAKE alkaa! Liidä alas muurille – napauta, mihin haluat laskeutua.', HOST, 160);
      MP.sfx.bling();
    },

    // a speech bubble over someone (stays until the next tap)
    say(text, who, x) {
      this.bubble = { text, who: who || null, x: x != null ? x : null, from: MP.time, until: Infinity };
    },

    // where the storm is now (everything left of l and right of r is stormy)
    storm() {
      if (this.phase !== 'play') return this.phase === 'end' ? { l: -50, r: WORLD + 50 } : { l: -50, r: WORLD + 50 };
      const k = MP.clamp((MP.time - this.landAt - STORM_START) / (STORM_END - STORM_START), 0, 1);
      return { l: -50 + (SAFE.l + 50) * k, r: WORLD + 50 - (WORLD + 50 - SAFE.r) * k };
    },

    col(x) { return Math.round(x / BLOCK); },
    wallHeight(x) { const w = this.walls[this.col(x)]; return w ? w.n : 0; },

    // ---------- doing things ----------
    build() {
      if (this.blocks <= 0) { this.say('Ei rakennuspalikoita! Avaa lahjalaatikko, niin saat lisää.'); MP.sfx.boing(); return; }
      const p = this.player;
      // build between you and the nearest friend, if there is one
      const near = this.ops.filter((o) => !o.out).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
      const dir = near ? Math.sign(near.x - p.x) || p.facing : p.facing;
      p.facing = dir;
      const col = this.col(p.x + dir * 16);
      const w = this.walls[col] || (this.walls[col] = { n: 0, hits: 0, at: 0 });
      if (w.n >= 3) { this.say('Tämä seinä on jo tosi korkea!'); return; }
      w.n++; w.hits = 0; w.at = MP.time;
      this.blocks--;
      MP.sfx.kick();
      if (!this.builtOnce) { this.builtOnce = true; this.say('Kops kops! Oma linnake! Vesipallot läiskähtävät seinään.'); }
    },

    throwAt_(op) {
      if (this.balloons <= 0) { this.say('Vesipallot loppuivat! Avaa lahjalaatikko – siellä on lisää.'); MP.sfx.boing(); return; }
      if (MP.time - this.throwAt < 0.45) return;
      const p = this.player;
      this.throwAt = MP.time;
      this.balloons--;
      p.stop();
      p.facing = op.x > p.x ? 1 : -1;
      this.flying.push({ mine: true, op, sx: p.x + p.facing * 6, sy: FLOOR - 36, from: MP.time, dur: 0.75, color: ['#4cc9f0', '#ff5d8f', '#7bd389', '#ffd23f'][this.balloons % 4] });
      MP.sfx.tap();
    },

    openChest(ch) {
      if (ch.open) return;
      ch.open = true;
      ch.openAt = MP.time;
      this.balloons += 4;
      this.blocks += 3;
      MP.sfx.bling();
      this.say('Lahjalaatikko! Sain 4 vesipalloa ja 3 rakennuspalikkaa!');
    },

    hitOp(op) {
      op.wet++;
      op.wetAt = MP.time;
      MP.sfx.boing();
      if (op.f.look === 'snowman') op.noseOff = true;
      if (op.wet >= 2) {
        op.out = true;
        op.outAt = MP.time;
        const left = this.ops.filter((o) => !o.out).length;
        this.say(op.f.wet + ' Olen ulkona – hyvä peli! ' + (left ? 'Jäljellä ' + left + '.' : ''), op.f, op.x);
        if (!left) this.win();
      } else {
        this.say(op.f.wet, op.f, op.x);
      }
    },

    hitMe() {
      this.hits++;
      this.wetAt = MP.time;
      MP.sfx.boing();
      this.say(this.hits === 1 ? 'Plits! Kastuin! Rakenna linnake suojaksi – napauta "Rakenna".' : ['Hups, märkää!', 'Plits! Hihii!', 'Kylmää vettä! Brrr!'][this.hits % 3]);
    },

    win() {
      this.phase = 'end';
      this.endAt = MP.time;
      this.flying = [];
      this.stars = this.hits <= 2 ? 3 : this.hits <= 5 ? 2 : 1;
      const tr = MP.state.treasures;
      const first = !tr.linnake;
      tr.linnake = { wins: ((tr.linnake && tr.linnake.wins) || 0) + 1, coins: Math.max(this.coins, (tr.linnake && tr.linnake.coins) || 0) };
      MP.save();
      this.player.walkTo(TOWER_X, () => { this.player.facing = 1; });
      // everyone comes back to dance around the tower
      this.ops.forEach((op, i) => { op.x = TOWER_X - 60 + i * 40 + (i >= 1 ? 40 : 0); op.tx = op.x; op.out = false; op.wetAt = -9; });
      MP.sfx.applause(2.5);
      this.say('VOITTO! Olet Linnakkeen mestari! ' + (first ? 'Kaikki tanssivat tornin luona!' : 'Taas voitto – ' + tr.linnake.wins + '. kerta!'), HOST, TOWER_X + 70);
    },

    leave() {
      MP.sfx.tap();
      MP.goTo(MP.scenes.china, { from: 'linnake' });
    },

    onTap(x, y) {
      if (MP.hit(BACK, x, y)) { this.leave(); return; }
      this.bubble = null;
      const wx = x + this.camX;
      if (this.phase === 'drop') {
        this.drop.tx = MP.clamp(wx, 30, WORLD - 30);
        MP.sfx.tap();
        return;
      }
      if (this.phase === 'end') {
        if (MP.time - this.endAt > 2 && MP.hit(AGAIN, x, y)) { MP.sfx.tap(); this.reset(); }
        return;
      }
      if (MP.hit(BUILD, x, y)) { this.build(); return; }
      // a friend? throw a water balloon
      const op = this.ops.find((o) => !o.out && o.dropY >= 0 && Math.abs(wx - o.x) < 13 && y > FLOOR - 55 && y < FLOOR + 4);
      if (op) { this.throwAt_(op); return; }
      // a gift box? walk there and open it
      const ch = this.chests.find((q) => !q.open && Math.abs(wx - q.x) < 14 && y > FLOOR - 30);
      if (ch) { this.player.walkTo(ch.x - 10 * Math.sign(ch.x - this.player.x || 1), () => this.openChest(ch)); return; }
      this.player.walkTo(wx);
    },

    // ---------- every frame ----------
    update(dt) {
      const t = MP.time, p = this.player;

      // gliding down at the start (the friends glide too)
      if (this.phase === 'drop') {
        const d = this.drop;
        d.y += 24 * dt;
        d.x += MP.clamp(d.tx - d.x, -60 * dt, 60 * dt);
        p.place(d.x, d.tx >= d.x ? 1 : -1);
        if (d.y >= FLOOR) {
          this.phase = 'play';
          this.landAt = t;
          p.place(d.x);
          MP.sfx.kick();
          this.say('Laskeuduin! Kerää kolikoita ja avaa lahjalaatikoita. Napauta kaveria, niin heität vesipallon!');
        }
      }
      for (const op of this.ops) if (op.dropY < 0) op.dropY = Math.min(0, op.dropY + (FLOOR + 20) / 4.2 * dt * (this.phase === 'drop' ? 1 : 2.5));

      p.update(dt);
      const storm = this.storm();

      if (this.phase === 'play') {
        // the storm pushes you towards the middle
        if (p.x < storm.l + 8 || p.x > storm.r - 8) {
          if (!p.walking) p.walkTo(MP.clamp(p.x, storm.l + 24, storm.r - 24));
          if (!this.stormSaid) { this.stormSaid = true; this.say('Myrsky tulee! Juostaan keskelle, tornin luo!'); }
        }
        // coins
        for (const cn of this.coinList) {
          if (!cn.got && Math.abs(cn.x - p.x) < 8) { cn.got = true; this.coins++; MP.sfx.bling(); }
        }
        // gift boxes come back after a while
        for (const ch of this.chests) if (ch.open && t - ch.openAt > 16) ch.open = false;

        // the friends walk around, and sometimes throw a water balloon at you
        for (const op of this.ops) {
          if (op.out || op.dropY < 0) continue;
          const lo = Math.max(storm.l + 20, 20), hi = Math.min(storm.r - 20, WORLD - 20);
          if (Math.abs(op.tx - op.x) < 1 || op.tx < lo || op.tx > hi) {
            if (Math.random() < dt * 0.8 || op.tx < lo || op.tx > hi) op.tx = MP.clamp(op.x + rand(-90, 90), lo, hi);
          }
          const dx = op.tx - op.x;
          op.walking = Math.abs(dx) > 1 && t - op.throwAnim > 0.6;
          if (op.walking) { op.x += Math.sign(dx) * Math.min(Math.abs(dx), 34 * dt); op.walkT += dt; op.facing = Math.sign(dx); }
          if (t > op.nextThrow && Math.abs(op.x - p.x) < 200 && Math.abs(op.x - p.x) > 20) {
            op.nextThrow = t + rand(5, 8);
            op.throwAnim = t;
            op.facing = p.x > op.x ? 1 : -1;
            this.flying.push({ mine: false, op, sx: op.x + op.facing * 6, sy: FLOOR - 36, tx: p.x, from: t, dur: 1.4, color: '#4cc9f0' });
          }
        }
      }

      // water balloons in the air
      for (const b of this.flying) {
        const u = (t - b.from) / b.dur;
        const tx = b.mine ? b.op.x : b.tx, ty = FLOOR - 22;
        b.x = MP.lerp(b.sx, tx, Math.min(u, 1));
        b.y = MP.lerp(b.sy, ty, Math.min(u, 1)) - Math.sin(Math.min(u, 1) * Math.PI) * (b.mine ? 30 : 38);
        if (!b.mine && u > 0.5) {
          // the friends' balloons splash on your linnake
          const w = this.walls[this.col(b.x)];
          if (w && w.n > 0 && b.y > FLOOR - w.n * BLOCK) {
            b.done = true;
            this.splats.push({ x: b.x, y: b.y, at: t });
            MP.sfx.tap();
            if (++w.hits >= 2) { w.n--; w.hits = 0; }
            if (!this.blockedOnce) { this.blockedOnce = true; this.say('Läiskis! Pallo osui linnakkeeseen – minä pysyin kuivana!'); }
            continue;
          }
        }
        if (u >= 1) {
          b.done = true;
          this.splats.push({ x: b.x, y: FLOOR - 2, at: t });
          if (b.mine) { if (!b.op.out && this.phase === 'play') this.hitOp(b.op); }
          else if (Math.abs(p.x - b.x) < 9 && this.phase === 'play') this.hitMe();
        }
      }
      this.flying = this.flying.filter((b) => !b.done);
      this.splats = this.splats.filter((s) => t - s.at < 0.8);

      // the camera follows you
      this.camX = MP.clamp(p.x - MP.W / 2, 0, WORLD - MP.W);
    },

    // ---------- drawing ----------
    draw(ctx) {
      const t = MP.time, cam = this.camX, p = this.player;
      const X = (wx) => wx - cam;

      // sky and far mountains
      const g = ctx.createLinearGradient(0, 0, 0, FLOOR);
      g.addColorStop(0, '#8fc8ec'); g.addColorStop(1, '#eef6f0');
      ctx.fillStyle = g; ctx.fillRect(0, 0, MP.W, MP.H);
      MP.draw('sun', ctx, 0, 0, { x: 280 - cam * 0.05, y: 24, r: 10 });
      ctx.fillStyle = '#9cc28a';
      ctx.beginPath(); ctx.moveTo(0, FLOOR);
      for (let x = 0; x <= MP.W; x += 6) ctx.lineTo(x, 100 - Math.abs(Math.sin((x + cam * 0.3) / 40)) * 30);
      ctx.lineTo(MP.W, FLOOR); ctx.closePath(); ctx.fill();
      // the wall goes on far away over the mountains
      ctx.strokeStyle = '#c8b898'; ctx.lineWidth = 3;
      ctx.beginPath();
      for (let x = 0; x <= MP.W; x += 6) { const y = 108 - Math.abs(Math.sin((x + cam * 0.3) / 40)) * 26; if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
      ctx.stroke();
      ctx.fillStyle = '#7aa86a'; ctx.fillRect(0, 125, MP.W, FLOOR - 125);

      // the watchtower in the middle
      const tx = X(TOWER_X);
      ctx.save(); ctx.lineWidth = 0.8; ctx.strokeStyle = O();
      ctx.fillStyle = '#a89878'; ctx.fillRect(tx - 34, FLOOR - 72, 68, 72); ctx.strokeRect(tx - 34, FLOOR - 72, 68, 72);
      ctx.fillStyle = '#6a5a4a'; MP.roundRect(ctx, tx - 10, FLOOR - 30, 20, 30, 9); ctx.fill(); ctx.stroke();
      for (let i = 0; i < 5; i++) { ctx.fillStyle = '#a89878'; ctx.fillRect(tx - 34 + i * 15, FLOOR - 78, 8, 6); ctx.strokeRect(tx - 34 + i * 15, FLOOR - 78, 8, 6); }
      ctx.fillStyle = '#d8342c';
      ctx.beginPath(); ctx.moveTo(tx - 44, FLOOR - 78); ctx.quadraticCurveTo(tx, FLOOR - 108, tx + 44, FLOOR - 78); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f2c230'; ctx.fillRect(tx - 2, FLOOR - 102, 4, 8);
      // the LINNAKE flag on top
      ctx.beginPath(); ctx.moveTo(tx, FLOOR - 96); ctx.lineTo(tx, FLOOR - 122); ctx.stroke();
      ctx.fillStyle = '#ff8a2a';
      ctx.beginPath(); ctx.moveTo(tx, FLOOR - 122); ctx.lineTo(tx + 18 + Math.sin(t * 5) * 2, FLOOR - 117); ctx.lineTo(tx, FLOOR - 112); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();

      // the top of the wall: battlements at the back, stones in front
      ctx.fillStyle = '#b8a888';
      for (let x = -((cam) % 20); x < MP.W; x += 20) { ctx.fillRect(x, FLOOR - 10, 12, 10); }
      ctx.fillStyle = '#c8b898'; ctx.fillRect(0, FLOOR - 3, MP.W, 6);
      ctx.fillStyle = '#a89878'; ctx.fillRect(0, FLOOR + 3, MP.W, MP.H - FLOOR);
      ctx.strokeStyle = 'rgba(90,70,50,0.35)'; ctx.lineWidth = 0.6;
      for (let r = 0; r < 3; r++) {
        const yy = FLOOR + 3 + r * 9;
        ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(MP.W, yy);
        for (let x = -((cam + r * 9) % 18); x < MP.W; x += 18) { ctx.moveTo(x, yy); ctx.lineTo(x, yy + 9); }
        ctx.stroke();
      }

      // coins and gift boxes
      for (const cn of this.coinList) {
        if (cn.got) continue;
        const cx = X(cn.x), cy = FLOOR - 9 + Math.sin(t * 3 + cn.x) * 1.5;
        ctx.save(); ctx.translate(cx, cy); ctx.scale(Math.cos(t * 3 + cn.x) * 0.5 + 0.6, 1);
        ctx.lineWidth = 0.6; ctx.strokeStyle = O(); ctx.fillStyle = '#ffd23f';
        circle(ctx, 0, 0, 3.4); ctx.fill(); ctx.stroke();
        ctx.restore();
      }
      for (const ch of this.chests) {
        const cx = X(ch.x);
        if (ch.open) {
          const u = t - ch.openAt;
          if (u < 1) MP.draw('sparkle', ctx, cx, FLOOR - 14 - u * 14, { r: 5 * (1 - u) + 0.1 });
          continue;
        }
        ctx.save(); ctx.lineWidth = 0.7; ctx.strokeStyle = O();
        ctx.fillStyle = '#7b5ce0'; ctx.fillRect(cx - 8, FLOOR - 12, 16, 11); ctx.strokeRect(cx - 8, FLOOR - 12, 16, 11);
        ctx.fillStyle = '#9b7cff'; ctx.fillRect(cx - 9, FLOOR - 15, 18, 4); ctx.strokeRect(cx - 9, FLOOR - 15, 18, 4);
        ctx.fillStyle = '#ffd23f'; ctx.fillRect(cx - 1.5, FLOOR - 15, 3, 14);
        ctx.restore();
        MP.draw('sparkle', ctx, cx + 8, FLOOR - 18 + Math.sin(t * 4 + ch.x) * 2, { r: 1.5 + Math.sin(t * 5 + ch.x) });
      }

      // your linnake: wooden blocks
      for (const k in this.walls) {
        const w = this.walls[k];
        const bx = X(+k * BLOCK);
        for (let i = 0; i < w.n; i++) {
          const pop = i === w.n - 1 ? Math.max(0, 1 - (t - w.at) / 0.25) : 0;
          const y0 = FLOOR - (i + 1) * BLOCK - pop * 10;
          ctx.save(); ctx.lineWidth = 0.7; ctx.strokeStyle = O();
          ctx.fillStyle = '#c8894a'; ctx.fillRect(bx - BLOCK / 2, y0, BLOCK, BLOCK); ctx.strokeRect(bx - BLOCK / 2, y0, BLOCK, BLOCK);
          ctx.strokeStyle = '#8a5a32';
          ctx.beginPath(); ctx.moveTo(bx - BLOCK / 2 + 1, y0 + 1); ctx.lineTo(bx + BLOCK / 2 - 1, y0 + BLOCK - 1); ctx.moveTo(bx + BLOCK / 2 - 1, y0 + 1); ctx.lineTo(bx - BLOCK / 2 + 1, y0 + BLOCK - 1); ctx.stroke();
          ctx.restore();
        }
      }

      // the friends
      for (const op of this.ops) {
        if (op.out) {
          // out of the game: a puff of confetti where they were
          const u = t - op.outAt;
          if (u < 0.8) MP.draw('sparkle', ctx, X(op.x), FLOOR - 20 - u * 20, { r: 8 * (1 - u) + 0.1, color: '#ffd23f' });
          continue;
        }
        const fy = FLOOR + Math.min(0, op.dropY);
        if (op.dropY < 0) drawGlider(ctx, X(op.x), fy, op.f.body);
        drawFighter(ctx, X(op.x), fy, op.f, {
          flip: op.facing < 0, walking: op.walking, t: op.walkT, wetAt: op.wetAt, noseOff: op.noseOff,
          throwing: t - op.throwAnim < 0.5 ? 1 : 0, laugh: t - op.wetAt < 2,
          dance: this.phase === 'end' ? t - this.endAt + op.x * 0.01 : null,
        });
      }

      // you
      const dropping = this.phase === 'drop';
      const py = dropping ? Math.min(FLOOR, this.drop.y) : FLOOR;
      if (dropping) drawGlider(ctx, X(p.x), py, '#ff8a2a');
      const dancing = this.phase === 'end' && !p.walking;
      const jump = dancing ? -Math.max(0, Math.sin((t - this.endAt) * 6)) * 8 : 0;
      p.draw(ctx, py + jump, cam, {
        armUp: dropping ? 0.9 : dancing ? 0.6 + Math.sin(t * 8) * 0.4 : (t - this.throwAt < 0.35 ? 0.9 : 0),
        mouth: dancing || t - this.wetAt < 1.5 ? 'open' : undefined,
      });
      // splashed?
      if (t - this.wetAt < 2.2) {
        const wu = t - this.wetAt;
        ctx.fillStyle = 'rgba(76,170,240,0.85)';
        for (let i = 0; i < 9; i++) {
          const a = i / 9 * Math.PI * 2;
          ellipse(ctx, X(p.x) + Math.cos(a) * (10 + wu * 14), FLOOR - 30 + Math.sin(a) * (7 + wu * 10) + wu * wu * 20, 1.1, 1.6); ctx.fill();
        }
      }

      // water balloons and splashes
      for (const b of this.flying) {
        if (b.x == null) continue;
        ctx.save(); ctx.lineWidth = 0.6; ctx.strokeStyle = O(); ctx.fillStyle = b.color;
        ellipse(ctx, X(b.x), b.y, 2.8, 3.3, t * 6); ctx.fill(); ctx.stroke();
        ctx.restore();
      }
      for (const s of this.splats) {
        const u = (t - s.at) / 0.8;
        ctx.fillStyle = 'rgba(76,170,240,' + (0.8 * (1 - u)) + ')';
        for (let i = 0; i < 7; i++) {
          const a = Math.PI + i / 6 * Math.PI;
          ellipse(ctx, X(s.x) + Math.cos(a) * u * 14, s.y + Math.sin(a) * u * 10 + u * u * 8, 1.3, 1.3); ctx.fill();
        }
      }

      // the storm: purple clouds and rain from both sides
      const st = this.storm();
      for (const [a, b] of [[-60, st.l], [st.r, WORLD + 60]]) {
        const x0 = X(a), x1 = X(b);
        if (x1 < 0 || x0 > MP.W || b - a < 2) continue;
        ctx.fillStyle = 'rgba(120,70,200,0.35)';
        ctx.fillRect(x0, 0, x1 - x0, MP.H);
        ctx.strokeStyle = 'rgba(220,200,255,0.6)'; ctx.lineWidth = 0.6;
        ctx.beginPath();
        for (let i = 0; i < 30; i++) {
          const rx = x0 + ((i * 37 + t * 40) % Math.max(1, x1 - x0)), ry = (i * 53 + t * 140) % MP.H;
          ctx.moveTo(rx, ry); ctx.lineTo(rx - 2, ry + 6);
        }
        ctx.stroke();
        // fluffy clouds along the edge
        const edge = a < 0 ? x1 : x0;
        ctx.fillStyle = 'rgba(150,100,220,0.75)';
        for (let i = 0; i < 6; i++) { circle(ctx, edge + Math.sin(t * 2 + i) * 3, 10 + i * 30, 12); ctx.fill(); }
      }

      // the counters at the top
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.strokeStyle = O(); ctx.lineWidth = 0.8;
      MP.roundRect(ctx, 196, 4, 120, 18, 6); ctx.fill(); ctx.stroke();
      ctx.lineWidth = 0.6;
      ctx.fillStyle = '#4cc9f0'; ellipse(ctx, 206, 13, 3.6, 4.2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#c8894a'; ctx.fillRect(237, 9, 8, 8); ctx.strokeRect(237, 9, 8, 8);
      ctx.fillStyle = '#ffd23f'; circle(ctx, 278, 13, 3.8); ctx.fill(); ctx.stroke();
      ctx.restore();
      MP.drawText(ctx, String(this.balloons), 212, 8, { size: 0.8, color: O() });
      MP.drawText(ctx, String(this.blocks), 248, 8, { size: 0.8, color: O() });
      MP.drawText(ctx, String(this.coins), 284, 8, { size: 0.8, color: O() });
      MP.drawText(ctx, 'LINNAKE', 160, 6, { size: 0.9, color: '#ff8a2a', align: 'center', outline: '#ffffff' });

      // the speech bubble
      const bb = this.bubble;
      if (bb && t >= bb.from) {
        let bx = X(p.x), by = (dropping ? py : FLOOR) - 50;
        if (bb.x != null) { bx = X(bb.x); by = FLOOR - 52; }
        if (bb.who === HOST && bb.x == null) { bx = 160; by = 60; }
        MP.drawBubble(ctx, bb.text, MP.clamp(bx, 30, MP.W - 30), by, { maxWidth: 170, size: 0.85 });
      }

      MP.drawButton(ctx, '◀ Kiina', BACK, { size: 0.8 });
      if (this.phase === 'play') MP.drawButton(ctx, 'Rakenna', BUILD, { size: 0.85, color: '#c8894a', shade: '#8a5a32', disabled: this.blocks <= 0 });

      // the end: stars and confetti
      if (this.phase === 'end') {
        const u = t - this.endAt;
        if (u < 5) MP.drawConfetti(ctx, u, 50);
        if (u > 1.2) {
          for (let i = 0; i < 3; i++) {
            const on = i < this.stars && u > 1.4 + i * 0.3;
            // a five-pointed star
            ctx.save();
            ctx.translate(128 + i * 32, 40);
            ctx.beginPath();
            for (let k = 0; k < 10; k++) {
              const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 4.4 : 10;
              ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
            }
            ctx.closePath();
            ctx.fillStyle = on ? '#ffd23f' : '#d8d8e0'; ctx.strokeStyle = O(); ctx.lineWidth = 1;
            ctx.fill(); ctx.stroke();
            ctx.restore();
          }
          MP.drawText(ctx, 'Kolikoita: ' + this.coins, 160, 52, { size: 0.7, color: O(), align: 'center', outline: '#ffffff' });
        }
        if (u > 2) MP.drawButton(ctx, 'Uudestaan', AGAIN, { size: 0.85 });
      }
    },
  };
})();
