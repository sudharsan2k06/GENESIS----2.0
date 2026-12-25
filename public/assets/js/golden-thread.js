/* GENESIS 2.0 - golden energy thread
   A thin translucent golden thread drifts along smooth Bezier curves, then,
   without ever stopping, draws a complete Yin-Yang (outline + inner S-curve).
   The finished symbol glows, turns gently and dissolves into golden particles.
   One temporary canvas is created per appearance and removed afterwards. */
(() => {
  'use strict';

  if (window.GenesisThread) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reducedMotion.matches) return;

  const TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const ease = (t) => t * t * (3 - 2 * t);

  const HOLD_SECONDS = 3;
  const SWEEP_SECONDS = 1.7;
  const CHUNK = 6;

  let nextTimer = 0;
  let playing = false;
  let sprites = null;

  const schedule = (minSeconds, maxSeconds) => {
    window.clearTimeout(nextTimer);
    nextTimer = window.setTimeout(play, rand(minSeconds, maxSeconds) * 1000);
  };

  const makeSprites = () => {
    const make = (stops) => {
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const g = c.getContext('2d');
      const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      stops.forEach(([at, color]) => grad.addColorStop(at, color));
      g.fillStyle = grad;
      g.fillRect(0, 0, 64, 64);
      return c;
    };
    return {
      head: make([
        [0, 'rgba(255,250,228,1)'],
        [0.22, 'rgba(255,218,110,0.75)'],
        [0.6, 'rgba(240,170,50,0.2)'],
        [1, 'rgba(240,170,50,0)']
      ]),
      aura: make([
        [0, 'rgba(255,214,102,0.05)'],
        [0.55, 'rgba(255,200,80,0.22)'],
        [0.8, 'rgba(240,170,50,0.1)'],
        [1, 'rgba(240,170,50,0)']
      ])
    };
  };

  /* Build one continuous, uniformly sampled path:
     smooth wandering Bezier chain -> circle outline -> S-curve. */
  const buildPath = (W, H, small, hero) => {
    const title = hero.querySelector('.hero h1') || hero.querySelector('h1');
    const rect = title ? title.getBoundingClientRect() : null;
    const heroRect = hero.getBoundingClientRect();
    const C = {
      x: W / 2,
      y: rect ? (rect.top - heroRect.top) + rect.height * 0.34 : H * 0.43
    };
    const R = clamp(Math.min(W * 0.19, H * 0.19), small ? 62 : 92, small ? 105 : 158);
    const raw = [];
    const entry = { x: C.x, y: C.y - R };
    raw.push(entry);

    // Draw the outer circle as one continuous thread.
    for (let k = 1; k <= 180; k += 1) {
      const phi = -Math.PI / 2 + (k / 180) * TAU;
      raw.push({ x: C.x + R * Math.cos(phi), y: C.y + R * Math.sin(phi) });
    }
    const rawCircleEnd = raw.length - 1;

    // Draw the familiar inner S-curve to complete the Yin-Yang.
    const h = R / 2;
    for (let k = 1; k <= 60; k += 1) {
      const a = -Math.PI / 2 + (k / 60) * Math.PI;
      raw.push({ x: C.x + h * Math.cos(a), y: C.y - h + h * Math.sin(a) });
    }
    for (let k = 1; k <= 60; k += 1) {
      const a = -Math.PI / 2 - (k / 60) * Math.PI;
      raw.push({ x: C.x + h * Math.cos(a), y: C.y + h + h * Math.sin(a) });
    }

    const cum = new Float32Array(raw.length);
    for (let i = 1; i < raw.length; i += 1) {
      cum[i] = cum[i - 1] + Math.hypot(raw[i].x - raw[i - 1].x, raw[i].y - raw[i - 1].y);
    }

    const ds = small ? 2.8 : 2.5;
    const N = Math.floor(cum[raw.length - 1] / ds) + 1;
    const xs = new Float32Array(N);
    const ys = new Float32Array(N);
    let j = 0;
    for (let i = 0; i < N; i += 1) {
      const distance = i * ds;
      while (j < raw.length - 2 && cum[j + 1] < distance) j += 1;
      const span = cum[j + 1] - cum[j] || 1;
      const f = clamp((distance - cum[j]) / span, 0, 1);
      xs[i] = raw[j].x + (raw[j + 1].x - raw[j].x) * f;
      ys[i] = raw[j].y + (raw[j + 1].y - raw[j].y) * f;
    }

    return {
      xs, ys, N, ds, R, C,
      iEntry: 0,
      iCircleEnd: Math.round(cum[rawCircleEnd] / ds),
      eyes: [
        { x: C.x, y: C.y - h },
        { x: C.x, y: C.y + h }
      ]
    };
  };

  function play() {
    if (playing) return;
    const homeHero = document.querySelector('.hero');
    if (!homeHero) return;
    const heroBounds = homeHero.getBoundingClientRect();
    if (document.hidden || reducedMotion.matches || heroBounds.bottom <= 0 || heroBounds.top >= window.innerHeight) {
      schedule(3, 6);
      return;
    }

    const hero = document.querySelector('.hero');
    if (!hero) return;
    const W = hero.clientWidth;
    const H = hero.clientHeight;
    const small = W < 700;
    const dpr = Math.min(window.devicePixelRatio || 1, small ? 1.25 : 1.75);
    const sc = small ? 0.8 : 1;

    const canvas = document.createElement('canvas');
    canvas.className = 'genesis-thread-layer';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      schedule(8, 16);
      return;
    }

    playing = true;
    if (!sprites) sprites = makeSprites();
    hero.appendChild(canvas);

    const path = buildPath(W, H, small, hero);
    const { xs, ys, N, ds, R, C, iEntry, iCircleEnd, eyes } = path;
    const sEntry = iEntry * ds;
    const sCircleEnd = iCircleEnd * ds;
    const sTotal = (N - 1) * ds;
    const minDim = Math.min(W, H);
    const tailLen = 0;
    const baseSpeed = clamp(minDim * 0.62, 280, 560);
    const spinDir = Math.random() < 0.5 ? -1 : 1;

    // Particle pool: created once, spawned along the symbol while it dissolves.
    const perPoint = small ? 2 : 1;
    const symbolPoints = N - iEntry;
    const M = symbolPoints * perPoint;
    const pIndex = new Uint32Array(M);
    const pSpawn = new Float32Array(M);
    const pState = new Uint8Array(M);
    const pX = new Float32Array(M);
    const pY = new Float32Array(M);
    const pVX = new Float32Array(M);
    const pVY = new Float32Array(M);
    const pAge = new Float32Array(M);
    const pLife = new Float32Array(M);
    const pSize = new Float32Array(M);
    const pPhase = new Float32Array(M);
    for (let m = 0; m < M; m += 1) {
      const idx = iEntry + Math.floor(m / perPoint);
      pIndex[m] = idx;
      pSpawn[m] = ((idx - iEntry) / Math.max(1, symbolPoints - 1)) * SWEEP_SECONDS + rand(0, 0.12);
      pSize[m] = rand(0.8, 2.4) * (small ? 0.85 : 1);
      pPhase[m] = rand(0, TAU);
    }

    let raf = 0;
    let last = performance.now();
    let time = 0;
    let headS = 0;
    let tComplete = null;
    let spinAngle = 0;
    let spawned = 0;
    let alive = 0;

    const finish = () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      reducedMotion.removeEventListener('change', onMotionChange);
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.remove();
      playing = false;
      schedule(5, 12);
    };
    const onResize = () => {
      if (hero.clientWidth !== W || hero.clientHeight !== H) finish();
    };
    const onMotionChange = () => {
      if (reducedMotion.matches) finish();
    };
    const onVisibility = () => {
      last = performance.now();
    };
    window.addEventListener('resize', onResize);
    reducedMotion.addEventListener('change', onMotionChange);
    document.addEventListener('visibilitychange', onVisibility);

    const strokeChunk = (i0, i1, a, widthBoost) => {
      ctx.beginPath();
      ctx.moveTo(xs[i0], ys[i0]);
      for (let k = i0 + 1; k <= i1; k += 1) ctx.lineTo(xs[k], ys[k]);
      ctx.strokeStyle = `rgba(255,190,60,${(0.14 * a).toFixed(3)})`;
      ctx.lineWidth = 9 * sc * widthBoost;
      ctx.stroke();
      ctx.strokeStyle = `rgba(255,214,102,${(0.38 * a).toFixed(3)})`;
      ctx.lineWidth = 3.2 * sc;
      ctx.stroke();
      ctx.strokeStyle = `rgba(255,246,214,${(0.95 * a).toFixed(3)})`;
      ctx.lineWidth = 1.3 * sc;
      ctx.stroke();
    };

    const spawnParticle = (m) => {
      const idx = pIndex[m];
      const dx = xs[idx] - C.x;
      const dy = ys[idx] - C.y;
      const cos = Math.cos(spinAngle);
      const sin = Math.sin(spinAngle);
      const rx = dx * cos - dy * sin;
      const ry = dx * sin + dy * cos;
      const dist = Math.hypot(rx, ry) || 1;
      const nx = rx / dist;
      const ny = ry / dist;
      const push = rand(25, 140) * sc;
      const swirl = rand(-40, 40) * sc;
      pX[m] = C.x + rx;
      pY[m] = C.y + ry;
      pVX[m] = nx * push - ny * swirl + rand(-25, 25);
      pVY[m] = ny * push + nx * swirl + rand(-25, 25) - rand(5, 30);
      pLife[m] = rand(1.3, 3);
      pAge[m] = 0;
      pState[m] = 1;
      spawned += 1;
      alive += 1;
    };

    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      time += dt;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const fadeIn = ease(clamp(time / 0.9, 0, 1));

      if (tComplete === null) {
        const ramp = 0.45 + 0.55 * ease(clamp(time / 1.2, 0, 1));
        const slowEnd = 1 - 0.35 * ease(clamp((headS - (sTotal - 200)) / 200, 0, 1));
        headS = Math.min(sTotal, headS + baseSpeed * ramp * slowEnd * dt);
        if (headS >= sTotal) tComplete = time;
      }
      const hold = tComplete === null ? 0 : time - tComplete;
      const tDiss = hold - HOLD_SECONDS;
      if (tComplete !== null) {
        spinAngle += spinDir * 0.55 * ease(clamp(hold / 1.2, 0, 1)) * dt;
      }
      const headIdx = Math.min(N - 1, Math.floor(headS / ds));

      // soft aura behind the finished symbol
      if (tComplete !== null) {
        const pulse = 1 + 0.12 * Math.sin(time * 3.2);
        const auraAlpha =
          0.55 * ease(clamp(hold / 1, 0, 1)) * pulse * (1 - ease(clamp(tDiss / 1.2, 0, 1)));
        if (auraAlpha > 0.01) {
          const size = R * 3;
          ctx.globalAlpha = clamp(auraAlpha, 0, 1);
          ctx.drawImage(sprites.aura, C.x - size / 2, C.y - size / 2, size, size);
          ctx.globalAlpha = 1;
        }
      }

      // wandering tail, fading away while the circle is being drawn
      const tailHead = Math.min(headS, sEntry);
      const tailKill =
        1 - ease(clamp(((headS - sEntry) / Math.max(1, sCircleEnd - sEntry)) * 1.3, 0, 1));
      if (tailKill > 0.01) {
        const startIdx = Math.max(0, Math.floor((tailHead - tailLen) / ds));
        const endIdx = Math.min(headIdx, iEntry);
        for (let i = startIdx; i < endIdx; i += CHUNK) {
          const i1 = Math.min(i + CHUNK, endIdx);
          const d = tailHead - i * ds;
          const a = Math.pow(clamp(1 - d / tailLen, 0, 1), 1.4) * tailKill * fadeIn;
          if (a > 0.01) strokeChunk(i, i1, a, 1);
        }
      }

      // the symbol itself (drawn with the same thread), rotating about its centre
      ctx.save();
      ctx.translate(C.x, C.y);
      ctx.rotate(spinAngle);
      ctx.translate(-C.x, -C.y);
      const boost = 1 + 0.6 * ease(clamp(hold / 1, 0, 1)) * (1 + 0.15 * Math.sin(time * 3.2));
      for (let i = iEntry; i < headIdx; i += CHUNK) {
        const i1 = Math.min(i + CHUNK, headIdx);
        let a = fadeIn;
        if (tDiss > 0) {
          const u = (i - iEntry) / Math.max(1, symbolPoints - 1);
          a *= 1 - ease(clamp((tDiss - u * SWEEP_SECONDS) / 0.35, 0, 1));
        }
        if (a > 0.01) strokeChunk(i, i1, a, boost);
      }

      if (tComplete !== null) {
        const eyeAlpha =
          ease(clamp((hold - 0.1) / 0.8, 0, 1)) * (1 - ease(clamp((tDiss - 0.3) / 0.6, 0, 1)));
        if (eyeAlpha > 0.01) {
          const eyeR = R * 0.075;
          for (let e = 0; e < eyes.length; e += 1) {
            ctx.globalAlpha = eyeAlpha;
            ctx.drawImage(sprites.head, eyes[e].x - eyeR * 3, eyes[e].y - eyeR * 3, eyeR * 6, eyeR * 6);
          }
          ctx.globalAlpha = 1;
        }
      }
      ctx.restore();

      // glowing head, fading out as the symbol closes
      const headAlpha = 1 - ease(clamp((headS - (sTotal - 120)) / 120, 0, 1));
      if (headAlpha > 0.01) {
        const f = headS / ds - headIdx;
        const next = Math.min(N - 1, headIdx + 1);
        const hx = xs[headIdx] + (xs[next] - xs[headIdx]) * f;
        const hy = ys[headIdx] + (ys[next] - ys[headIdx]) * f;
        const size = 38 * sc;
        ctx.globalAlpha = headAlpha * fadeIn;
        ctx.drawImage(sprites.head, hx - size / 2, hy - size / 2, size, size);
        ctx.globalAlpha = 1;
      }

      // particles
      if (tDiss > 0) {
        for (let m = 0; m < M; m += 1) {
          if (pState[m] === 0 && tDiss >= pSpawn[m]) spawnParticle(m);
        }
        const drag = Math.exp(-1.2 * dt);
        ctx.fillStyle = 'rgb(255,216,112)';
        for (let m = 0; m < M; m += 1) {
          if (pState[m] !== 1) continue;
          pAge[m] += dt;
          if (pAge[m] >= pLife[m]) {
            pState[m] = 2;
            alive -= 1;
            continue;
          }
          pVX[m] = pVX[m] * drag + Math.sin(time * 0.8 + pY[m] * 0.01) * 6 * dt;
          pVY[m] = pVY[m] * drag;
          pX[m] += pVX[m] * dt;
          pY[m] += pVY[m] * dt;
          const life = 1 - pAge[m] / pLife[m];
          const a = Math.pow(life, 1.5) * (0.65 + 0.35 * Math.sin(pAge[m] * 14 + pPhase[m]));
          const r = pSize[m] * (0.6 + 0.4 * life);
          if (pSize[m] > 1.5) {
            ctx.globalAlpha = a * 0.25;
            ctx.beginPath();
            ctx.arc(pX[m], pY[m], r * 2.6, 0, TAU);
            ctx.fill();
          }
          ctx.globalAlpha = a;
          ctx.beginPath();
          ctx.arc(pX[m], pY[m], r, 0, TAU);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        if (spawned >= M && alive <= 0) {
          finish();
          return;
        }
      }

      raf = window.requestAnimationFrame(frame);
    };

    raf = window.requestAnimationFrame(frame);
  }

  window.GenesisThread = { play };
  schedule(2, 4);
})();
