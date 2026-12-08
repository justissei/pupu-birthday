(() => {
  'use strict';

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, reduce ? Math.min(ms, 300) : ms));

  // Hari sejak 1 Juli 2025 (awal kenal), dihitung dari tanggal hari ini.
  const START = new Date(2025, 6, 1);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days = Math.round((today - START) / 86400000);

  const LINES = [
    'Juli 2025. Satu kedai, dua orang yang belum saling kenal. Waktu itu aku nggak tahu, orang yang tiap hari aku lihat bakal jadi sepenting ini.',
    'Awalnya cuma obrolan kerja. Nanya ini, nanya itu. Tapi lama-lama aku sadar, aku yang paling nungguin kapan bisa ngobrol sama kamu lagi.',
    `Sekarang udah ${days} hari sejak itu. Udah lewat banyak hari, yang seru, yang capek, yang biasa aja. Dan aku masih belum bosan sama kamu.`,
    'Jujur, aku nggak pernah ngerayain ulang tahun. Nggak pernah dirayain juga. Jadi aku nggak terlalu ngerti harus ngapain di hari kayak gini.',
    'Tapi buat kamu, aku pengen nyoba. Mungkin ini nggak sempurna, tapi semuanya aku siapin khusus buat kamu.',
    'Makasih udah sabar sama aku. Sama sifatku yang kadang nyebelin, sama aku yang nggak selalu tahu cara ngomong yang bener.',
    'Semoga di umur yang baru ini, dunia lebih baik ke kamu, sebaik kamu ke orang-orang di sekitarmu. Termasuk ke aku.',
  ];

  /* ---------- Langit latar (canvas) ---------- */
  const sky = (() => {
    const c = document.getElementById('sky');
    const ctx = c.getContext('2d');
    let w = 0, h = 0, stars = [], shoots = [];
    let level = 0.4, target = 0.4, nextShoot = 0, gap = [6000, 12000];

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = innerWidth; h = innerHeight;
      c.width = w * dpr; c.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round((w * h) / 2600);
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: Math.random() < 0.9 ? Math.random() * 0.9 + 0.3 : Math.random() * 0.6 + 1.1,
        a: Math.random() * 0.6 + 0.25,
        s: Math.random() * 0.0015 + 0.0005,
        p: Math.random() * Math.PI * 2,
        warm: Math.random() < 0.3,
      }));
    }

    function spawn(t) {
      const dir = Math.random() < 0.5 ? -1 : 1;
      shoots.push({
        x: w * (0.1 + Math.random() * 0.8),
        y: h * Math.random() * 0.35,
        vx: dir * (0.45 + Math.random() * 0.3),
        vy: 0.25 + Math.random() * 0.15,
        born: t,
        life: 1100,
      });
    }

    function frame(t) {
      ctx.clearRect(0, 0, w, h);
      level += (target - level) * 0.02;

      for (const s of stars) {
        const tw = reduce ? 1 : 0.65 + 0.35 * Math.sin(t * s.s + s.p);
        ctx.globalAlpha = s.a * tw * level;
        ctx.fillStyle = s.warm ? '#F2C46D' : '#FFF6E5';
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!reduce) {
        if (!nextShoot) nextShoot = t + 3000;
        if (t > nextShoot) {
          spawn(t);
          nextShoot = t + gap[0] + Math.random() * (gap[1] - gap[0]);
        }
        shoots = shoots.filter((s) => t - s.born < s.life);
        ctx.globalAlpha = 1;
        ctx.lineWidth = 1.4;
        ctx.lineCap = 'round';
        for (const s of shoots) {
          const age = t - s.born;
          const x = s.x + s.vx * age, y = s.y + s.vy * age;
          const tx = x - s.vx * 180, ty = y - s.vy * 180;
          const a = Math.sin((Math.PI * age) / s.life);
          const g = ctx.createLinearGradient(x, y, tx, ty);
          g.addColorStop(0, `rgba(255,246,229,${a})`);
          g.addColorStop(1, 'rgba(255,246,229,0)');
          ctx.strokeStyle = g;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(tx, ty);
          ctx.stroke();
        }
      }

      ctx.globalAlpha = 1;
      requestAnimationFrame(frame);
    }

    let rt;
    addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(resize, 150); });
    resize();
    requestAnimationFrame(frame);

    return {
      setLevel: (v) => { target = v; },
      boost: () => { gap = [1500, 4000]; nextShoot = 0; },
    };
  })();

  /* ---------- Rasi bintang 07.25 (SVG) ---------- */
  const svg = document.getElementById('constellation');
  const NS = 'http://www.w3.org/2000/svg';
  const make = (tag, attrs, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  };

  const defs = make('defs', {}, svg);
  const filter = make('filter', { id: 'glow', x: '-50%', y: '-50%', width: '200%', height: '200%' }, defs);
  make('feGaussianBlur', { stdDeviation: '1.6', result: 'b' }, filter);
  const merge = make('feMerge', {}, filter);
  make('feMergeNode', { in: 'b' }, merge);
  make('feMergeNode', { in: 'SourceGraphic' }, merge);

  const U = 52;   // lebar satu angka
  const TOP = 33; // tinggi angka = 1.6 * U
  const glyphs = [
    { x: 28, pts: [[0.5, 0], [1, 0.35], [1, 1.25], [0.5, 1.6], [0, 1.25], [0, 0.35]], closed: true }, // 0
    { x: 100, pts: [[0, 0], [1, 0], [0.65, 0.8], [0.3, 1.6]] },                                       // 7
    { x: 170, pts: [[0, 1.6]] },                                                                      // .
    { x: 188, pts: [[0, 0.4], [0.45, 0], [1, 0.35], [0.9, 0.8], [0, 1.6], [1, 1.6]] },               // 2
    { x: 260, pts: [[1, 0], [0, 0], [0, 0.75], [0.6, 0.62], [1, 1.05], [0.6, 1.6], [0, 1.45]] },     // 5
  ];
  // Urutan 7 bintang kenangan: [indeks angka, indeks titik]. Terakhir = titik "."
  const ORDER = [[0, 0], [4, 1], [1, 1], [3, 4], [0, 4], [4, 4], [2, 0]];

  const edgeLayer = make('g', {}, svg);
  const nodeLayer = make('g', {}, svg);
  const nodes = [];

  for (const gl of glyphs) {
    gl.nodes = gl.pts.map(([px, py]) => {
      const x = gl.x + px * U, y = TOP + py * U;
      const g = make('g', { class: 'node' }, nodeLayer);
      make('circle', { class: 'halo', cx: x, cy: y, r: 7 }, g);
      make('circle', { class: 'burst', cx: x, cy: y, r: 6, 'stroke-width': 1 }, g);
      make('circle', { class: 'core', cx: x, cy: y, r: 2.4 }, g);
      const n = { g, x, y };
      nodes.push(n);
      return n;
    });
    if (gl.nodes.length > 1) {
      const d = gl.nodes.map((n, i) => `${i ? 'L' : 'M'}${n.x} ${n.y}`).join(' ') + (gl.closed ? ' Z' : '');
      gl.path = make('path', { class: 'edge', d }, edgeLayer);
    }
  }

  const memory = ORDER.map(([gi, pi], i) => {
    const n = glyphs[gi].nodes[pi];
    n.memory = i;
    make('circle', { class: 'hit', cx: n.x, cy: n.y, r: 22 }, n.g);
    n.g.querySelector('.core').setAttribute('r', '2.8');
    n.g.setAttribute('role', 'button');
    n.g.setAttribute('tabindex', '-1');
    n.g.setAttribute('aria-label', `Bintang ${i + 1} dari ${ORDER.length}`);
    n.g.addEventListener('click', () => onTap(i));
    n.g.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onTap(i); }
    });
    return n;
  });

  /* ---------- Alur ---------- */
  const $ = (id) => document.getElementById(id);
  const intro = $('intro'), stage = $('stage'), hint = $('hint'), progress = $('progress');
  const line = $('line'), finaleEl = $('finale');

  const dots = LINES.map(() => progress.appendChild(document.createElement('span')));

  let step = 0, busy = false;

  function activate(i) {
    const n = memory[i];
    const hadFocus = document.activeElement && document.activeElement.closest && document.activeElement.closest('.node');
    n.g.classList.add('active');
    n.g.setAttribute('tabindex', '0');
    if (hadFocus || i === 0) n.g.focus({ preventScroll: true });
  }

  async function showLine(text) {
    if (line.classList.contains('show')) {
      line.classList.remove('show');
      await wait(700);
    }
    line.textContent = text;
    void line.offsetWidth;
    line.classList.add('show');
  }

  async function onTap(i) {
    if (busy || i !== step) return;
    busy = true;
    const n = memory[i];
    n.g.classList.remove('active');
    n.g.classList.add('done', 'pop');
    n.g.setAttribute('tabindex', '-1');
    dots[i].classList.add('on');
    if (i === 0) hint.style.opacity = '0';
    showLine(LINES[i]);
    step++;

    if (step < LINES.length) {
      await wait(2400);
      activate(step);
      busy = false;
    } else {
      await wait(2500 + LINES[i].length * 45);
      finale();
    }
  }

  function drawPath(p) {
    const len = p.getTotalLength();
    p.style.strokeDasharray = `${len}`;
    p.style.strokeDashoffset = `${len}`;
    p.classList.add('draw');
    p.getBoundingClientRect();
    p.style.transition = reduce ? 'none' : 'stroke-dashoffset 1.1s ease-in-out';
    p.style.strokeDashoffset = '0';
  }

  async function finale() {
    line.classList.remove('show');
    progress.style.opacity = '0';
    await wait(1000);

    for (const n of nodes) {
      if (n.memory !== undefined) continue;
      n.g.classList.add('lit');
      await wait(110);
    }
    await wait(400);

    for (const gl of glyphs) {
      if (!gl.path) continue;
      drawPath(gl.path);
      await wait(750);
    }
    await wait(600);
    svg.classList.add('glow');
    sky.boost();
    music.swell();

    finaleEl.classList.add('active');
    for (const [id, ms] of [['caption', 600], ['wish', 1800], ['sign', 1800], ['wa', 2000]]) {
      await wait(ms);
      $(id).classList.add('show');
    }
  }

  /* ---------- Musik ---------- */
  const music = (() => {
    const audio = $('music');
    const btn = $('mute');
    let ctx = null, gain = null, ok = true;

    audio.addEventListener('error', () => { ok = false; btn.hidden = true; });

    // Volume diatur lewat Web Audio supaya fade juga jalan di iPhone.
    function ramp(to, secs) {
      if (gain) {
        const now = ctx.currentTime;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(gain.gain.value, now);
        gain.gain.linearRampToValueAtTime(to, now + secs);
      } else {
        audio.volume = to;
      }
    }

    function start() {
      if (!ok) return;
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC();
        gain = ctx.createGain();
        gain.gain.value = 0;
        ctx.createMediaElementSource(audio).connect(gain).connect(ctx.destination);
        ctx.resume();
      } catch (e) {
        ctx = gain = null;
        audio.volume = 0.5;
      }
      audio.play().then(() => {
        btn.hidden = false;
        ramp(0.55, reduce ? 0.5 : 4);
      }).catch(() => { btn.hidden = true; });
    }

    function setMuted(m) {
      audio.muted = m;
      btn.setAttribute('aria-pressed', String(m));
      btn.setAttribute('aria-label', m ? 'Nyalakan musik' : 'Matikan musik');
    }
    btn.addEventListener('click', () => setMuted(!audio.muted));

    document.addEventListener('visibilitychange', () => {
      if (!ok || audio.paused === document.hidden) return;
      if (document.hidden) audio.pause();
      else if (!btn.hidden) audio.play().catch(() => {});
    });

    return { start, swell: () => ramp(0.85, 3) };
  })();

  async function showFinale() {
    sky.setLevel(1);
    hint.style.display = 'none';
    progress.style.display = 'none';
    memory.forEach((n) => n.g.classList.add('done'));
    stage.classList.add('is-fading');
    stage.hidden = false;
    void stage.offsetWidth;
    stage.classList.remove('is-fading');
    await wait(1200);
    finale();
  }

  $('open').addEventListener('click', async () => {
    music.start();
    intro.classList.add('is-fading');
    await wait(1200);
    intro.hidden = true;
    window.PupuGame.start(LINES, showFinale);
  });

})();
