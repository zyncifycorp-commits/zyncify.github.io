// Zyncify Journal: thread drawings, the rope beside each article, light/dark and the floating menu
{
  const $ = (q) => document.querySelector(q), TAU = Math.PI * 2, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (v) => { v = clamp(v); return v * v * (3 - 2 * v); }, mix = (a, b, p) => a + (b - a) * p;
  const sw = $('#switch'), tg = $('.mode'); let mode = 'light';
  try { mode = localStorage.getItem('zy-mode') || 'light'; } catch (e) {}
  const apply = (m) => { mode = m; sw.dataset.mode = m; document.documentElement.style.colorScheme = m; tg.setAttribute('aria-pressed', String(m === 'dark')); tg.setAttribute('aria-label', m === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'); try { localStorage.setItem('zy-mode', m); } catch (e) {} };
  apply(mode);

  const live = new Set(), again = [];
  const stage = (cv, setup, draw) => {
    const c = cv.getContext('2d'), st = { c, W: 0, H: 0, born: 0 };
    const size = () => { st.W = cv.clientWidth; st.H = cv.clientHeight; if (!st.W) return; const k = Math.min(devicePixelRatio || 1, st.H > 2400 ? 1.25 : innerWidth < 861 ? 1.5 : 2); cv.width = st.W * k; cv.height = st.H * k; c.setTransform(k, 0, 0, k, 0, 0); if (setup) setup(st); if (reduce) draw(st, 9); };
    const run = (t) => { if (st.W) { st.born = st.born || t; draw(st, t); } };
    new ResizeObserver(size).observe(cv); again.push(size);
    if (!reduce) new IntersectionObserver(([e]) => { e.isIntersecting ? live.add(run) : live.delete(run); }).observe(cv);
  };
  const loop = (now) => { if (!document.hidden) live.forEach((f) => f(now / 1000)); requestAnimationFrame(loop); };
  if (!reduce) requestAnimationFrame(loop);
  tg.addEventListener('click', () => { apply(mode === 'light' ? 'dark' : 'light'); if (reduce) again.forEach((f) => f()); });
  const trace = (c, n, fn) => { for (let j = 0; j <= n; j++) { const [x, y] = fn(j / n); j ? c.lineTo(x, y) : c.moveTo(x, y); } };

  // One complete drawing per topic. Units: the object sits inside -1..1 both ways
  const NAVY = '#0d1033', WHITE = '#fff', BLUE = '#2e30e8', CYAN = '#01abfb', PINK = '#ff4eb4';
  const art = (c, s) => {
    const A = {
      path(fn, fill, stroke, w = 0.011) { c.beginPath(); fn((x, y) => c.moveTo(x * s, y * s), (x, y) => c.lineTo(x * s, y * s), (...q) => c.bezierCurveTo(...q.map((v) => v * s))); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = Math.max(1.4, w * s); c.stroke(); } },
      oval(x, y, rx, ry, fill, stroke, w = 0.011) { c.beginPath(); c.ellipse(x * s, y * s, rx * s, ry * s, 0, 0, TAU); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = Math.max(1.4, w * s); c.stroke(); } },
      threads(n, seg, col, fn, w = 0.0045) { c.beginPath(); for (let k = 0; k < n; k++) trace(c, seg, (u) => { const [x, y] = fn(u, k); return [x * s, y * s]; }); c.strokeStyle = col; c.lineWidth = Math.max(1, w * s); c.stroke(); },
      within(fn, draw) { c.save(); c.beginPath(); fn((x, y) => c.moveTo(x * s, y * s), (x, y) => c.lineTo(x * s, y * s), (...q) => c.bezierCurveTo(...q.map((v) => v * s))); c.clip(); draw(); c.restore(); },
    };
    return A;
  };
  const DRAW = {
    book(c, s, t, ink) { // an open book, threads rising from it, a graduation cap above
      const A = art(c, s), top = (x) => { const u = Math.abs(x) / 0.92, v = 1 - u; return v ** 3 * -0.06 + 3 * v * v * u * -0.33 + 3 * v * u * u * -0.33 + u ** 3 * -0.16; };
      const tips = [], rise = (u, k) => { const f = k / 17 - 0.5, sway = Math.sin(t * 0.8 + k * 0.7) * 0.03; return [f * 0.16 + ease(u) * f * 1.75 + sway * u, mix(0.02, -0.52 - 0.42 * Math.cos(f * 2.6) + Math.sin(k * 4.1) * 0.05, u)]; };
      A.threads(18, 30, ink, rise); for (let k = 0; k < 18; k++) tips.push(rise(1, k)); tips.forEach(([x, y], k) => A.oval(x, y, 0.014, 0.014, k % 3 ? ink : WHITE));
      for (const d of [-1, 1]) {
        A.path((m, l, b) => { m(0, 0.02); b(d * 0.22, -0.2, d * 0.66, -0.24, d * 1, -0.1); l(d * 1, 0.6); b(d * 0.66, 0.5, d * 0.22, 0.52, 0, 0.72); c.closePath(); }, NAVY, NAVY, 0.02);
        for (let k = 5; k >= 0; k--) { const e = k * 0.009, y = k * 0.014; A.path((m, l) => { m(0, top(0) + y); for (let q = 1; q <= 24; q++) { const x = d * 0.92 * q / 24; l(x + d * e * q / 24, top(x) + y); } for (let q = 24; q >= 0; q--) { const x = d * 0.92 * q / 24; l(x + d * e * q / 24, top(x) + 0.63 + y); } c.closePath(); }, WHITE, NAVY, 0.006); }
        A.threads(11, 26, BLUE, (u, k) => { const x = d * mix(0.1, 0.83, d > 0 ? u * (k === 10 ? 0.5 : 1) : k === 10 ? mix(0.45, 1, u) : u); return [x, top(x) + 0.09 + k * 0.045 + Math.sin(u * 9 + t + k) * 0.003]; }, 0.007);
      }
      A.path((m, l) => { m(0, -0.06); l(0, 0.64); }, null, NAVY, 0.012);
      c.save(); c.translate(0, Math.sin(t * 1.1) * s * 0.018 + s * 0.02); c.rotate(Math.sin(t * 0.7) * 0.025);
      A.path((m, l, b) => { m(-0.24, -0.62); l(-0.24, -0.44); b(-0.14, -0.35, 0.14, -0.35, 0.24, -0.44); l(0.24, -0.62); c.closePath(); }, BLUE, NAVY);
      A.path((m, l) => { m(0, -0.88); l(0.47, -0.69); l(0, -0.5); l(-0.47, -0.69); c.closePath(); }, NAVY, NAVY, 0.02);
      A.threads(6, 2, '#6f8dff', (u, k) => { const f = 1 - (k + 1) / 7; return [mix(-0.45, 0, u) * f, -0.69 + mix(0, 0.18, u) * f]; }); A.threads(6, 2, '#6f8dff', (u, k) => { const f = 1 - (k + 1) / 7; return [mix(0, 0.45, u) * f, -0.69 + mix(0.18, 0, u) * f]; });
      const sw2 = Math.sin(t * 1.4) * 0.025; A.path((m, l, b) => { m(0, -0.69); l(0.36, -0.65); b(0.38, -0.58, 0.37 + sw2, -0.52, 0.37 + sw2, -0.46); }, null, PINK, 0.016);
      A.threads(7, 6, PINK, (u, k) => [0.37 + sw2 + (k / 6 - 0.5) * 0.07 * (0.3 + u), -0.46 + u * 0.14], 0.01); A.oval(0, -0.69, 0.022, 0.014, PINK);
      c.restore();
    },
    plate(c, s, t, ink) { // a full bowl of noodles on its saucer, chopsticks resting, steam curling
      const A = art(c, s), y0 = 0.1;
      for (let g = -1; g <= 1; g++) A.threads(7, 44, ink, (u, k) => { const f = k / 6 - 0.5; return [g * 0.3 + Math.sin(u * 6.5 - t * 1.1 + g * 1.5) * 0.1 * u + f * Math.sin(u * Math.PI) * 0.2, 0.05 - u * (g ? 0.84 : 1.0)]; }, 0.0055);
      A.oval(0, 0.86, 0.78, 0.1, NAVY); A.oval(0, 0.835, 0.78, 0.1, WHITE, NAVY); A.oval(0, 0.835, 0.6, 0.066, null, PINK, 0.008); A.oval(0, 0.835, 0.4, 0.045, NAVY);
      A.path((m, l) => { m(-0.27, 0.7); l(-0.31, 0.83); l(0.31, 0.83); l(0.27, 0.7); c.closePath(); }, WHITE, NAVY);
      const body = (m, l, b) => { m(-0.84, y0); b(-0.82, 0.48, -0.56, 0.76, -0.27, 0.76); l(0.27, 0.76); b(0.56, 0.76, 0.82, 0.48, 0.84, y0); c.closePath(); };
      A.path(body, WHITE);
      A.within(body, () => { // threads wound around the bowl, with a blue wave between two bands
        A.threads(15, 40, NAVY, (u, k) => [mix(-0.9, 0.9, u), y0 + 0.2 + k * 0.043 + Math.sin(u * Math.PI) * mix(0.13, 0.03, k / 14) - 0.1]);
        c.beginPath(); trace(c, 40, (u) => [mix(-0.9, 0.9, u) * s, (0.25 + Math.sin(u * Math.PI) * 0.13) * s]); c.strokeStyle = WHITE; c.lineWidth = 0.14 * s; c.stroke();
        A.threads(5, 120, BLUE, (u, k) => [mix(-0.9, 0.9, u), 0.235 + k * 0.011 + Math.sin(u * Math.PI) * 0.13 + Math.sin(u * 52) * 0.032], 0.007);
      });
      A.path(body, null, NAVY, 0.016);
      A.oval(0, y0, 0.84, 0.165, WHITE, NAVY, 0.016); A.oval(0, y0 + 0.008, 0.76, 0.132, BLUE, NAVY);
      c.save(); c.beginPath(); c.ellipse(0, (y0 + 0.008) * s, 0.75 * s, 0.128 * s, 0, 0, TAU); c.clip();
      A.threads(16, 60, WHITE, (u, k) => [mix(-0.8, 0.8, u), y0 - 0.11 + k * 0.0155 + Math.sin(u * 17 + k * 0.42 + Math.floor(k / 4) * 1.6) * 0.022], 0.0085);
      c.restore();
      A.oval(-0.33, y0 - 0.005, 0.17, 0.062, WHITE, NAVY); A.oval(-0.33, y0 - 0.005, 0.085, 0.032, PINK, NAVY, 0.006);
      for (let k = 0; k < 4; k++) A.oval(0.02 + k * 0.075, y0 + 0.055 - (k % 2) * 0.03, 0.036, 0.015, CYAN, NAVY, 0.006);
      for (const d of [0, 0.07]) { A.path((m, l) => { m(0.26 + d, y0 + 0.02); l(0.93 + d * 0.6, -0.52 + d); }, null, NAVY, 0.042); A.path((m, l) => { m(0.27 + d, y0 + 0.012); l(0.925 + d * 0.6, -0.516 + d); }, null, WHITE, 0.018); }
    },
    funnel(c, s, t, ink) { // likes, views and budget pour in; one enquiry drips out
      const A = art(c, s), y0 = -0.34, rx = 0.84, ry = 0.15;
      const heart = (r) => A.path((m, l, b) => { m(0, r * 0.9); b(-r * 1.5, -r * 0.1, -r * 0.8, -r * 1.1, 0, -r * 0.35); b(r * 0.8, -r * 1.1, r * 1.5, -r * 0.1, 0, r * 0.9); }, PINK, NAVY);
      const eye = (r) => { A.path((m, l, b) => { m(-r * 1.25, 0); b(-r * 0.6, -r * 0.95, r * 0.6, -r * 0.95, r * 1.25, 0); b(r * 0.6, r * 0.95, -r * 0.6, r * 0.95, -r * 1.25, 0); }, WHITE, NAVY); A.oval(0, 0, r * 0.42, r * 0.42, CYAN, NAVY); };
      const coin = (r) => { A.oval(0, 0, r, r, WHITE, NAVY); A.oval(0, 0, r * 0.78, r * 0.78, null, BLUE, 0.006); c.fillStyle = NAVY; c.font = `600 ${r * s * 1.05}px Poppins, system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('\u20b9', 0, r * s * 0.06); };
      A.oval(0, y0, rx, ry, NAVY, NAVY, 0.02); // the open mouth
      A.threads(6, 50, '#5a5fd6', (u, k) => [Math.cos(u * TAU) * rx * (0.9 - k * 0.13), y0 + 0.02 + k * 0.012 + Math.sin(u * TAU) * ry * (0.88 - k * 0.13)]);
      c.save(); c.beginPath(); c.rect(-s * 1.2, -s * 1.3, s * 2.4, s * (1.3 + y0)); c.ellipse(0, y0 * s, rx * 0.97 * s, ry * 0.94 * s, 0, 0, Math.PI); c.clip();
      const P = [[-0.52, 0, 0], [0.02, 1, 0.3], [0.5, 2, 0.62], [-0.24, 2, 0.48], [0.3, 0, 0.84], [-0.6, 1, 0.72], [0.62, 1, 0.14], [0.1, 0, 0.66]];
      P.forEach(([x, kind, off], k) => { const u = (t * 0.11 + off) % 1, y = mix(-1.02, y0 + 0.3, u), r = kind === 1 ? 0.088 : 0.092, xx = x * mix(1, 0.8, u); // each trails a few threads
        c.globalAlpha = clamp(u * 9); A.threads(3, 8, ink, (v, q) => [xx + (q - 1) * 0.035, Math.max(-1.08, y - r - 0.02 - (1 - v) * 0.15)]);
        c.save(); c.translate(xx * s, y * s); c.rotate(Math.sin(t * 1.2 + k * 2) * 0.16); [heart, eye, coin][kind](r); c.restore(); c.globalAlpha = 1; });
      c.restore();
      const cone = (m, l, b) => { m(-rx, y0); b(-rx * 0.98, y0 + 0.12, -0.2, 0.2, -0.12, 0.3); l(-0.095, 0.6); b(-0.05, 0.625, 0.05, 0.625, 0.095, 0.6); l(0.12, 0.3); b(0.2, 0.2, rx * 0.98, y0 + 0.12, rx, y0); b(rx * 0.97, y0 + ry * 1.3, -rx * 0.97, y0 + ry * 1.3, -rx, y0); c.closePath(); };
      A.path(cone, WHITE);
      A.within(cone, () => {
        A.threads(34, 30, BLUE, (u, k) => { const f = Math.sin((k / 33 - 0.5) * Math.PI), v = clamp(u / 0.7), w = (1 - v) ** 3 * rx + 3 * (1 - v) ** 2 * v * rx * 0.98 + 3 * (1 - v) * v * v * 0.2 + v ** 3 * 0.12, yy = (1 - v) ** 3 * y0 + 3 * (1 - v) ** 2 * v * (y0 + 0.12) + 3 * (1 - v) * v * v * 0.2 + v ** 3 * 0.3; return u < 0.7 ? [f * w, yy + Math.sqrt(1 - f * f) * ry * (1 - v)] : [f * mix(0.12, 0.095, (u - 0.7) / 0.3), mix(0.3, 0.63, (u - 0.7) / 0.3)]; }, 0.006);
      });
      A.path(cone, null, NAVY, 0.016);
      c.beginPath(); c.ellipse(0, y0 * s, rx * s, ry * s, 0, 0, Math.PI); c.strokeStyle = WHITE; c.lineWidth = 0.036 * s; c.stroke(); // rolled rim
      for (const d of [-0.019, 0.019]) { c.beginPath(); c.ellipse(0, (y0 + d) * s, rx * s, ry * s, 0, 0, Math.PI); c.strokeStyle = NAVY; c.lineWidth = Math.max(1.4, 0.009 * s); c.stroke(); }
      A.path((m, l, b) => { m(-0.132, 0.285); b(-0.06, 0.325, 0.06, 0.325, 0.132, 0.285); l(0.128, 0.345); b(0.06, 0.385, -0.06, 0.385, -0.128, 0.345); c.closePath(); }, PINK, NAVY);
      const d = Math.sin(t * 1.3) * 0.012; A.threads(3, 10, ink, (u, k) => [(k - 1) * 0.022 * (1 - u) + d * u, mix(0.62, 0.745 + d, u)], 0.008);
      c.save(); c.translate(d * s, d * s); const X = 0.21, Y = 0.74, B = 0.96, R = 0.07;
      A.path((m, l, b) => { m(-X + R, Y); l(X - R, Y); b(X, Y, X, Y, X, Y + R); l(X, B - R); b(X, B, X, B, X - R, B); l(-0.04, B); l(-0.13, B + 0.085); l(-0.12, B); b(-X, B, -X, B, -X, B - R); l(-X, Y + R); b(-X, Y, -X, Y, -X + R, Y); c.closePath(); }, WHITE, NAVY, 0.014);
      for (let k = -1; k <= 1; k++) A.oval(k * 0.09, (Y + B) / 2 - Math.max(0, Math.sin(t * 3 - k)) * 0.014, 0.024, 0.024, PINK); c.restore();
    },
  };
  document.querySelectorAll('canvas[data-draw]').forEach((cv) => stage(cv, null, (st, t) => {
    const { c, W, H, born } = st, g = reduce ? 1 : ease((t - born) / 0.9), s = Math.min(W * 0.425, H * (H < 420 ? 0.46 : 0.43));
    c.clearRect(0, 0, W, H); c.save(); c.translate(W * 0.5, H * 0.51 + (1 - g) * 40); c.globalAlpha = 1; cv.style.opacity = g; c.lineJoin = c.lineCap = 'round';
    DRAW[cv.dataset.draw](c, s, t, getComputedStyle(cv).color); c.restore();
  }));

  // Woven words
  document.querySelectorAll('canvas[data-word]').forEach((cv) => stage(cv, (st) => {
    const { W, H } = st, o = document.createElement('canvas'), x = o.getContext('2d', { willReadFrequently: true }), F = (n) => `600 ${n}px Poppins, system-ui, sans-serif`; o.width = W; o.height = H;
    const T = cv.dataset.word.split('|'); x.font = F(100); const fs = Math.min(W * 0.92 / (Math.max(...T.map((s) => x.measureText(s).width)) / 100), H * (T.length > 1 ? 0.42 : 0.86));
    x.font = F(fs); x.textAlign = 'center'; T.forEach((s, i) => x.fillText(s, W / 2, T.length > 1 ? H / 2 + (i ? fs * 0.92 : -fs * 0.1) : H / 2 + fs * 0.3));
    st.n = Math.round(H / Math.max(W < 861 ? 1.9 : 2.8, fs / 38)); st.d = x.getImageData(0, 0, W, H).data; st.w = W;
  }, ({ c, W, H, d, n, w }, t) => {
    if (!d) return; c.clearRect(0, 0, W, H); const dark = mode === 'dark' || cv.closest('.end'), g = c.createLinearGradient(0, 0, W, 0); (dark ? ['#01abfb', '#6f78ff', '#a765ff', '#ff4eb4'] : ['#01abfb', '#2e30e8', '#8329ea', '#ff4eb4']).forEach((x, i) => g.addColorStop(i / 3, x)); c.strokeStyle = g;
    const S = W < 861 ? 1 : 4, thin = new Path2D(), thick = new Path2D(), gap = H / n;
    for (let i = 0; i < n; i++) { const y0 = Math.floor((i + 0.5) * gap); let on = false;
      for (let x = 0; x <= W; x += S) { const y = y0 + Math.sin(x * 0.005 + t * 0.9 + i * 0.07) * 3.2; if (i % 2 === 0 && x % (S * 4) === 0) x ? thin.lineTo(x, y) : thin.moveTo(x, y);
        if (d[(y0 * w + Math.min(w - 1, x)) * 4 + 3] > 120) { on ? thick.lineTo(x, y) : thick.moveTo(x, y); on = true; } else on = false; } }
    c.globalAlpha = 0.24; c.lineWidth = 0.8; c.stroke(thin); c.globalAlpha = 1; c.lineWidth = Math.max(1.3, gap * 0.74); c.stroke(thick);
  }));

  // The rope beside an article: knots up at the problems, runs straight by the results
  const rope = $('#rope');
  if (rope) stage(rope, (st) => {
    const T = rope.getBoundingClientRect().top, box = (e) => { const r = e.getBoundingClientRect(); return [r.top - T, r.bottom - T]; };
    st.bad = box($('.pains')); st.good = box($('.wins'));
  }, ({ c, W, H, bad, good }, t) => {
    const top = rope.getBoundingClientRect().top, tip = reduce ? H : innerHeight * 0.74 - top, from = Math.max(0, -top - 120), to = Math.min(H, tip, -top + innerHeight + 120), N = W < 100 ? 7 : 22, cx = W * 0.5, step = 7;
    c.clearRect(0, Math.max(0, -top - 200), W, innerHeight + 400); if (to <= from) return;
    const g = c.createLinearGradient(0, 0, 0, H), dk = mode === 'dark'; [['#01abfb', 0], [dk ? '#6f78ff' : '#2e30e8', 0.3], [dk ? '#a765ff' : '#8329ea', 0.62], ['#ff4eb4', 1]].forEach(([x, p]) => g.addColorStop(p, x)); c.strokeStyle = g; c.lineWidth = 1.2; c.beginPath();
    for (let i = 0; i < N; i++) { const ph = i / N * TAU, f = i / (N - 1) - 0.5; let on = false;
      for (let y = from - from % step; y <= to; y += step) {
        const mid = (bad[0] + bad[1]) / 2, half = (bad[1] - bad[0]) / 2 + 90, k = ease(1 - Math.abs(y - mid) / half) * 1.0, calm = ease((y - bad[1]) / Math.max(1, good[0] - bad[1])), end = tip - y < 160 ? 1 + ease(1 - (tip - y) / 160) * 1.6 : 1;
        const rope = Math.cos(ph + y * 0.013 + t * 0.5) * W * 0.085 * end, flat = f * W * 0.24, messy = (Math.sin(y * 0.021 + ph * 2.3 + t * 0.35) * 0.24 + Math.sin(y * 0.047 - ph * 3.1) * 0.14) * W * k;
        const x = cx + mix(rope, flat, calm) + messy, yy = y + Math.cos(y * 0.035 + ph * 1.7 + t * 0.3) * W * 0.16 * k; on ? c.lineTo(x, yy) : c.moveTo(x, yy); on = true; } }
    c.stroke();
  });

  // Threads gather into the Book a call button
  const go = $('#gather'); if (go) stage(go, null, ({ c, W, H }, t) => {
    const r = go.getBoundingClientRect(), b = $('.go a').getBoundingClientRect(), bx = b.right - r.left - 14, by = b.top - r.top + b.height / 2, e = reduce ? 1 : ease((innerHeight - r.top) / (innerHeight * 0.95));
    c.clearRect(0, 0, W, H); [['#01abfb', 0], ['#ff4eb4', 1], ['#fff', 2]].forEach(([col, q]) => { c.strokeStyle = col; c.lineWidth = 1.2; c.globalAlpha = q === 2 ? 0.6 : 0.95; c.beginPath(); for (let i = q; i < 42; i += 3) { const f = i / 41 - 0.5; trace(c, 50, (u) => { const o = mix(1, ease(u), e); return [bx + (W + 20 - bx) * u, by + f * (H * 1.1 * o + 26) - H * 0.12 * o + Math.sin(u * 5 + t * 0.6 + i * 0.2) * 22 * o]; }); } c.stroke(); });
  });
  document.fonts.load('600 100px Poppins').then(() => setTimeout(() => again.forEach((f) => f()), 60), () => {});

  // Floating menu
  const b = $('#dkm'), m = $('#menu'), rest = [...document.querySelectorAll('#switch > :not(.mn):not(.dk)')];
  const open = (on) => { m.classList.toggle('on', on); b.setAttribute('aria-expanded', String(on)); b.setAttribute('aria-label', on ? 'Close menu' : 'Open menu'); document.documentElement.style.overflow = on ? 'hidden' : ''; rest.forEach((e) => { e.inert = on; }); };
  b.addEventListener('click', () => open(!m.classList.contains('on'))); m.addEventListener('click', (e) => { if (e.target.closest('a')) open(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && m.classList.contains('on')) { open(false); b.focus(); } });
}
