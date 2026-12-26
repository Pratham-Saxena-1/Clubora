import { useCallback, useEffect, useRef, useState } from 'react';
import './CluboraIntro.css';

// Exact 10-petal geometry from CluboraMark.jsx (viewBox 0 0 40 40)
const PETAL_PATH = 'M20 14C13 12 13 4 20 0C18 5 24 9 20 14Z';
const TOTAL_DURATION_MS = 3200;
const POST_COMPLETE_HOLD_MS = 360;
const EXIT_DURATION_MS = 460;
const REDUCED_HOLD_MS = 420;
const BURST_P = 0.34;
const SCATTER_END_P = 0.56;
const MORPH_END_P = 0.88;
const BURST_TURNS = 5.75; // Rapid spin before shattering
const BURST_ANGLE = BURST_TURNS * Math.PI * 2;
const BURST_SCALE = 1.06;

const clamp01 = v => Math.min(1, Math.max(0, v));
const smoothstep = (edge0, edge1, x) => {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};
const easeInOutCubic = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function hashFloat(seed) {
  let s = (seed + 0x6d2b79f5) | 0;
  s = Math.imul(s ^ (s >>> 15), 1 | s);
  s = (s + Math.imul(s ^ (s >>> 7), 61 | s)) ^ s;
  return ((s ^ (s >>> 14)) >>> 0) / 4294967296;
}

function drawVectorMark(ctx, cx, cy, size, angle, scale = 1, alpha = 1) {
  if (typeof Path2D === 'undefined') return;
  const petal = new Path2D(PETAL_PATH);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.scale((size / 40) * scale, (size / 40) * scale);
  ctx.translate(-20, -20);
  for (let i = 0; i < 10; i += 1) {
    ctx.save();
    ctx.translate(20, 20);
    ctx.rotate((36 * i * Math.PI) / 180);
    ctx.translate(-20, -20);
    ctx.fill(petal);
    ctx.restore();
  }
  ctx.restore();
}

function sampleMaskPoints(canvas, step, alphaThreshold = 90) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return [];
  const { width, height } = canvas;
  const data = ctx.getImageData(0, 0, width, height).data;
  const points = [];
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      if (data[(y * width + x) * 4 + 3] > alphaThreshold) {
        points.push([x, y]);
      }
    }
  }
  return points;
}

// Custom display capitals in a 100-unit cap height. Use the same outlines for
// the particle destinations and the final frame, independent of font loading.
const LETTERS = [
  // C
  [0, 'M79 29H77C73 10 62 1 47 1C26 1 18 21 18 50C18 80 27 99 48 99C64 99 76 88 80 68H82L80 94C69 99 59 102 47 102C19 102 0 81 0 50C0 20 20 -2 47 -2C59 -2 68 1 75 5L78 0H80Z'],
  // L
  [91, 'M0 0H42V2C30 3 28 4 28 12V91C28 96 29 97 36 97H43C60 97 68 90 74 69H76L72 100H0V98C10 97 12 96 12 88V12C12 4 10 3 0 2Z'],
  // U
  [163, 'M0 0H41V2C30 3 28 4 28 12V65C28 87 34 97 52 97C71 97 80 84 80 64V19C80 6 78 3 65 2V0H97V2C86 3 84 6 84 19V64C84 90 71 102 49 102C26 102 12 91 12 65V12C12 4 10 3 0 2Z'],
  // B
  [266, 'M0 0H42C64 0 76 9 76 23C76 36 66 44 51 47C71 49 82 58 82 73C82 90 67 100 44 100H0V98C10 97 12 96 12 88V12C12 4 10 3 0 2ZM28 3V46H38C53 46 59 38 59 24C59 10 53 3 40 3ZM28 49V90C28 96 29 97 36 97H42C57 97 64 89 64 73C64 57 56 49 39 49Z'],
  // O
  [358, 'M47 -2C74 -2 94 20 94 50C94 80 74 102 47 102C20 102 0 80 0 50C0 20 20 -2 47 -2ZM46 1C26 1 18 20 18 48C18 79 27 99 48 99C68 99 76 80 76 52C76 21 67 1 46 1Z'],
  // R, with a curved leg that trails below the final A
  [462, 'M0 0H41C64 0 78 9 78 25C78 39 67 48 49 51C62 54 68 63 75 78C86 101 94 111 116 110V112C88 118 72 106 61 86L50 65C45 56 42 53 34 53H28V88C28 96 30 97 41 98V100H0V98C10 97 12 96 12 88V12C12 4 10 3 0 2ZM28 3V50H37C53 50 61 43 61 26C61 11 53 3 39 3Z'],
  // A
  [558, 'M45 -2H48L84 88C87 95 89 97 97 98V100H56V98C67 97 69 95 66 87L58 67H22L16 83C12 94 14 97 27 98V100H-3V98C5 97 8 93 12 83ZM23 64H57L40 20Z']
];

