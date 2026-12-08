// Minigame pixel: karakter berjalan melewati 7 tempat, tiap tempat memunculkan satu kalimat.
(() => {
  'use strict';

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const C = {
    sky1: '#05060F', sky2: '#1a1f4a', star: '#FFF6E5', gold: '#F2C46D', rose: '#E8A0B4',
    ground: '#2a2440', ground2: '#3a3158', snow: '#dfe4ff', wall: '#6b4a3a', wall2: '#8a5f48',
    aw1: '#c4485a', aw2: '#f2e6d0', win: '#ffd98a', dark: '#141029', wood: '#7a5536',
    skin: '#f3c9a5', hair: '#2b1a14', shirt: '#E8A0B4', pants: '#3d3a6b', city: '#121735',
    pole: '#4a4570', leaf: '#3f7a5a', leaf2: '#4f9470', cream: '#f2e6d0',
  };

  // Huruf pixel 3x5 untuk papan "KEDAI".
  const FONT = {
    K: ['101', '110', '100', '110', '101'], E: ['111', '100', '110', '100', '111'],
    D: ['110', '101', '101', '101', '110'], A: ['010', '101', '111', '101', '101'],
    I: ['111', '010', '010', '010', '111'],
  };

  let cv, ctx, S, W, H, G, lines, onDone, dialog, dText, hintEl, pad, actBtn;
  let last = 0, cam = 0, typing = null, dialogOpen = false;
  const st = { x: 20, frame: 0, anim: 0, t: 0, idx: 0, done: false, moved: false, facing: 1, jy: 0, vy: 0, near: false };
  const keys = { left: 0, right: 0 };
  const REACH = 24;
  let bgStars = [], snow = [], city = [], cityLen = 0, shoots = [], nextShoot = 2500;

  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };

  function rng(seed) {
    return () => {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function text(str, x, y, c) {
    ctx.fillStyle = c;
    [...str].forEach((ch, i) => FONT[ch].forEach((row, ry) => [...row].forEach((b, rx) => {
      if (b === '1') ctx.fillRect(x + i * 4 + rx, y + ry, 1, 1);
    })));
  }

  /* ---------- Tempat-tempat ---------- */
  const draws = [
    // 1. Kedai
    (x, g) => {
      R(x - 25, g - 40, 50, 4, C.dark);
      R(x - 23, g - 36, 46, 36, C.wall);
      R(x - 23, g - 36, 46, 2, C.wall2);
      for (let i = 0; i < 6; i++) R(x - 25 + i * 9, g - 34, 9, 5, i % 2 ? C.aw2 : C.aw1);
      R(x - 18, g - 24, 10, 8, C.win);
      R(x + 8, g - 24, 10, 8, C.win);
      R(x - 4, g - 14, 8, 14, C.dark);
      R(x - 12, g - 48, 24, 8, C.gold);
      R(x - 11, g - 47, 22, 6, C.dark);
      text('KEDAI', x - 9, g - 46, C.gold);
    },
    // 2. Meja dengan dua gelas
    (x, g) => {
      R(x - 16, g - 12, 32, 3, C.wood);
      R(x - 14, g - 9, 2, 9, C.wood);
      R(x + 12, g - 9, 2, 9, C.wood);
      R(x - 9, g - 16, 4, 4, C.cream);
      R(x + 5, g - 16, 4, 4, C.cream);
      const s = Math.floor(st.t / 400) % 2;
      R(x - 8, g - 19 - s, 1, 2, C.snow);
      R(x + 6, g - 20 + s, 1, 2, C.snow);
    },
    // 3. Bangku dan lampu jalan
    (x, g) => {
      ctx.globalAlpha = 0.12;
      R(x + 4, g - 32, 24, 32, C.win);
      ctx.globalAlpha = 1;
      R(x + 14, g - 34, 2, 34, C.pole);
      R(x + 11, g - 37, 8, 3, C.pole);
      R(x + 12, g - 34, 6, 2, C.win);
      R(x - 14, g - 15, 24, 2, C.wood);
      R(x - 14, g - 9, 24, 2, C.wood);
      R(x - 13, g - 7, 2, 7, C.wood);
      R(x + 7, g - 7, 2, 7, C.wood);
    },
    // 4. Meja kecil, lilin belum menyala
    (x, g) => {
      R(x - 10, g - 10, 20, 3, C.wood);
      R(x - 8, g - 7, 2, 7, C.wood);
      R(x + 6, g - 7, 2, 7, C.wood);
      R(x - 6, g - 12, 12, 2, C.cream);
      R(x - 1, g - 18, 2, 6, C.cream);
      R(x, g - 19, 1, 1, C.dark);
    },
    // 5. Kado
    (x, g) => {
      R(x - 8, g - 14, 16, 14, C.rose);
      R(x - 1, g - 14, 2, 14, C.gold);
      R(x - 8, g - 9, 16, 2, C.gold);
      R(x - 5, g - 17, 3, 3, C.gold);
      R(x + 2, g - 17, 3, 3, C.gold);
    },
    // 6. Pohon berbunga
    (x, g) => {
      R(x - 2, g - 16, 4, 16, C.wood);
      R(x - 12, g - 34, 24, 18, C.leaf);
      R(x - 8, g - 38, 16, 4, C.leaf);
      R(x - 10, g - 32, 6, 4, C.leaf2);
      for (const [dx, dy] of [[-9, -30], [-3, -36], [4, -28], [8, -33], [-6, -22], [6, -21], [0, -26]]) {
        R(x + dx, g + dy, 2, 2, C.rose);
      }
      R(x - 2, g - 1, 4, 1, C.snow);
    },
    // 7. Bukit
    (x, g) => {
      R(x - 34, g - 4, 68, 4, C.ground2);
      R(x - 24, g - 8, 48, 4, C.ground2);
      R(x - 14, g - 12, 28, 4, C.ground2);
      R(x - 14, g - 13, 28, 1, C.snow);
      R(x - 24, g - 9, 10, 1, C.snow);
      R(x + 14, g - 9, 10, 1, C.snow);
    },
  ];
  const heights = [48, 20, 38, 19, 17, 38, 13];
  const SPACING = 150, FIRST = 100;
  const stations = draws.map((draw, i) => ({ draw, h: heights[i], x: FIRST + i * SPACING, seen: false, big: i === draws.length - 1 }));

  function marker(x, y, big) {
    const b = Math.round(Math.sin(st.t / 300) * 1.5);
    y += b;
    ctx.globalAlpha = 0.25;
    R(x - (big ? 5 : 3), y - (big ? 5 : 3), big ? 10 : 6, big ? 10 : 6, C.gold);
    ctx.globalAlpha = 1;
    const l = big ? 5 : 3;
    R(x - 1, y - l, 2, l * 2, C.gold);
    R(x - l, y - 1, l * 2, 2, C.gold);
    R(x - 1, y - 1, 2, 2, '#ffffff');
  }

  /* ---------- Karakter ---------- */
  function hero(cx, g) {
    const f = st.frame;
    R(cx - 3, g - 15, 6, 2, C.hair);
    R(cx - 4, g - 13, 2, 7, C.hair);
    R(cx - 2, g - 13, 5, 1, C.hair);
    R(cx - 2, g - 12, 5, 4, C.skin);
    R(cx + 1, g - 11, 1, 1, C.dark);
    R(cx + 2, g - 9, 1, 1, C.rose);
    R(cx - 3, g - 8, 6, 4, C.shirt);
    R(cx + (f ? 2 : 3), g - 7, 1, 3, C.skin);
    if (f) {
      R(cx - 3, g - 4, 2, 3, C.pants); R(cx + 1, g - 4, 2, 3, C.pants);
      R(cx - 4, g - 1, 2, 1, C.dark); R(cx + 2, g - 1, 2, 1, C.dark);
    } else {
      R(cx - 2, g - 4, 2, 3, C.pants); R(cx, g - 4, 2, 3, C.pants);
      R(cx - 2, g - 1, 2, 1, C.dark); R(cx, g - 1, 2, 1, C.dark);
    }
  }

  /* ---------- Latar ---------- */
  function resize() {
    S = Math.max(2, Math.round(innerHeight / 220));
    W = Math.ceil(innerWidth / S);
    H = Math.ceil(innerHeight / S);
    cv.width = W; cv.height = H;
    ctx.imageSmoothingEnabled = false;
    G = H - Math.max(36, Math.round(H * 0.22));
    const r = rng(7);
    bgStars = Array.from({ length: Math.round(W * G / 90) }, () => ({
      x: Math.floor(r() * W), y: Math.floor(r() * G * 0.8), p: r() * 6.28, big: r() < 0.1, d: 0.4 + r() * 0.9,
    }));
    snow = reduce ? [] : Array.from({ length: Math.round(W * H / 220) }, () => ({
      x: r() * W, y: r() * H, v: 0.008 + r() * 0.012, d: r() * 6.28,
    }));
  }

  function buildCity() {
    const r = rng(42);
    let x = 0;
    city = [];
    while (x < 700) {
      const w = 10 + Math.floor(r() * 16), h = 12 + Math.floor(r() * 34);
      const wins = [];
      for (let yy = 3; yy < h - 2; yy += 4) for (let xx = 2; xx < w - 2; xx += 3) if (r() < 0.22) wins.push([xx, yy]);
      city.push({ x, w, h, wins });
      x += w + 1 + Math.floor(r() * 4);
    }
    cityLen = x;
  }

  function background() {
    const grad = ctx.createLinearGradient(0, 0, 0, G);
    grad.addColorStop(0, C.sky1);
    grad.addColorStop(1, C.sky2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, G);

    // Bintang bergeser pelan ke kiri (drift + paralaks kamera), lapisan dekat lebih cepat.
    for (const s of bgStars) {
      const shift = (reduce ? 0 : st.t * 0.0025 * s.d) + cam * 0.06 * s.d;
      const x = Math.round((((s.x - shift) % W) + W) % W);
      ctx.globalAlpha = reduce ? 0.8 : 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(st.t / 450 + s.p));
      R(x, s.y, 1, 1, C.star);
      if (s.big) { R(x - 1, s.y, 3, 1, C.star); R(x, s.y - 1, 1, 3, C.star); }
    }
    ctx.globalAlpha = 1;

    // Bintang jatuh pixel
    if (!reduce) {
      if (st.t > nextShoot) {
        shoots.push({ x: W * (0.3 + Math.random() * 0.7), y: Math.random() * G * 0.4, born: st.t });
        nextShoot = st.t + 3500 + Math.random() * 5000;
      }
      shoots = shoots.filter((f) => st.t - f.born < 900);
      for (const f of shoots) {
        const age = st.t - f.born, hx = f.x - age * 0.09, hy = f.y + age * 0.045;
        for (let i = 0; i < 8; i++) {
          ctx.globalAlpha = (1 - i / 8) * Math.sin((Math.PI * age) / 900);
          R(hx + i * 2, hy - i, 1, 1, C.star);
        }
      }
      ctx.globalAlpha = 1;
    }

    // Bulan
    const mx = W - 22, my = 18, mr = 6;
    for (let dy = -mr; dy <= mr; dy++) {
      const w = Math.floor(Math.sqrt(mr * mr - dy * dy));
      R(mx - w, my + dy, w * 2, 1, C.star);
    }
    R(mx - 2, my - 2, 2, 2, '#e9dfc9');
    R(mx + 2, my + 2, 1, 1, '#e9dfc9');

    // Kota (paralaks)
    const off = ((cam * 0.3) % cityLen + cityLen) % cityLen;
    for (const b of city) {
      for (const k of [0, 1]) {
        const bx = b.x - off + k * cityLen;
        if (bx > W || bx + b.w < 0) continue;
        R(bx, G - b.h, b.w, b.h, C.city);
        ctx.globalAlpha = 0.55;
        for (const [dx, dy] of b.wins) R(bx + dx, G - b.h + dy, 1, 1, C.gold);
        ctx.globalAlpha = 1;
      }
    }

    // Tanah bersalju
    R(0, G, W, H - G, C.ground);
    R(0, G - 1, W, 2, C.snow);
    const t0 = -(((cam % 8) + 8) % 8);
    for (let x = t0; x < W; x += 8) R(x, G + 6, 4, 1, C.ground2);
    for (let x = t0 + 4; x < W; x += 8) R(x, G + 12, 3, 1, C.ground2);
  }

  function drawSnow(dt) {
    for (const f of snow) {
      f.y += f.v * dt;
      f.x += Math.sin(st.t / 900 + f.d) * 0.006 * dt;
      if (f.y > H) { f.y = -2; f.x = Math.random() * W; }
      ctx.globalAlpha = 0.7;
      R(f.x, f.y, 1, 1, '#ffffff');
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- Dialog ---------- */
  function openDialog(str) {
    dialogOpen = true;
    keys.left = keys.right = 0;
    dialog.hidden = false;
    dialog.classList.remove('ready');
    void dialog.offsetWidth;
    dialog.classList.add('open');
    dText.textContent = '';
    let i = 0;
    const tick = () => {
      i++;
      dText.textContent = str.slice(0, i);
      if (i < str.length) typing = setTimeout(tick, 28);
      else { typing = null; dialog.classList.add('ready'); }
    };
    if (reduce) { dText.textContent = str; dialog.classList.add('ready'); }
    else typing = setTimeout(tick, 200);
    dialog.dataset.full = str;
  }

  function advanceDialog() {
    if (typing) {
      clearTimeout(typing);
      typing = null;
      dText.textContent = dialog.dataset.full;
      dialog.classList.add('ready');
      return;
    }
    dialogOpen = false;
    dialog.classList.remove('open');
    setTimeout(() => { if (!dialogOpen) dialog.hidden = true; }, 250);
    st.idx++;
    if (st.idx >= stations.length) end();
  }

  function end() {
    st.done = true;
    setTimeout(() => {
      cv.classList.add('gone');
      setTimeout(() => {
        cv.hidden = true;
        hintEl.hidden = true;
        pad.hidden = true;
        onDone();
      }, 1500);
    }, 900);
  }

  /* ---------- Loop ---------- */
  function frame(now) {
    const dt = Math.min(50, now - (last || now));
    last = now;
    st.t += dt;

    const dir = !dialogOpen && !st.done ? keys.right - keys.left : 0;
    if (dir) {
      st.facing = dir;
      st.x += dir * 0.05 * dt;
      st.anim += dt;
      if (st.anim > 150) { st.frame ^= 1; st.anim = 0; }
      if (!st.moved) { st.moved = true; hintEl.classList.add('gone'); }
    } else {
      st.frame = 0;
    }
    st.x = Math.max(8, Math.min(stations[stations.length - 1].x + 40, st.x));

    // Lompat: gravitasi sederhana
    if (st.jy < 0 || st.vy < 0) {
      st.vy += 0.0006 * dt;
      st.jy += st.vy * dt;
      if (st.jy >= 0) { st.jy = 0; st.vy = 0; }
      st.frame = 1;
    }

    const target = stations[st.idx];
    st.near = !!target && !dialogOpen && !st.done && Math.abs(st.x - target.x) < REACH;
    actBtn.classList.toggle('ready', st.near);

    cam = Math.max(0, st.x - W * 0.3);
    background();
    stations.forEach((s, i) => {
      const sx = s.x - cam;
      if (sx < -60 || sx > W + 60) return;
      s.draw(sx, G);
      if (i === st.idx && !s.seen) marker(sx, G - s.h - 10, s.big);
    });

    const hx = Math.round(st.x - cam), hy = G + Math.round(st.jy);
    if (st.facing < 0) {
      ctx.save();
      ctx.translate(hx * 2, 0);
      ctx.scale(-1, 1);
      hero(hx, hy);
      ctx.restore();
    } else {
      hero(hx, hy);
    }
    if (st.near) {
      const b = Math.round(Math.sin(st.t / 200));
      R(hx - 3, hy - 27 + b, 7, 9, C.gold);
      R(hx - 2, hy - 26 + b, 5, 7, C.dark);
      R(hx, hy - 25 + b, 1, 3, C.gold);
      R(hx, hy - 21 + b, 1, 1, C.gold);
    }
    drawSnow(dt);

    if (!cv.hidden) requestAnimationFrame(frame);
  }

  /* ---------- Input: controller layar + keyboard ---------- */
  function jump() {
    if (st.done || dialogOpen || st.jy < 0) return;
    st.vy = -0.17;
  }

  function action() {
    if (st.done) return;
    if (dialogOpen) { advanceDialog(); return; }
    const target = stations[st.idx];
    if (target && Math.abs(st.x - target.x) < REACH) {
      target.seen = true;
      openDialog(lines[st.idx]);
    }
  }

  function press(k, on) {
    if (k === 'left' || k === 'right') keys[k] = on && !dialogOpen ? 1 : 0;
    else if (on && k === 'jump') jump();
    else if (on && k === 'action') action();
  }

  function bindInput() {
    pad.querySelectorAll('[data-k]').forEach((btn) => {
      const k = btn.dataset.k;
      const off = () => { btn.classList.remove('down'); press(k, false); };
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        btn.setPointerCapture(e.pointerId);
        btn.classList.add('down');
        press(k, true);
      });
      btn.addEventListener('pointerup', off);
      btn.addEventListener('pointercancel', off);
      btn.addEventListener('lostpointercapture', off);
    });
    dialog.addEventListener('pointerdown', (e) => { e.preventDefault(); if (dialogOpen) advanceDialog(); });

    const map = { ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right',
      ArrowUp: 'jump', w: 'jump', W: 'jump', ' ': 'jump', Enter: 'action', e: 'action', E: 'action', x: 'action', X: 'action' };
    addEventListener('keydown', (e) => {
      const k = map[e.key];
      if (!k || cv.hidden) return;
      e.preventDefault();
      if (e.repeat && (k === 'jump' || k === 'action')) return;
      press(k, true);
    });
    addEventListener('keyup', (e) => { const k = map[e.key]; if (k && !cv.hidden) press(k, false); });
    addEventListener('blur', () => { keys.left = keys.right = 0; });
    addEventListener('contextmenu', (e) => { if (!cv.hidden) e.preventDefault(); });
  }

  window.PupuGame = {
    start(textLines, done) {
      lines = textLines;
      onDone = done;
      cv = document.getElementById('game');
      ctx = cv.getContext('2d');
      dialog = document.getElementById('dialog');
      dText = document.getElementById('dialog-text');
      hintEl = document.getElementById('walk-hint');
      pad = document.getElementById('pad');
      actBtn = document.getElementById('act-btn');
      buildCity();
      resize();
      addEventListener('resize', resize);
      bindInput();
      cv.hidden = false;
      hintEl.hidden = false;
      pad.hidden = false;
      requestAnimationFrame(() => cv.classList.add('show'));
      requestAnimationFrame(frame);
    },
  };
})();
