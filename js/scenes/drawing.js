// drawing.js – PIIRUSTUSTALO, the drawing house on the home street.
// Inside: an easel and your own drawings on the wall.
// Tap the easel: draw with your finger! Colors, three pen sizes, a rainbow pen,
// an eraser and "Tyhjennä" (clear). "Valmis!" puts the drawing on the wall.
// The newest drawings are saved, so they are still there next time.
window.MP = window.MP || {};

(function () {
  const MP = window.MP;
  const O = () => MP.COLORS.outline;

  const SAVE_KEY = 'matkapeli.drawings';
  const KEEP = 6;                                     // how many drawings are kept
  const PAPER = { x: 48, y: 26, w: 224, h: 126 };     // the paper on the drawing screen
  const RES = 3;                                      // paper pixels per game unit (sharp lines)
  const COLORS = ['#2b2340', '#e04848', '#ff8a2a', '#ffd23f', '#4caf50', '#4a78c8', '#9b6bd6', '#ff8fc0', '#8b5a2b', 'rainbow'];
  const SIZES = [1.2, 2.6, 5];
  const EASEL = { x: 128, y: 58, w: 64, h: 92 };
  // the picture frames: three on the left wall and three on the right wall
  const FRAMES = [0, 1, 2, 3, 4, 5].map((i) => {
    const k = i % 3;
    return { x: (i < 3 ? 10 : 212) + (k % 2) * 52, y: 24 + k * 38, w: 46, h: 30 };
  });

  const BACK = { x: 4, y: 4, w: 64, h: 18 };
  const DONE = { x: 276, y: 128, w: 40, h: 22 };
  const CLEAR = { x: 276, y: 100, w: 40, h: 22 };
  const ERASER = { x: 282, y: 26, w: 28, h: 22 };
  const colorSpot = (i) => ({ x: 24, y: 30 + i * 12.5, r: 5.4 });
  const sizeSpot = (i) => ({ x: 296, y: 60 + i * 12, r: 5 });

  // ---------- saving the drawings (small pictures as text) ----------
  function loadDrawings() {
    try {
      const list = JSON.parse(localStorage.getItem(SAVE_KEY) || '[]');
      return Array.isArray(list) ? list.slice(0, KEEP) : [];
    } catch (_) { return []; }
  }
  function saveDrawings(list) {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(list.slice(0, KEEP))); } catch (_) { /* full: never mind */ }
  }
  // turns saved text into pictures we can draw
  const images = {};
  function imageOf(src) {
    if (!images[src]) { const im = new Image(); im.src = src; images[src] = im; }
    return images[src];
  }

  function inCircle(s, x, y) { return Math.hypot(x - s.x, y - s.y) < s.r + 2; }

  MP.scenes.drawing = {
    noRestart: true,

    enter() {
      this.mode = 'room';              // 'room' or 'draw'
      this.drawings = loadDrawings();
      this.bubble = null;
      this.say(this.drawings.length
        ? 'Piirustustalo! Tuolla seinällä ovat sinun piirustuksesi. Napauta maalaustelinettä, niin piirretään uusi!'
        : 'Piirustustalo! Napauta maalaustelinettä, niin piirretään!');
      // the paper: a canvas of its own that keeps the lines
      if (!this.paper) {
        this.paper = document.createElement('canvas');
        this.paper.width = PAPER.w * RES;
        this.paper.height = PAPER.h * RES;
      }
      this.color = COLORS[0];
      this.size = 1;
      this.eraser = false;
      this.last = null;
    },

    say(text) {
      this.bubble = { text, from: MP.time, until: Infinity };   // stays until tapped
    },

    clearPaper() {
      const c = this.paper.getContext('2d');
      c.fillStyle = '#ffffff';
      c.fillRect(0, 0, this.paper.width, this.paper.height);
      this.lines = 0;
    },

    startDrawing() {
      this.mode = 'draw';
      this.clearPaper();
      this.bubble = null;
      MP.sfx.tap();
    },

    // a line on the paper from (x1, y1) to (x2, y2), in game units
    line(x1, y1, x2, y2) {
      const c = this.paper.getContext('2d');
      c.lineCap = 'round';
      c.lineJoin = 'round';
      c.lineWidth = SIZES[this.size] * (this.eraser ? 2.2 : 1) * RES;
      let col = this.color;
      if (this.eraser) col = '#ffffff';
      else if (col === 'rainbow') col = 'hsl(' + Math.floor((MP.time * 160) % 360) + ',85%,55%)';
      c.strokeStyle = col;
      c.beginPath();
      c.moveTo((x1 - PAPER.x) * RES, (y1 - PAPER.y) * RES);
      c.lineTo((x2 - PAPER.x) * RES + 0.01, (y2 - PAPER.y) * RES);
      c.stroke();
      this.lines++;
    },

    onPointerDown(x, y) {
      if (this.mode !== 'draw' || !MP.hit(PAPER, x, y)) return;
      this.last = { x, y };
      this.line(x, y, x, y);         // a dot
    },

    onPointerMove(x, y) {
      if (this.mode !== 'draw' || !this.last) return;
      const px = MP.clamp(x, PAPER.x, PAPER.x + PAPER.w), py = MP.clamp(y, PAPER.y, PAPER.y + PAPER.h);
      this.line(this.last.x, this.last.y, px, py);
      this.last = { x: px, y: py };
    },

    onPointerUp() {
      this.last = null;
    },

    finish() {
      if (!this.lines) { this.say('Paperi on vielä tyhjä! Piirrä jotain ensin.'); this.mode = 'draw'; return; }
      // a smaller copy is saved (so it fits in the tablet's memory)
      const small = document.createElement('canvas');
      small.width = PAPER.w * 1.2; small.height = PAPER.h * 1.2;
      small.getContext('2d').drawImage(this.paper, 0, 0, small.width, small.height);
      let src = '';
      try { src = small.toDataURL('image/jpeg', 0.8); } catch (_) { src = ''; }
      if (src) {
        this.drawings.unshift(src);
        this.drawings = this.drawings.slice(0, KEEP);
        saveDrawings(this.drawings);
      }
      this.mode = 'room';
      this.newAt = MP.time;
      MP.sfx.applause(1.5);
      this.say('Valmis! Hieno piirustus! Se on nyt seinällä.');
    },

    onTap(x, y) {
      if (this.mode === 'room') {
        if (MP.hit(BACK, x, y)) { MP.sfx.tap(); MP.goTo(MP.scenes.street, { from: 'drawing' }); return; }
        if (MP.hit(EASEL, x, y)) { this.startDrawing(); return; }
        this.drawings.forEach((src, i) => {
          if (MP.hit(FRAMES[i], x, y)) { MP.sfx.tune(); this.say(i === 0 ? 'Tämä on uusin piirustukseni!' : 'Tämänkin piirsin minä!'); }
        });
        return;
      }
      // drawing: the colors, the sizes, the eraser and the buttons
      if (MP.hit(BACK, x, y)) { MP.sfx.tap(); this.mode = 'room'; return; }
      for (let i = 0; i < COLORS.length; i++) {
        if (inCircle(colorSpot(i), x, y)) { this.color = COLORS[i]; this.eraser = false; MP.sfx.tap(); return; }
      }
      for (let i = 0; i < SIZES.length; i++) {
        if (inCircle(sizeSpot(i), x, y)) { this.size = i; MP.sfx.tap(); return; }
      }
      if (MP.hit(ERASER, x, y)) { this.eraser = !this.eraser; MP.sfx.tap(); return; }
      if (MP.hit(CLEAR, x, y)) { this.clearPaper(); MP.sfx.boing(); return; }
      if (MP.hit(DONE, x, y)) { this.finish(); }
    },

    // ---------- drawing the screen ----------
    drawFrame(c, r, src, glow) {
      c.save();
      c.lineWidth = 0.8; c.strokeStyle = O();
      c.fillStyle = '#c8894a'; c.fillRect(r.x - 2, r.y - 2, r.w + 4, r.h + 4); c.strokeRect(r.x - 2, r.y - 2, r.w + 4, r.h + 4);
      c.fillStyle = '#ffffff'; c.fillRect(r.x, r.y, r.w, r.h);
      if (src) {
        const im = imageOf(src);
        if (im.complete && im.naturalWidth) c.drawImage(im, r.x, r.y, r.w, r.h);
      } else {
        c.fillStyle = '#e8e0d0'; c.fillRect(r.x, r.y, r.w, r.h);
      }
      c.strokeRect(r.x, r.y, r.w, r.h);
      c.restore();
      if (glow) MP.draw('sparkle', c, r.x + r.w, r.y, { r: 3 + Math.sin(MP.time * 6) });
    },

    drawRoom(ctx) {
      const t = MP.time;
      ctx.fillStyle = '#fff1c9'; ctx.fillRect(0, 0, MP.W, MP.H);
      // paint splashes on the wall
      [['#ff8fc0', 70, 14], ['#4a78c8', 250, 150], ['#7bc043', 120, 20], ['#ffd23f', 200, 16]].forEach(([col, x, y]) => {
        ctx.fillStyle = col; ctx.globalAlpha = 0.35;
        ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.arc(x + 6, y + 3, 4, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      });
      ctx.fillStyle = '#d9a877'; ctx.fillRect(0, 150, MP.W, 30);
      ctx.strokeStyle = O(); ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(0, 150); ctx.lineTo(MP.W, 150); ctx.stroke();
      MP.drawText(ctx, 'PIIRUSTUSTALO', 160, 6, { size: 1.2, color: '#ff8a2a', outline: '#2b2340', align: 'center' });
      // the drawings on the walls
      FRAMES.forEach((r, i) => this.drawFrame(ctx, r, this.drawings[i], i === 0 && this.newAt && t - this.newAt < 4));
      // the easel with a white paper
      ctx.save();
      ctx.lineWidth = 0.8; ctx.strokeStyle = O(); ctx.fillStyle = '#a0643c';
      ctx.beginPath(); ctx.moveTo(140, 150); ctx.lineTo(152, 60); ctx.lineTo(156, 60); ctx.lineTo(146, 150); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(180, 150); ctx.lineTo(168, 60); ctx.lineTo(164, 60); ctx.lineTo(174, 150); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillRect(134, 120, 52, 4); ctx.strokeRect(134, 120, 52, 4);
      const pulse = 1 + Math.sin(t * 3) * 0.02;
      ctx.translate(160, 92); ctx.scale(pulse, pulse);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(-26, -26, 52, 46); ctx.strokeRect(-26, -26, 52, 46);
      ctx.restore();
      MP.drawText(ctx, 'Piirrä!', 160, 80, { size: 1, color: '#9b6bd6', align: 'center' });
      // crayons in a cup
      ctx.save();
      ctx.lineWidth = 0.7; ctx.strokeStyle = O();
      ['#e04848', '#ffd23f', '#4a78c8', '#4caf50'].forEach((col, i) => { ctx.fillStyle = col; ctx.fillRect(194 + i * 3, 128, 2.4, 12); ctx.strokeRect(194 + i * 3, 128, 2.4, 12); });
      ctx.fillStyle = '#ff8fc0'; ctx.fillRect(192, 136, 15, 14); ctx.strokeRect(192, 136, 15, 14);
      ctx.restore();
      // you
      MP.drawPerson(ctx, 110, 150, { scale: 1 });
      MP.drawButton(ctx, '◀ Ulos', BACK, { size: 0.8 });
    },

    drawPaper(ctx) {
      ctx.fillStyle = '#fff1c9'; ctx.fillRect(0, 0, MP.W, MP.H);
      // the paper
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.fillRect(PAPER.x + 2, PAPER.y + 2, PAPER.w, PAPER.h);
      ctx.drawImage(this.paper, PAPER.x, PAPER.y, PAPER.w, PAPER.h);
      ctx.strokeStyle = O(); ctx.lineWidth = 0.8; ctx.strokeRect(PAPER.x, PAPER.y, PAPER.w, PAPER.h);
      ctx.restore();
      // the colors on the left
      COLORS.forEach((col, i) => {
        const s = colorSpot(i);
        const sel = !this.eraser && this.color === col;
        ctx.save();
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r * (sel ? 1.2 : 1), 0, Math.PI * 2);
        if (col === 'rainbow') {
          const g = ctx.createLinearGradient(s.x - s.r, 0, s.x + s.r, 0);
          ['#e04848', '#ffd23f', '#4caf50', '#4a78c8', '#9b6bd6'].forEach((cc, k) => g.addColorStop(k / 4, cc));
          ctx.fillStyle = g;
        } else ctx.fillStyle = col;
        ctx.fill();
        ctx.lineWidth = sel ? 1.8 : 0.7; ctx.strokeStyle = sel ? '#ffffff' : O(); ctx.stroke();
        if (sel) { ctx.lineWidth = 0.7; ctx.strokeStyle = O(); ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 1.2 + 1, 0, Math.PI * 2); ctx.stroke(); }
        ctx.restore();
      });
      // the eraser and the pen sizes on the right
      ctx.save();
      ctx.lineWidth = this.eraser ? 1.8 : 0.8; ctx.strokeStyle = this.eraser ? '#ff8a2a' : O();
      ctx.fillStyle = '#ffb3c8'; MP.roundRect(ctx, ERASER.x, ERASER.y, ERASER.w, ERASER.h, 4); ctx.fill(); ctx.stroke();
      ctx.restore();
      MP.drawText(ctx, 'Kumi', ERASER.x + ERASER.w / 2, ERASER.y + 7, { size: 0.7, color: '#2b2340', align: 'center' });
      SIZES.forEach((sz, i) => {
        const s = sizeSpot(i);
        const sel = this.size === i;
        ctx.save();
        ctx.fillStyle = sel ? '#fff7e0' : '#ffffff'; ctx.strokeStyle = sel ? '#ff8a2a' : O(); ctx.lineWidth = sel ? 1.6 : 0.7;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = this.color === 'rainbow' ? '#9b6bd6' : this.color;
        ctx.beginPath(); ctx.arc(s.x, s.y, sz / 1.4 + 0.3, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      });
      MP.drawButton(ctx, 'Tyhjennä', CLEAR, { size: 0.55, color: '#e0559a', shade: '#a8326c' });
      MP.drawButton(ctx, 'Valmis!', DONE, { size: 0.65 });
      MP.drawButton(ctx, '◀', BACK, { size: 0.8 });
    },

    draw(ctx) {
      if (this.mode === 'draw') this.drawPaper(ctx);
      else this.drawRoom(ctx);
      const bb = this.bubble;
      if (bb && MP.time >= bb.from) MP.drawBubble(ctx, bb.text, this.mode === 'room' ? 110 : 160, this.mode === 'room' ? 108 : 60, { maxWidth: 180, size: 0.8 });
    },
  };
})();