const wordmark = typeof Path2D === 'undefined' ? null : LETTERS.map(([x, path]) => [x, new Path2D(path)]);

function drawWordmark(ctx, cx, cy, width) {
  ctx.save();
  if (wordmark) {
    const scale = width / 655;
    ctx.translate(cx - width / 2, cy - 50 * scale);
    ctx.scale(scale, scale);
    for (const [offset, letter] of wordmark) {
      ctx.save();
      ctx.translate(offset, 0);
      ctx.fill(letter, 'evenodd');
      ctx.restore();
    }
  } else {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `${width / 5}px serif`;
    ctx.fillText('CLUBORA', cx, cy, width);
  }
  ctx.restore();
}

function buildParticles(width, height, inkColor) {
  const cx = width * 0.5;
  const cy = height * 0.5;
  const logoSize = Math.min(185, Math.max(108, Math.min(width, height) * 0.42));
  const wordWidth = Math.min(610, width * 0.94, height * 2.6);
  const step = width < 480 ? 2 : 3;

  const offLogo = document.createElement('canvas');
  offLogo.width = width;
  offLogo.height = height;
  const logoCtx = offLogo.getContext('2d');
  if (logoCtx) {
    logoCtx.fillStyle = inkColor;
    drawVectorMark(logoCtx, cx, cy, logoSize, BURST_ANGLE, BURST_SCALE, 1);
  }
  const logoPts = sampleMaskPoints(offLogo, step, 85);

  const offText = document.createElement('canvas');
  offText.width = width;
  offText.height = height;
  const textCtx = offText.getContext('2d');
  if (textCtx) {
    textCtx.fillStyle = inkColor;
    drawWordmark(textCtx, cx, cy, wordWidth);
  }
  const textPts = sampleMaskPoints(offText, step, 80);

  if (!logoPts.length || !textPts.length) {
    return { particles: [], logoSize, wordWidth };
  }

  // Cap around ~1200 fragments for crisp scatter density and smooth 60fps
  const targetCount = Math.min(1200, Math.max(logoPts.length, textPts.length));
  const particles = [];
  const limitX = Math.max(60, width * 0.5 - 24);
  const limitY = Math.max(60, height * 0.5 - 24);
  const maxSpreadX = Math.min(limitX * 0.85, Math.max(logoSize * 1.35, 175));
  const maxSpreadY = Math.min(limitY * 0.82, Math.max(logoSize * 1.0, 125));

  for (let i = 0; i < targetCount; i += 1) {
    const lp = logoPts[Math.floor((i * logoPts.length) / targetCount) % logoPts.length];
    const tp = textPts[Math.floor((i * textPts.length) / targetCount) % textPts.length];
    const dx = lp[0] - cx;
    const dy = lp[1] - cy;
    const dist = Math.hypot(dx, dy) || 1;
    const nx = dx / dist;
    const ny = dy / dist;
    // Tangential component preserves rotational inertia during shatter
    const tx = -ny;
    const ty = nx;
    const r1 = hashFloat(i * 3 + 1);
    const r2 = hashFloat(i * 3 + 2);
    const r3 = hashFloat(i * 3 + 3);
    const radialGain = 0.42 + r1 * 0.72;
    const tangentGain = 0.25 + r2 * 0.48;
    const offX = (lp[0] - cx) + nx * radialGain * maxSpreadX + tx * tangentGain * maxSpreadX * 0.58 + (r3 - 0.5) * 26;
    const offY = (lp[1] - cy) + ny * radialGain * maxSpreadY + ty * tangentGain * maxSpreadY * 0.58 + (r1 - 0.5) * 20;
    const ellipNorm = Math.hypot(offX / limitX, offY / limitY);
    const softScale = ellipNorm > 1e-4 ? Math.tanh(ellipNorm) / ellipNorm : 1;

    particles.push({
      sx: lp[0],
      sy: lp[1],
      bx: cx + offX * softScale,
      by: cy + offY * softScale,
      tx: tp[0],
      ty: tp[1],
      size: 1.4 + r2 * 1.75,
      rot: r3 * Math.PI * 2,
      spin: (r1 - 0.5) * 8,
      delay: r2 * 0.16,
      arc: (r3 - 0.5) * 40
    });
  }

  return { particles, logoSize, wordWidth };
}

