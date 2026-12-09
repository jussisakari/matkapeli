// toyplay.js – PLAYTIME with the panda and the penguin toys.
// Tap the panda or the penguin toy in your room and they come alive on the rug!
//   Ruoki  – the panda gets bamboo, the penguin gets a fish (nam nam!)
//   Temppu – the panda rolls a somersault, the penguin slides on its belly
//   Pallo  – throw the ball: they race to bring it back
//   Tap a toy to pet it: little hearts.
// "Takaisin" and they are toys again in your room.
window.MP = window.MP || {};

(function () {
  const MP = window.MP;
  const O = () => MP.COLORS.outline;

  const FLOOR = 150;
  const SIZE = 3;                     // how much bigger than in the room
  const HOME = { panda: 110, penguinToy: 210 };   // where they stand
  const BTN = {
    feed: { x: 18, y: 156, w: 70, h: 21 },
    trick: { x: 96, y: 156, w: 70, h: 21 },
    ball: { x: 174, y: 156, w: 70, h: 21 },
    back: { x: 4, y: 4, w: 72, h: 18 },
  };
  const NAMES = { panda: 'Panda', penguinToy: 'Pingviini' };

  function circle(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); }

  // bamboo for the panda, a fish for the penguin
  function drawFood(c, kind, x, y) {
    c.save();
    c.lineWidth = 0.7; c.strokeStyle = O();
    if (kind === 'panda') {
      c.fillStyle = '#7bc043';
      MP.roundRect(c, x - 2, y - 16, 4, 16, 1.5); c.fill(); c.stroke();
      c.fillStyle = '#5a9a2e'; c.fillRect(x - 2, y - 9, 4, 1.2);
      c.beginPath(); c.ellipse(x + 4, y - 16, 4, 1.6, -0.5, 0, Math.PI * 2); c.fillStyle = '#7bc043'; c.fill(); c.stroke();
    } else {
      c.fillStyle = '#7fb3e0';
      c.beginPath(); c.ellipse(x, y - 4, 6, 3, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(x + 5, y - 4); c.lineTo(x + 10, y - 8); c.lineTo(x + 10, y); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = O(); circle(c, x - 3, y - 5, 0.7); c.fill();
    }
    c.restore();
  }

  MP.scenes.toyplay = {
    noRestart: true,

    enter() {
      this.toys = ['panda', 'penguinToy'].map((id) => ({
        id, x: HOME[id], hop: 0, trickAt: -9, eatAt: -9, petAt: -9, facing: id === 'panda' ? 1 : -1,
      }));
      this.ball = null;                // { x, y, vx, vy, state: 'fly'|'ground'|'carried', by }
      this.hearts = [];
      this.fed = 0;
      this.bubble = null;
      this.wakeAt = MP.time;
      this.say('Leikitään! Panda ja pingviini heräsivät eloon! Napauta niitä, niin saat halata.');
      MP.sfx.bling();
    },

    say(text) {
      this.bubble = { text, from: MP.time, until: Infinity };   // stays until tapped
    },

    heartsAt(x, y) {
      for (let i = 0; i < 4; i++) this.hearts.push({ x: x + (Math.random() - 0.5) * 20, y, at: MP.time + i * 0.1 });
    },

    feed() {
      for (const t of this.toys) { t.eatAt = MP.time; this.heartsAt(t.x, FLOOR - 50); }
      this.fed++;
      MP.sfx.nom();
      this.say(this.fed === 1 ? 'Nam nam! Panda saa bambua ja pingviini kalaa.' : ['Lisää herkkuja! Nam!', 'Masut täynnä! Kiitos!'][this.fed % 2]);
    },

    trick() {
      for (const t of this.toys) t.trickAt = MP.time;
      MP.sfx.boing();
      this.say('Temppu! Panda tekee kuperkeikan ja pingviini liukuu mahallaan. Wiii!');
    },

    throwBall() {
      if (this.ball && this.ball.state !== 'home') return;
      this.ball = { x: 160, y: FLOOR - 40, vx: (Math.random() < 0.5 ? -1 : 1) * (60 + Math.random() * 40), vy: -70, state: 'fly', by: null };
      MP.sfx.kick();
      this.say('Hae pallo! Kumpi ehtii ensin?');
    },

    onTap(x, y) {
      if (MP.hit(BTN.back, x, y)) { MP.sfx.tap(); MP.goTo(MP.scenes.home); return; }
      if (MP.hit(BTN.feed, x, y)) { this.feed(); return; }
      if (MP.hit(BTN.trick, x, y)) { this.trick(); return; }
      if (MP.hit(BTN.ball, x, y)) { this.throwBall(); return; }
      for (const t of this.toys) {
        if (Math.abs(x - t.x) < 22 && y > FLOOR - 50 && y < FLOOR + 4) {
          t.petAt = MP.time;
          this.heartsAt(t.x, FLOOR - 50);
          MP.sfx.tap();
          this.say(t.id === 'panda' ? 'Panda tykkää halauksista! Pehmeä!' : 'Pingviini heiluttaa siipiään iloisena!');
          return;
        }
      }
    },

    update(dt) {
      const b = this.ball;
      if (!b) return;
      if (b.state === 'fly') {
        b.vy += 220 * dt;
        b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.x < 20 || b.x > 300) { b.vx = -b.vx * 0.6; b.x = MP.clamp(b.x, 20, 300); }
        if (b.y >= FLOOR) {
          b.y = FLOOR;
          if (Math.abs(b.vy) > 40) { b.vy = -b.vy * 0.45; b.vx *= 0.7; } else { b.state = 'ground'; b.vy = 0; }
        }
      }
      // both toys run to the ball; the first one carries it back
      if (b.state === 'fly' || b.state === 'ground') {
        for (const t of this.toys) {
          const d = b.x - t.x;
          t.facing = Math.sign(d) || t.facing;
          t.x += Math.sign(d) * Math.min(Math.abs(d), 55 * dt);
          if (b.state === 'ground' && Math.abs(d) < 6) {
            b.state = 'carried'; b.by = t;
            MP.sfx.bling();
            this.say(NAMES[t.id] + ' sai pallon! Hyvä ' + NAMES[t.id].toLowerCase() + '!');
            break;
          }
        }
      }
      if (b.state === 'carried' || b.state === 'home') {
        for (const t of this.toys) {
          const d = HOME[t.id] - t.x;
          if (Math.abs(d) > 1) { t.facing = Math.sign(d); t.x += Math.sign(d) * Math.min(Math.abs(d), 45 * dt); }
        }
        if (b.state === 'carried') {
          b.x = b.by.x + b.by.facing * 10; b.y = FLOOR - 12;
          if (Math.abs(HOME[b.by.id] - b.by.x) < 1) { b.state = 'home'; this.heartsAt(b.by.x, FLOOR - 50); }
        }
      }
    },

    drawToy(c, t) {
      const time = MP.time;
      const walking = this.ball && (this.ball.state !== 'home') && Math.abs(HOME[t.id] - t.x) > 1;
      let hop = walking ? -Math.abs(Math.sin(time * 10)) * 5 : -Math.abs(Math.sin(time * 2 + t.x)) * 1.5;
      let rot = 0, slide = 0, squash = 1;
      const tr = time - t.trickAt;
      if (tr >= 0 && tr < 1.2) {
        if (t.id === 'panda') {          // a somersault
          const u = tr / 1.2;
          hop = -Math.sin(u * Math.PI) * 30;
          rot = u * Math.PI * 2;
        } else {                          // a belly slide there and back
          const u = tr / 1.2;
          rot = -Math.PI / 2 * Math.sin(u * Math.PI) * t.facing;
          slide = Math.sin(u * Math.PI * 2) * 30;
        }
      }
      const pet = time - t.petAt;
      if (pet >= 0 && pet < 0.4) squash = 1 - Math.sin(pet / 0.4 * Math.PI) * 0.15;
      // shadow
      c.fillStyle = 'rgba(60,40,30,0.2)';
      c.beginPath(); c.ellipse(t.x + slide, FLOOR, 16, 3.5, 0, 0, Math.PI * 2); c.fill();
      c.save();
      c.translate(t.x + slide, FLOOR + hop);
      // turn around the middle of the toy
      c.translate(0, -7 * SIZE);
      c.rotate(rot);
      c.translate(0, 7 * SIZE);
      c.scale(SIZE * (t.facing < 0 ? -1 : 1) / squash, SIZE * squash);
      MP.draw(t.id, c, 0, 0);
      c.restore();
      // eating: the food in front of them, getting smaller
      const eat = time - t.eatAt;
      if (eat >= 0 && eat < 1.6) {
        c.save();
        c.globalAlpha = 1 - eat / 1.6;
        drawFood(c, t.id, t.x + t.facing * 18, FLOOR);
        c.restore();
      }
    },

    draw(ctx) {
      const t = MP.time;
      // the child's room: a wall with dots, the floor and a round rug
      ctx.fillStyle = '#fbe3c8'; ctx.fillRect(0, 0, MP.W, MP.H);
      ctx.fillStyle = 'rgba(230,170,130,0.35)';
      for (let yy = 8; yy < 120; yy += 14) {
        for (let xx = (yy / 14 % 2) * 7 + 4; xx < MP.W; xx += 14) { circle(ctx, xx, yy, 1.1); ctx.fill(); }
      }
      ctx.fillStyle = '#d9a877'; ctx.fillRect(0, 120, MP.W, 60);
      ctx.strokeStyle = O(); ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(0, 120); ctx.lineTo(MP.W, 120); ctx.stroke();
      ctx.fillStyle = '#9fd3ff';
      ctx.beginPath(); ctx.ellipse(160, 146, 130, 16, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#c7e6ff';
      ctx.beginPath(); ctx.ellipse(160, 146, 100, 11, 0, 0, Math.PI * 2); ctx.fill();
      MP.drawText(ctx, 'Leikkihetki', MP.W / 2, 8, { size: 1.3, color: '#ff8fc0', outline: '#2b2340', align: 'center' });

      for (const toy of this.toys) this.drawToy(ctx, toy);

      // the ball
      const b = this.ball;
      if (b && b.state !== 'home') MP.draw('ball', ctx, b.x, b.y, { r: 4 });
      else if (b) MP.draw('ball', ctx, b.x, FLOOR, { r: 4 });

      // hearts floating up
      this.hearts = this.hearts.filter((h) => t - h.at < 1.4);
      for (const h of this.hearts) {
        const u = t - h.at;
        if (u < 0) continue;
        const hx = h.x + Math.sin(u * 5) * 3, hy = h.y - u * 26;
        ctx.save();
        ctx.globalAlpha = 1 - u / 1.4;
        ctx.fillStyle = '#ff5d8f';
        ctx.beginPath(); ctx.arc(hx - 1.6, hy, 2, 0, Math.PI * 2); ctx.arc(hx + 1.6, hy, 2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.moveTo(hx - 3.5, hy + 0.6); ctx.lineTo(hx, hy + 4.6); ctx.lineTo(hx + 3.5, hy + 0.6); ctx.fill();
        ctx.restore();
      }

      const bb = this.bubble;
      if (bb && t >= bb.from) MP.drawBubble(ctx, bb.text, 160, 70, { maxWidth: 200, size: 0.85 });

      MP.drawButton(ctx, '◀ Takaisin', BTN.back, { size: 0.8 });
      MP.drawButton(ctx, 'Ruoki', BTN.feed, { size: 0.9, color: '#7bc043', shade: '#4a8a20' });
      MP.drawButton(ctx, 'Temppu', BTN.trick, { size: 0.9, color: '#ff8fc0', shade: '#c04f86' });
      MP.drawButton(ctx, 'Pallo', BTN.ball, { size: 0.9, color: '#4a78c8', shade: '#2b4f8a', disabled: !!(b && b.state !== 'home') });
    },
  };
})();
