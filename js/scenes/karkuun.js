// karkuun.js – KARKUUN! ("Run away!"), a running and chasing game.
// It starts from the start screen (the button in the top-left corner).
//   1. Choose your player from the Linnake characters (MP.LINNAKE_CAST).
//   2. Run along the Great Wall of China. Slow Tung-Tungs come after you!
//   3. Go down the stairs at the end of the wall to the big grass field.
//   4. On the field the Tung-Tungs chase everybody. They are slow – keep running!
//      If a Tung-Tung touches you, POOF: you turn into a Tung-Tung too.
//      Then you can chase the others and turn them into Tung-Tungs.
//   5. When the time runs out: "Selvisit!" and stars.
// The Tung-Tung is our own silly wooden drum creature that drums "tung tung tung".
// Hold your finger on the screen: your character runs towards it.
window.MP = window.MP || {};

(function () {
  const MP = window.MP;
  const O = () => MP.COLORS.outline;

  // ---------- numbers you can change ----------
  const WALL_LEN = 560;          // how long the run along the wall is
  const WALL_FLOOR = 150;        // the top of the wall, where everyone runs
  const FIELD_TIME = 60;         // seconds on the grass field
  const RUN_SPEED = 62;          // how fast you run
  const FRIEND_SPEED = 44;       // how fast the other runners are
  const TUNG_SPEED = 17;         // how fast the Tung-Tungs walk (slow!)
  const CATCH = 9;               // how close a Tung-Tung must be to touch you
  const FIELD = { l: 14, r: 306, t: 78, b: 170 };   // where you can run on the field

  // ---------- buttons ----------
  const BACK = { x: 4, y: 4, w: 30, h: 18 };
  const RESTART = { x: 254, y: 4, w: 62, h: 18 };
  const AGAIN = { x: 110, y: 120, w: 100, h: 24 };
  const PICK_START = { x: 120, y: 154, w: 80, h: 22 };

  // ---------------------------------------------------------------------------
  // THE TUNG-TUNG: a round wooden drum with little legs, big eyes and a drumstick.
  // (x, y) = feet. o = { s, t, walking, flip, band (a scarf color: who it was), poof }
  // ---------------------------------------------------------------------------
  function drawTung(c, x, y, o) {
    o = o || {};
    const t = MP.time;
    const s = o.s || 1;
    const sw = o.walking ? Math.sin(t * 7 + x) : 0;
    c.save();
    c.translate(x, y - Math.abs(sw) * 0.8 * s);
    c.scale(o.flip ? -s : s, s);
    c.rotate(sw * 0.06);                       // a wobbly walk
    c.lineWidth = 0.7;
    c.strokeStyle = O();
    c.lineJoin = 'round';
    // legs
    for (const side of [-1, 1]) {
      c.save();
      c.translate(side * 3.5, -6);
      c.rotate(side * sw * 0.4);
      MP.roundRect(c, -1.5, 0, 3, 6, 1.4); c.fillStyle = '#8a5a32'; c.fill(); c.stroke();
      c.beginPath(); c.ellipse(1, 6, 2.6, 1.5, 0, 0, Math.PI * 2); c.fillStyle = '#5a3a22'; c.fill(); c.stroke();
      c.restore();
    }
    // the drum body
    MP.roundRect(c, -9, -28, 18, 23, 4); c.fillStyle = '#d09a5a'; c.fill(); c.stroke();
    c.save();
    MP.roundRect(c, -9, -28, 18, 23, 4); c.clip();
    c.strokeStyle = 'rgba(110,70,35,0.45)'; c.lineWidth = 0.6;
    c.beginPath(); for (const sx of [-5, -1.5, 2, 5.5]) { c.moveTo(sx, -28); c.lineTo(sx, -5); } c.stroke();
    c.fillStyle = '#6a4a2a';
    c.fillRect(-10, -25, 20, 2); c.fillRect(-10, -10, 20, 2);     // the metal hoops
    if (o.band) { c.fillStyle = o.band; c.fillRect(-10, -12.5, 20, 3); }   // who it was before
    c.restore();
    // the drum skin on top
    c.beginPath(); c.ellipse(0, -28, 9, 2.6, 0, 0, Math.PI * 2); c.fillStyle = '#f6efe2'; c.fill(); c.stroke();
    // the face: big eyes and a happy mouth
    for (const ex of [-3.4, 3.4]) {
      c.beginPath(); c.ellipse(ex, -19, 2.6, 3.1, 0, 0, Math.PI * 2); c.fillStyle = '#ffffff'; c.fill(); c.stroke();
      c.beginPath(); c.arc(ex + 0.7, -18.5, 1.25, 0, Math.PI * 2); c.fillStyle = '#2b2340'; c.fill();
    }
    c.beginPath(); c.arc(0, -15, 2.6, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
    // the arm with the drumstick: tung tung tung on the drum skin
    const hit = Math.abs(Math.sin(t * 9 + x * 0.1));
    c.save();
    c.translate(8.5, -18);
    c.rotate(-0.6 - hit * 0.9);
    c.lineWidth = 1.6; c.strokeStyle = '#8a5a32';
    c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -8); c.stroke();
    c.lineWidth = 0.7; c.strokeStyle = O();
    c.beginPath(); c.moveTo(0, -7); c.lineTo(0, -15); c.lineWidth = 1.3; c.strokeStyle = '#f2e2c0'; c.stroke();
    c.beginPath(); c.arc(0, -15.5, 1.5, 0, Math.PI * 2); c.fillStyle = '#ff5d8f'; c.fill(); c.lineWidth = 0.6; c.strokeStyle = O(); c.stroke();
    c.restore();
    c.restore();
    // the poof cloud when someone turns into a Tung-Tung
    if (o.poof != null && o.poof < 0.8) {
      const u = o.poof / 0.8;
      c.save();
      c.globalAlpha = 1 - u;
      c.fillStyle = '#f2e2c0';
      for (let i = 0; i < 7; i++) {
        const a = i / 7 * Math.PI * 2;
        c.beginPath(); c.arc(x + Math.cos(a) * 14 * u * s, y - 14 * s + Math.sin(a) * 10 * u * s, (5 - 3 * u) * s, 0, Math.PI * 2); c.fill();
      }
      c.restore();
    }
  }
  MP.drawTung = drawTung;

  // a little tree, a bush or a flower on the field (drawn by y, like the people)
  function drawThing(c, th, s) {
    c.save();
    c.lineWidth = 0.7; c.strokeStyle = O();
    if (th.kind === 'tree') {
      c.fillStyle = '#8b5a2b'; c.fillRect(th.x - 2 * s, th.y - 16 * s, 4 * s, 16 * s); c.strokeRect(th.x - 2 * s, th.y - 16 * s, 4 * s, 16 * s);
      c.fillStyle = '#4caf50';
      for (const [dx, dy, r] of [[0, -28, 11], [-8, -21, 8], [8, -21, 8]]) { c.beginPath(); c.arc(th.x + dx * s, th.y + dy * s, r * s, 0, Math.PI * 2); c.fill(); c.stroke(); }
    } else if (th.kind === 'bush') {
      c.fillStyle = '#5bb04a';
      for (const [dx, r] of [[-5, 5], [5, 5], [0, 7]]) { c.beginPath(); c.arc(th.x + dx * s, th.y - r * s, r * s, 0, Math.PI * 2); c.fill(); c.stroke(); }
    } else {
      c.strokeStyle = '#3f8f3a'; c.beginPath(); c.moveTo(th.x, th.y); c.lineTo(th.x, th.y - 5 * s); c.stroke();
      c.fillStyle = th.color; c.beginPath(); c.arc(th.x, th.y - 5.5 * s, 1.8 * s, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  }

  // how big something is on the field: far away (top) is smaller
  const fieldScale = (y) => 0.55 + (y - FIELD.t) / (FIELD.b - FIELD.t) * 0.45;

  // the chosen hero (remembered for the next time)
  function hero() {
    const id = MP.state.karkuunHero;
    return MP.LINNAKE_CAST.find((f) => f.id === id) || MP.LINNAKE_CAST[0];
  }

  // a five-pointed star
  function star(c, x, y, on) {
    c.save();
    c.translate(x, y);
    c.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 4.4 : 10;
      c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    c.closePath();
    c.fillStyle = on ? '#ffd23f' : '#d8d8e0'; c.strokeStyle = O(); c.lineWidth = 1;
    c.fill(); c.stroke();
    c.restore();
  }

  // ===========================================================================
  // 1. CHOOSE YOUR PLAYER
  // ===========================================================================
  const pickCard = (i) => ({ x: 14 + (i % 4) * 75, y: 30 + Math.floor(i / 4) * 61, w: 68, h: 57 });

  MP.scenes.karkuunPick = {
    noRestart: true,

    enter() {
      this.selected = hero().id;
      this.pickedAt = MP.time;
    },

    onTap(x, y) {
      if (MP.hit(BACK, x, y)) { MP.sfx.tap(); MP.goTo(MP.scenes.start, { mode: 'choose' }); return; }
      MP.LINNAKE_CAST.forEach((f, i) => {
        if (MP.hit(pickCard(i), x, y)) {
          this.selected = f.id;
          this.pickedAt = MP.time;
          MP.sfx.tap();
        }
      });
      if (MP.hit(PICK_START, x, y)) {
        MP.state.karkuunHero = this.selected;
        MP.save();
        MP.sfx.bling();
        MP.goTo(MP.scenes.karkuun);
      }
    },

    draw(ctx) {
      const g = ctx.createLinearGradient(0, 0, 0, MP.H);
      g.addColorStop(0, '#8fc8ec'); g.addColorStop(1, '#bfe6a8');
      ctx.fillStyle = g; ctx.fillRect(0, 0, MP.W, MP.H);
      MP.drawText(ctx, 'KARKUUN! Valitse pelaaja', MP.W / 2, 8, { size: 1.15, color: '#ffffff', outline: '#2b2340', align: 'center' });
      MP.LINNAKE_CAST.forEach((f, i) => {
        const r = pickCard(i);
        const sel = this.selected === f.id;
        ctx.save();
        ctx.lineWidth = sel ? 2.4 : 0.8;
        ctx.strokeStyle = sel ? '#ffd23f' : '#2b2340';
        ctx.fillStyle = sel ? '#fff7e0' : 'rgba(255,255,255,0.75)';
        MP.roundRect(ctx, r.x, r.y, r.w, r.h, 7); ctx.fill(); ctx.stroke();
        ctx.restore();
        MP.drawLinnakeHero(ctx, r.x + r.w / 2, r.y + r.h - 12, f, { s: 1.05, dance: sel ? MP.time - this.pickedAt : null });
        MP.drawText(ctx, f.name, r.x + r.w / 2, r.y + r.h - 10, { size: f.name.length > 12 ? 0.55 : 0.7, color: '#2b2340', align: 'center' });
      });
      MP.drawButton(ctx, '◀', BACK, { size: 0.9 });
      MP.drawButton(ctx, 'Aloita', PICK_START, { size: 1.2 });
    },
  };

  // ===========================================================================
  // 2. THE GAME: the wall, then the grass field
  // ===========================================================================
  const rand = (a, b) => a + Math.random() * (b - a);

  MP.scenes.karkuun = {
    noRestart: true,

    // params.field: start right on the grass field (a shortcut for testing)
    enter(params) {
      this.reset();
      if (params && params.field) this.toField();
    },

    // Everything back to the start (the restart button calls this too)
    reset() {
      const me = hero();
      this.phase = 'wall';           // 'wall', 'field' or 'end'
      this.t0 = MP.time;
      this.camX = 0;
      this.bubble = null;
      this.drumAt = 0;
      this.caughtByMe = 0;
      // everybody: the player, three friends and the Tung-Tungs
      this.me = { f: me, x: 60, y: WALL_FLOOR, tung: false, facing: 1, walking: false, me: true };
      const friends = MP.LINNAKE_CAST.filter((f) => f.id !== me.id).sort(() => Math.random() - 0.5).slice(0, 3);
      this.friends = friends.map((f, i) => ({ f, x: 110 + i * 40, y: WALL_FLOOR, tung: false, facing: 1, walking: true }));
      this.tungs = [
        { x: -30, y: WALL_FLOOR, tung: true, facing: 1, walking: true },
        { x: -70, y: WALL_FLOOR, tung: true, facing: 1, walking: true },
      ];
      this.say('Karkuun! Tung-Tungit tulevat! Pidä sormea ruudulla, niin juokset sinne. Juokse muurin loppuun asti!');
      MP.sfx.bling();
    },

    say(text, who) {
      this.bubble = { text, who: who || null, from: MP.time, until: Infinity };   // stays until tapped
    },

    everyone() {
      return [this.me].concat(this.friends, this.tungs);
    },

    // ---------- the grass field ----------
    toField() {
      this.phase = 'field';
      this.fieldAt = MP.time;
      this.me.x = 160; this.me.y = 150;
      const spots = [[60, 130], [260, 135], [110, 104]];
      this.friends.forEach((p, i) => { p.x = spots[i][0]; p.y = spots[i][1]; p.tx = p.x; p.ty = p.y; });
      // the Tung-Tungs come down the stairs at the back
      this.tungs = [
        { x: 140, y: FIELD.t + 2, tung: true, facing: 1, walking: true },
        { x: 185, y: FIELD.t + 2, tung: true, facing: -1, walking: true },
      ];
      // anyone who was already caught on the wall stays a Tung-Tung
      for (const p of [this.me].concat(this.friends)) if (p.tung) this.tungs.push(p);
      this.thirdComing = true;
      this.things = [
        { kind: 'tree', x: 40, y: 98 }, { kind: 'tree', x: 285, y: 104 }, { kind: 'bush', x: 230, y: 142 },
        { kind: 'bush', x: 70, y: 160 }, { kind: 'tree', x: 250, y: 170 },
      ];
      for (let i = 0; i < 22; i++) this.things.push({ kind: 'flower', x: rand(10, 310), y: rand(84, 176), color: ['#ff8fc0', '#ffd23f', '#ffffff', '#c084fc'][i % 4] });
      this.say(this.me.tung
        ? 'Niitty! Olet Tung-Tung – ota muut kiinni!'
        : 'Niitty! Tung-Tungit ovat hitaita – juokse karkuun minuutin ajan!');
      MP.sfx.bling();
    },

    // someone turns into a Tung-Tung
    catchOne(p, byMe) {
      p.tung = true;
      p.poofAt = MP.time;
      if (!p.me) p.wasFriend = true;
      if (this.tungs.indexOf(p) < 0) this.tungs.push(p);
      MP.sfx.boing();
      if (p.me) {
        this.say('POKS! Sinusta tuli Tung-Tung! Tung tung tung! Nyt sinä jahtaat muita!');
      } else {
        if (byMe) this.caughtByMe++;
        this.say('POKS! ' + p.f.name + ' muuttui Tung-Tungiksi!', p);
      }
      const runnersLeft = [this.me].concat(this.friends).filter((q) => !q.tung).length;
      if (runnersLeft === 0) this.finish();
    },

    finish() {
      if (this.phase === 'end') return;
      this.phase = 'end';
      this.endAt = MP.time;
      this.me.walking = false;
      const left = this.friends.filter((q) => !q.tung).length;
      if (!this.me.tung) {
        this.stars = 3;
        this.endText = 'SELVISIT! Tung-Tungit eivät saaneet sinua kiinni!';
        MP.sfx.applause(2.5);
      } else {
        this.stars = Math.min(3, 1 + this.caughtByMe);
        this.endText = left === 0 ? 'Kaikista tuli Tung-Tungeja! Tung tung tung!' : 'Aika loppui! Sinä nappasit ' + this.caughtByMe + '.';
        MP.sfx.tune();
      }
      const tr = MP.state.treasures;
      tr.karkuun = { rounds: ((tr.karkuun && tr.karkuun.rounds) || 0) + 1, best: Math.max(this.stars, (tr.karkuun && tr.karkuun.best) || 0) };
      MP.save();
      this.bubble = null;
    },

    // ---------- taps and the finger ----------
    onTap(x, y) {
      if (MP.hit(BACK, x, y)) { MP.sfx.tap(); MP.goTo(MP.scenes.karkuunPick); return; }
      if (MP.hit(RESTART, x, y)) { MP.sfx.tap(); this.reset(); return; }
      if (this.phase === 'end' && MP.time - this.endAt > 1.5 && MP.hit(AGAIN, x, y)) { MP.sfx.tap(); this.reset(); }
    },

    // the finger is on a button (then the character does not run there)
    onButton(x, y) {
      return MP.hit(BACK, x, y) || MP.hit(RESTART, x, y);
    },

    update(dt) {
      const t = MP.time;
      const me = this.me;
      const fingerDown = MP.pointer.down && !this.onButton(MP.pointer.x, MP.pointer.y);
      me.walking = false;
      if (this.phase === 'end') {
        for (const p of this.everyone()) p.walking = false;
        return;
      }
      const mySpeed = me.tung ? TUNG_SPEED * 2.8 : RUN_SPEED;

      if (this.phase === 'wall') {
        // --- you: run towards the finger ---
        if (fingerDown) {
          const tx = MP.pointer.x + this.camX;
          const d = tx - me.x;
          if (Math.abs(d) > 2) {
            me.facing = Math.sign(d);
            me.x += me.facing * Math.min(Math.abs(d), mySpeed * dt);
            me.walking = true;
          }
        }
        me.x = MP.clamp(me.x, 10, WALL_LEN);
        // --- the friends run to the end of the wall and go down the stairs ---
        for (const p of this.friends) {
          if (p.tung) continue;
          if (p.x < WALL_LEN - 10) { p.x += FRIEND_SPEED * 0.8 * dt; p.walking = true; } else p.walking = false;
        }
        // --- the Tung-Tungs walk slowly after you ---
        for (const tg of this.tungs) {
          if (tg.me) continue;
          if (t - this.t0 < 2) { tg.walking = false; continue; }   // they wait a moment at the start
          const target = me.tung ? null : me;
          if (!target) { tg.walking = false; continue; }
          tg.facing = Math.sign(target.x - tg.x) || 1;
          tg.x += tg.facing * TUNG_SPEED * 1.4 * dt;
          tg.walking = true;
          if (!me.tung && Math.abs(tg.x - me.x) < CATCH) this.catchOne(me);
        }
        // tung tung tung when one is close
        this.drum(this.tungs.some((tg) => !tg.me && Math.abs(tg.x - me.x) < 90));
        // the camera follows you
        this.camX = MP.clamp(me.x - 120, 0, WALL_LEN + 40 - MP.W);
        // down the stairs to the field
        if (me.x >= WALL_LEN - 6) this.toField();
        return;
      }

      // ===== the field =====
      const runners = [me].concat(this.friends).filter((p) => !p.tung);
      // a third Tung-Tung comes down the stairs after 20 seconds
      if (this.thirdComing && t - this.fieldAt > 20) {
        this.thirdComing = false;
        this.tungs.push({ x: 160, y: FIELD.t + 2, tung: true, facing: 1, walking: true, poofAt: t });
        this.say('Tung tung tung! Yksi Tung-Tung lisää tuli portaita alas!');
      }
      // --- you ---
      if (fingerDown) {
        const dx = MP.pointer.x - me.x, dy = MP.pointer.y - me.y;
        const d = Math.hypot(dx, dy);
        if (d > 2) {
          const step = Math.min(d, mySpeed * dt);
          me.x += dx / d * step;
          me.y += dy / d * step;
          if (Math.abs(dx) > 1) me.facing = Math.sign(dx);
          me.walking = true;
        }
      }
      me.x = MP.clamp(me.x, FIELD.l, FIELD.r);
      me.y = MP.clamp(me.y, FIELD.t, FIELD.b);
      // you as a Tung-Tung: touch the others to catch them
      if (me.tung) {
        for (const p of this.friends) {
          if (!p.tung && Math.hypot(p.x - me.x, p.y - me.y) < CATCH + 2) this.catchOne(p, true);
        }
      }
      // --- the friends run away from the nearest Tung-Tung ---
      for (const p of this.friends) {
        if (p.tung) continue;
        let near = null, nd = 1e9;
        for (const tg of this.tungs) {
          const d = Math.hypot(tg.x - p.x, tg.y - p.y);
          if (d < nd) { nd = d; near = tg; }
        }
        let vx = 0, vy = 0;
        if (near && nd < 70) {
          vx = (p.x - near.x) / nd; vy = (p.y - near.y) / nd;
          // don't get stuck by the edges: turn towards the middle a little
          vx += (160 - p.x) / 300; vy += (125 - p.y) / 150;
        } else {
          // wander around
          if (!p.tx || Math.hypot(p.tx - p.x, p.ty - p.y) < 4) { p.tx = rand(FIELD.l + 20, FIELD.r - 20); p.ty = rand(FIELD.t + 10, FIELD.b - 10); }
          vx = p.tx - p.x; vy = p.ty - p.y;
        }
        const len = Math.hypot(vx, vy) || 1;
        const sp = near && nd < 70 ? FRIEND_SPEED : FRIEND_SPEED * 0.4;
        p.x = MP.clamp(p.x + vx / len * sp * dt, FIELD.l, FIELD.r);
        p.y = MP.clamp(p.y + vy / len * sp * dt, FIELD.t, FIELD.b);
        if (Math.abs(vx) > 0.05) p.facing = Math.sign(vx);
        p.walking = true;
      }
      // --- the Tung-Tungs walk slowly to the nearest runner ---
      const tungSpeed = TUNG_SPEED + (t - this.fieldAt) * 0.12;    // a little faster as time goes
      for (const tg of this.tungs) {
        if (tg.me) continue;
        let near = null, nd = 1e9;
        for (const r of runners) {
          const d = Math.hypot(r.x - tg.x, r.y - tg.y);
          if (d < nd) { nd = d; near = r; }
        }
        if (!near) { tg.walking = false; continue; }
        tg.x += (near.x - tg.x) / nd * tungSpeed * dt;
        tg.y += (near.y - tg.y) / nd * tungSpeed * dt;
        tg.facing = near.x > tg.x ? 1 : -1;
        tg.walking = true;
        if (nd < CATCH && !near.tung) this.catchOne(near, false);
      }
      this.drum(!me.tung && this.tungs.some((tg) => !tg.me && Math.hypot(tg.x - me.x, tg.y - me.y) < 50));
      if (t - this.fieldAt >= FIELD_TIME) this.finish();
    },

    // the drum sound: tung… tung… tung… when a Tung-Tung is close
    drum(close) {
      if (!close || MP.time - this.drumAt < 0.45) return;
      this.drumAt = MP.time;
      MP.sfx.kick();
    },

    // ---------- drawing ----------
    drawPerson(c, p, x, y, s) {
      if (p.tung) {
        drawTung(c, x, y, { s, walking: p.walking, flip: p.facing < 0, band: p.f ? p.f.body : null, poof: p.poofAt != null ? MP.time - p.poofAt : null });
      } else {
        const dance = this.phase === 'end' && !p.tung ? MP.time - this.endAt : null;
        MP.drawLinnakeHero(c, x, y, p.f, { s, walking: p.walking, flip: p.facing < 0, dance });
      }
      // a yellow arrow over you, so you know who you are
      if (p.me) {
        const ay = y - (p.tung ? 36 : 44) * s + Math.sin(MP.time * 5) * 1.5;
        c.save();
        c.fillStyle = '#ffd23f'; c.strokeStyle = O(); c.lineWidth = 0.7;
        c.beginPath(); c.moveTo(x - 4, ay - 5); c.lineTo(x + 4, ay - 5); c.lineTo(x, ay); c.closePath(); c.fill(); c.stroke();
        c.restore();
      }
    },

    drawWall(ctx) {
      const t = MP.time, cam = this.camX;
      const X = (wx) => wx - cam;
      const g = ctx.createLinearGradient(0, 0, 0, WALL_FLOOR);
      g.addColorStop(0, '#8fc8ec'); g.addColorStop(1, '#eef6f0');
      ctx.fillStyle = g; ctx.fillRect(0, 0, MP.W, MP.H);
      MP.draw('sun', ctx, 0, 0, { x: 280 - cam * 0.05, y: 24, r: 10 });
      ctx.fillStyle = '#9cc28a';
      ctx.beginPath(); ctx.moveTo(0, WALL_FLOOR);
      for (let x = 0; x <= MP.W; x += 6) ctx.lineTo(x, 100 - Math.abs(Math.sin((x + cam * 0.3) / 40)) * 30);
      ctx.lineTo(MP.W, WALL_FLOOR); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#7aa86a'; ctx.fillRect(0, 125, MP.W, WALL_FLOOR - 125);
      // the watchtower where the Tung-Tungs come from
      const tx = X(0);
      if (tx > -60) {
        ctx.save(); ctx.lineWidth = 0.8; ctx.strokeStyle = O();
        ctx.fillStyle = '#a89878'; ctx.fillRect(tx - 34, WALL_FLOOR - 72, 50, 72); ctx.strokeRect(tx - 34, WALL_FLOOR - 72, 50, 72);
        ctx.fillStyle = '#4a3a2a'; MP.roundRect(ctx, tx - 18, WALL_FLOOR - 30, 20, 30, 9); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#d8342c';
        ctx.beginPath(); ctx.moveTo(tx - 42, WALL_FLOOR - 72); ctx.quadraticCurveTo(tx - 9, WALL_FLOOR - 100, tx + 24, WALL_FLOOR - 72); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
      }
      // the top of the wall
      ctx.fillStyle = '#b8a888';
      for (let x = -(cam % 20); x < MP.W; x += 20) if (x + cam < WALL_LEN + 4) ctx.fillRect(x, WALL_FLOOR - 10, 12, 10);
      const endX = X(WALL_LEN + 10);
      ctx.fillStyle = '#c8b898'; ctx.fillRect(0, WALL_FLOOR - 3, Math.min(MP.W, endX), 6);
      ctx.fillStyle = '#a89878'; ctx.fillRect(0, WALL_FLOOR + 3, Math.min(MP.W, endX), MP.H - WALL_FLOOR);
      // the stairs down to the grass field at the end
      if (endX < MP.W) {
        ctx.fillStyle = '#7cc56b'; ctx.fillRect(endX, 160, MP.W - endX, 20);
        ctx.save(); ctx.lineWidth = 0.7; ctx.strokeStyle = O();
        for (let i = 0; i < 4; i++) { ctx.fillStyle = '#c8b898'; ctx.fillRect(endX + i * 6, WALL_FLOOR - 3 + i * 4, 8, 4); ctx.strokeRect(endX + i * 6, WALL_FLOOR - 3 + i * 4, 8, 4); }
        // the sign
        ctx.fillStyle = '#8b5a2b'; ctx.fillRect(endX - 22, WALL_FLOOR - 34, 2, 24);
        ctx.fillStyle = '#fff7e0'; MP.roundRect(ctx, endX - 44, WALL_FLOOR - 44, 46, 13, 3); ctx.fill(); ctx.stroke();
        ctx.restore();
        MP.drawText(ctx, 'Niitty →', endX - 21, WALL_FLOOR - 42, { size: 0.75, color: '#2b2340', align: 'center' });
      }
      ctx.strokeStyle = 'rgba(90,70,50,0.35)'; ctx.lineWidth = 0.6;
      for (let r = 0; r < 3; r++) {
        const yy = WALL_FLOOR + 3 + r * 9;
        ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(Math.min(MP.W, endX), yy); ctx.stroke();
      }
      // everyone on the wall
      for (const p of this.friends.concat(this.tungs, [this.me])) {
        if (!p.tung && !p.me && p.x >= WALL_LEN - 10) continue;     // went down the stairs already
        this.drawPerson(ctx, p, X(p.x), WALL_FLOOR, 1);
      }
      // how far it is: a little bar at the top
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.strokeStyle = O(); ctx.lineWidth = 0.7;
      MP.roundRect(ctx, 100, 8, 120, 8, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ff8a2a'; MP.roundRect(ctx, 100, 8, 120 * MP.clamp(this.me.x / WALL_LEN, 0.05, 1), 8, 4); ctx.fill();
      ctx.restore();
    },

    drawField(ctx) {
      const t = MP.time;
      // the sky, the Great Wall far away and the grass
      const g = ctx.createLinearGradient(0, 0, 0, 70);
      g.addColorStop(0, '#8fc8ec'); g.addColorStop(1, '#eef6f0');
      ctx.fillStyle = g; ctx.fillRect(0, 0, MP.W, 72);
      MP.draw('sun', ctx, 0, 0, { x: 40, y: 22, r: 10 });
      ctx.fillStyle = '#9cc28a';
      ctx.beginPath(); ctx.moveTo(0, 72);
      for (let x = 0; x <= MP.W; x += 6) ctx.lineTo(x, 50 - Math.abs(Math.sin(x / 45)) * 18);
      ctx.lineTo(MP.W, 72); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#b8a888'; ctx.lineWidth = 4;
      ctx.beginPath();
      for (let x = 0; x <= MP.W; x += 6) { const y = 58 - Math.abs(Math.sin(x / 45)) * 14; if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
      ctx.stroke();
      const grass = ctx.createLinearGradient(0, 66, 0, MP.H);
      grass.addColorStop(0, '#8fd17a'); grass.addColorStop(1, '#5fb04f');
      ctx.fillStyle = grass; ctx.fillRect(0, 66, MP.W, MP.H - 66);
      // the stairs from the wall in the back
      ctx.save(); ctx.lineWidth = 0.6; ctx.strokeStyle = O();
      for (let i = 0; i < 4; i++) { ctx.fillStyle = '#c8b898'; ctx.fillRect(150 + i * 1, 58 + i * 4, 20 - i * 2, 4); ctx.strokeRect(150 + i * 1, 58 + i * 4, 20 - i * 2, 4); }
      ctx.restore();
      // everyone and everything, sorted so the ones in front are drawn last
      const list = this.things.map((th) => ({ y: th.y, th }));
      for (const p of [this.me].concat(this.friends, this.tungs.filter((q) => !q.me && !q.wasFriend))) list.push({ y: p.y, p });
      list.sort((a, b) => a.y - b.y);
      for (const it of list) {
        const s = fieldScale(it.y);
        if (it.th) { drawThing(ctx, it.th, s); continue; }
        // a little shadow on the grass
        ctx.fillStyle = 'rgba(30,60,30,0.25)';
        ctx.beginPath(); ctx.ellipse(it.p.x, it.p.y, 8 * s, 2.4 * s, 0, 0, Math.PI * 2); ctx.fill();
        this.drawPerson(ctx, it.p, it.p.x, it.p.y, s);
      }
      // the clock: how many seconds are left
      if (this.phase === 'field') {
        const left = Math.max(0, Math.ceil(FIELD_TIME - (t - this.fieldAt)));
        ctx.save();
        ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.strokeStyle = O(); ctx.lineWidth = 0.8;
        MP.roundRect(ctx, 136, 4, 48, 18, 6); ctx.fill(); ctx.stroke();
        ctx.restore();
        MP.drawText(ctx, 'Aika ' + left, 160, 8, { size: 0.9, color: left <= 10 ? '#d8342c' : '#2b2340', align: 'center' });
      }
    },

    draw(ctx) {
      if (this.phase === 'wall') this.drawWall(ctx);
      else this.drawField(ctx);

      // the speech bubble (stays until tapped)
      const bb = this.bubble;
      if (bb && MP.time >= bb.from) {
        const p = bb.who || this.me;
        const sx = this.phase === 'wall' ? p.x - this.camX : p.x;
        const sy = this.phase === 'wall' ? WALL_FLOOR - 52 : p.y - 46 * fieldScale(p.y);
        MP.drawBubble(ctx, bb.text, MP.clamp(sx, 40, MP.W - 40), MP.clamp(sy, 40, 150), { maxWidth: 170, size: 0.8 });
      }

      MP.drawButton(ctx, '◀', BACK, { size: 0.9 });
      MP.drawButton(ctx, '↻ Alusta', RESTART, { size: 0.8, color: '#4a78c8', shade: '#2b4f8a' });

      // the end: stars, confetti and "Uudestaan"
      if (this.phase === 'end') {
        const u = MP.time - this.endAt;
        if (!this.me.tung && u < 5) MP.drawConfetti(ctx, u, 50);
        ctx.save();
        ctx.fillStyle = 'rgba(255,247,224,0.92)'; ctx.strokeStyle = O(); ctx.lineWidth = 1;
        MP.roundRect(ctx, 50, 26, 220, 124, 10); ctx.fill(); ctx.stroke();
        ctx.restore();
        const lines = MP.wrapText(this.endText, 200, 1);
        lines.forEach((ln, i) => MP.drawText(ctx, ln, 160, 34 + i * 11, { size: 1, color: '#2b2340', align: 'center' }));
        for (let i = 0; i < 3; i++) star(ctx, 128 + i * 32, 96, i < this.stars && u > 0.4 + i * 0.3);
        if (u > 1.5) MP.drawButton(ctx, 'Uudestaan', AGAIN, { size: 1 });
      }
    },
  };
})();