export default function CluboraIntro({ onComplete }) {
  const [leaving, setLeaving] = useState(false);
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const fillRef = useRef(null);
  const pctRef = useRef(null);
  const barRef = useRef(null);
  const doneRef = useRef(false);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const setProgress = useCallback(ratio => {
    const clamped = clamp01(ratio);
    const pct = Math.round(clamped * 100);
    if (fillRef.current) fillRef.current.style.width = `${clamped * 100}%`;
    if (pctRef.current) pctRef.current.textContent = `${pct}%`;
    if (barRef.current) barRef.current.setAttribute('aria-valuenow', String(pct));
  }, []);

  const triggerExit = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    setProgress(1);
    setLeaving(true);
    setTimeout(() => onCompleteRef.current?.(), EXIT_DURATION_MS);
  }, [setProgress]);

  useEffect(() => {
    const onKey = event => {
      if (event.key === 'Escape' || event.key === 'Enter' || event.key === ' ') {
        triggerExit();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [triggerExit]);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return undefined;

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const computed = getComputedStyle(document.documentElement);
    const inkColor = computed.getPropertyValue('--ink').trim() || '#181818';
    const reduced =
      typeof window !== 'undefined' && (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);

    let scene;

    const rebuildScene = () => {
      const rect = stage.getBoundingClientRect();
      const width = Math.max(1, Math.round(rect.width));
      const height = Math.max(1, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const built = buildParticles(width, height, inkColor);
      scene = { width, height, dpr, ...built };
    };

    const drawFrame = p => {
      const { width, height, particles, logoSize, wordWidth } = scene;
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = inkColor;

      const cx = width * 0.5;
      const cy = height * 0.5;

      if (reduced) {
        drawWordmark(ctx, cx, cy, wordWidth);
        return;
      }

      if (p < BURST_P) {
        // Phase 1: Big CluboraMark spins rapidly, accelerating up to peak velocity
        const spinT = p / BURST_P;
        const speedCurve = Math.pow(spinT, 1.85);
        const angle = BURST_ANGLE * speedCurve;
        const scale = 0.86 + 0.14 * smoothstep(0, 0.25, spinT) + (BURST_SCALE - 1) * Math.pow(spinT, 4);
        const alpha = smoothstep(0, 0.12, spinT);
        drawVectorMark(ctx, cx, cy, logoSize, angle, scale, alpha);
        return;
      }

      if (p < SCATTER_END_P) {
        // Phase 2: Scatter seamlessly from the fast-spinning mark into tiny ink fragments
        const scatterT = (p - BURST_P) / (SCATTER_END_P - BURST_P);
        const spread = 1 - Math.pow(1 - scatterT, 2.15);
        const settleFade = 0.92;
        ctx.globalAlpha = settleFade;
        for (let i = 0; i < particles.length; i += 1) {
          const pt = particles[i];
          const x = pt.sx + (pt.bx - pt.sx) * spread;
          const y = pt.sy + (pt.by - pt.sy) * spread;
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(pt.rot + pt.spin * spread);
          ctx.fillRect(-pt.size * 0.55, -pt.size * 0.45, pt.size * 1.1, pt.size * 0.9);
          ctx.restore();
        }
        ctx.globalAlpha = 1;
        return;
      }

      // Phase 3 & 4: Fragments swirl together and condense into crisp CLUBORA typography
      const morphT = clamp01((p - SCATTER_END_P) / (MORPH_END_P - SCATTER_END_P));
      const wordAlpha = smoothstep(0.76, 1.0, morphT);
      const dotAlpha = 1 - wordAlpha;

      if (dotAlpha > 0.01) {
        ctx.globalAlpha = dotAlpha;
        for (let i = 0; i < particles.length; i += 1) {
          const pt = particles[i];
          const local = clamp01((morphT - pt.delay) / (1 - pt.delay));
          const eased = easeInOutCubic(local);
          const arcLift = Math.sin(eased * Math.PI) * pt.arc;
          const x = pt.bx + (pt.tx - pt.bx) * eased + arcLift * 0.4;
          const y = pt.by + (pt.ty - pt.by) * eased - arcLift * 0.35;
          const s = pt.size * (1 - eased * 0.18);
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate((pt.rot + pt.spin) * (1 - eased));
          ctx.fillRect(-s * 0.5, -s * 0.5, s, s);
          ctx.restore();
        }
      }

      if (wordAlpha > 0.01) {
        ctx.globalAlpha = wordAlpha;
        drawWordmark(ctx, cx, cy, wordWidth);
      }
      ctx.globalAlpha = 1;
    };

    rebuildScene();
    const ro = new ResizeObserver(() => {
      rebuildScene();
      if (reduced) drawFrame(1);
    });
    ro.observe(stage);

    let rafId = 0;
    let holdTimer = 0;

    if (reduced) {
      drawFrame(1);
      holdTimer = setTimeout(() => {
        setProgress(1);
        triggerExit();
      }, REDUCED_HOLD_MS);
    } else {
      const startTime = performance.now();
      const tick = now => {
        if (doneRef.current) return;
        const linear = clamp01((now - startTime) / TOTAL_DURATION_MS);
        setProgress(linear);
        drawFrame(linear);

        if (linear < 1) {
          rafId = requestAnimationFrame(tick);
        } else {
          holdTimer = setTimeout(() => triggerExit(), POST_COMPLETE_HOLD_MS);
        }
      };
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      cancelAnimationFrame(rafId);
      if (holdTimer) clearTimeout(holdTimer);
      ro.disconnect();
    };
  }, [setProgress, triggerExit]);

  return (
    <div
      className={`clubora-intro ${leaving ? 'is-leaving' : ''}`}
      role="status"
      aria-live="polite"
      aria-label="Initializing Clubora"
      onClick={triggerExit}
    >
      <div className="clubora-intro__frame">
        <div ref={stageRef} className="clubora-intro__stage" aria-hidden="true">
          <canvas ref={canvasRef} className="clubora-intro__canvas" />
        </div>

        <div
          ref={barRef}
          className="clubora-intro__loader"
          role="progressbar"
          aria-label="Loading Clubora"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={0}
        >
          <div className="clubora-intro__meta">
            <span>Initializing</span>
            <span ref={pctRef} className="clubora-intro__pct">
              0%
            </span>
          </div>
          <div className="clubora-intro__track" aria-hidden="true">
            <span ref={fillRef} className="clubora-intro__fill" />
          </div>
        </div>
      </div>
    </div>
  );
}
