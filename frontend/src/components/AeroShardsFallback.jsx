import { useEffect, useRef } from 'react';
import './AeroShards.css';

const DEPTHS = [0.22, 0.36, 0.54, 0.74, 0.92];
const SLOPES = [
  [0.24, 0.78],
  [0.72, 0.2],
  [0.34, 0.56],
  [0.64, 0.32],
  [0.16, 0.62]
];
const TAU = Math.PI * 2;

const resolveVarColor = (value, fallback) => {
  if (typeof value !== 'string' || typeof window === 'undefined' || typeof document === 'undefined') {
    return fallback;
  }
  const trimmed = value.trim();
  const raw = trimmed.startsWith('var(')
    ? getComputedStyle(document.documentElement).getPropertyValue(trimmed.slice(4, -1).split(',')[0].trim()).trim() || fallback
    : trimmed;
  const ctx = document.createElement('canvas').getContext('2d');
  if (!ctx) return fallback;
  ctx.fillStyle = '#c9cdd4';
  ctx.fillStyle = raw;
  const normalized = ctx.fillStyle;
  if (normalized.startsWith('#')) {
    const hex = parseInt(normalized.slice(1), 16);
    return [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
  }
  const match = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)/.exec(normalized);
  return match ? [Number(match[1]), Number(match[2]), Number(match[3])] : fallback;
};

const hashNoise = seed => {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export default function AeroShardsFallback({
  shardColor = '#896ABD',
  accentColor = '#A855F7',
  count = 1300,
  dpr = 2,
  className = '',
  style
}) {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const canvas = document.createElement('canvas');
    canvas.className = 'aero-shards-canvas';
    container.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      canvas.remove();
      return undefined;
    }

    const baseRgb = resolveVarColor(shardColor, [201, 205, 212]);
    const accentRgb = resolveVarColor(accentColor, [255, 255, 255]);
    const reduced =
      typeof window !== 'undefined' && (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);

    // Keep 2D fallback smooth (~340 layered polygons) while preserving visual ribbon density
    const shardCount = Math.min(340, Math.max(180, Math.round(count * 0.26)));
    const rng = hashNoise(1337);

    const shards = Array.from({ length: shardCount }, (_, idx) => {
      const level = idx % DEPTHS.length;
      const depth = DEPTHS[level];
      const polyType = rng();
      const verts =
        polyType < 0.55
          ? [
              [1.0, (rng() - 0.5) * 0.14],
              [-0.62, 0.34 + rng() * 0.2],
              [-0.58, -0.34 - rng() * 0.2]
            ]
          : polyType < 0.82
            ? [
                [1.0, 0],
                [0.05, 0.42],
                [-0.82, (rng() - 0.5) * 0.15],
                [0.05, -0.42]
              ]
            : [
                [0.9, 0.22],
                [-0.1, 0.48],
                [-0.88, 0.12],
                [-0.36, -0.46]
              ];
      return {
        level,
        depth,
        phase: rng(),
        lane: (rng() * 2 - 1) * (0.045 + (1 - depth) * 0.085),
        size: (8 + rng() * 14) * (1.25 - depth * 0.58),
        spinOffset: rng() * TAU,
        spinSpeed: 0.45 + rng() * 0.75,
        tilt: (rng() - 0.5) * 0.8,
        dx: 0,
        dy: 0,
        vx: 0,
        vy: 0,
        flash: 0,
        verts
      };
    });

    const markers = Array.from({ length: 42 }, (_, idx) => ({
      level: idx % DEPTHS.length,
      xFrac: rng(),
      yFrac: rng(),
      phase: rng() * TAU,
      blink: rng() < 0.22
    }));

    const rings = [];
    const pointer = { x: 0.5, y: 0.5, active: false, hold: false, pressAt: 0 };
    let visible = true;
    let width = 1;
    let height = 1;
    let raf = 0;
    let lastTime = performance.now();
    let clock = 0;

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, dpr);
      width = Math.max(1, container.clientWidth);
      height = Math.max(1, container.clientHeight);
      canvas.width = Math.max(1, Math.round(width * ratio));
      canvas.height = Math.max(1, Math.round(height * ratio));
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const io = new IntersectionObserver(entries => {
      visible = entries.some(entry => entry.isIntersecting);
    });
    io.observe(container);

    const onMove = e => {
      const r = container.getBoundingClientRect();
      const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      pointer.active = inside;
      if (inside) {
        pointer.x = (e.clientX - r.left) / Math.max(r.width, 1);
        pointer.y = (e.clientY - r.top) / Math.max(r.height, 1);
      }
    };

    const onDown = e => {
      if (e.button !== 0 || reduced) return;
      if (
        e.target instanceof Element &&
        e.target.closest('a, button, input, textarea, select, label, [role="button"], [role="tab"]')
      ) {
        return;
      }
      const r = container.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
      pointer.x = (e.clientX - r.left) / Math.max(r.width, 1);
      pointer.y = (e.clientY - r.top) / Math.max(r.height, 1);
      pointer.pressAt = clock;
      pointer.hold = true;
    };

    const onUp = () => {
      if (!pointer.hold) return;
      if (clock - pointer.pressAt < 0.25 && !reduced) {
        rings.push({ x: pointer.x * width, y: pointer.y * height, age: 0 });
        if (rings.length > 4) rings.shift();
      }
      pointer.hold = false;
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);

    const tick = now => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      if (!visible || document.hidden) return;
      if (!reduced) clock += dt;

      ctx.clearRect(0, 0, width, height);

      const px = pointer.x * width;
      const py = pointer.y * height;
      const gathering = pointer.hold && clock - pointer.pressAt > 0.18 && !reduced;

      for (let i = rings.length - 1; i >= 0; i -= 1) {
        rings[i].age += dt;
        if (rings[i].age > 2.2) rings.splice(i, 1);
      }

      // Subtle monochrome "+" depth markers
      for (const mk of markers) {
        const depthFade = 1 - mk.level * 0.16;
        const driftX = (mk.xFrac + (clock * 0.008) / (mk.level + 1)) % 1;
        const mx = driftX * width + (pointer.active ? (0.5 - pointer.x) * (18 / (mk.level + 1)) : 0);
        const my = mk.yFrac * height + (pointer.active ? (0.5 - pointer.y) * (12 / (mk.level + 1)) : 0);
        const pulse = mk.blink ? 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(clock * 2.2 + mk.phase)) : 0.28;
        const distCursor = pointer.active ? Math.hypot(mx - px, my - py) : 999;
        const targeted = distCursor < 90 ? 1 - distCursor / 90 : 0;
        const alpha = Math.min(0.85, depthFade * pulse + targeted * 0.48);

        ctx.strokeStyle = `rgba(${accentRgb[0]}, ${accentRgb[1]}, ${accentRgb[2]}, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(mx - 4, my);
        ctx.lineTo(mx + 4, my);
        ctx.moveTo(mx, my - 4);
        ctx.lineTo(mx, my + 4);
        ctx.stroke();

        if (targeted > 0.15) {
          const r = 9;
          ctx.beginPath();
          ctx.moveTo(mx - r, my - r + 4);
          ctx.lineTo(mx - r, my - r);
          ctx.lineTo(mx - r + 4, my - r);
          ctx.moveTo(mx + r - 4, my - r);
          ctx.lineTo(mx + r, my - r);
          ctx.lineTo(mx + r, my - r + 4);
          ctx.moveTo(mx - r, my + r - 4);
          ctx.lineTo(mx - r, my + r);
          ctx.lineTo(mx - r + 4, my + r);
          ctx.moveTo(mx + r - 4, my + r);
          ctx.lineTo(mx + r, my + r);
          ctx.lineTo(mx + r, my + r - 4);
          ctx.stroke();
        }
      }

      // Draw far-to-near ribbon shards
      for (let lvl = DEPTHS.length - 1; lvl >= 0; lvl -= 1) {
        const slope = SLOPES[lvl];
        const flowRate = 0.018 * (1 + (DEPTHS.length - 1 - lvl) * 0.14);

        for (const shard of shards) {
          if (shard.level !== lvl) continue;
          const s = (shard.phase + clock * flowRate) % 1;
          const edgeFade = Math.sin(Math.min(1, s / 0.12) * Math.PI * 0.5) * Math.sin(Math.min(1, (1 - s) / 0.12) * Math.PI * 0.5);
          const ribbonY =
            slope[0] +
            (slope[1] - slope[0]) * s +
            0.09 * Math.sin(s * TAU * 0.8 + lvl * 2.1 - clock * 0.45) +
            shard.lane;

          const baseX = (-0.08 + s * 1.16) * width + (pointer.active ? (0.5 - pointer.x) * (24 / (lvl + 1)) : 0);
          const baseY = ribbonY * height + (pointer.active ? (0.5 - pointer.y) * (16 / (lvl + 1)) : 0);

          let fx = 0;
          let fy = 0;

          if (pointer.active && !reduced) {
            const rx = baseX + shard.dx - px;
            const ry = baseY + shard.dy - py;
            const dist = Math.hypot(rx, ry);
            if (gathering && dist < 240 && lvl <= 2) {
              const ang = Math.atan2(ry, rx) + 1.1;
              const targetR = 40 + (shard.spinOffset % 90);
              const tx = px + Math.cos(ang + clock * 1.2) * targetR;
              const ty = py + Math.sin(ang + clock * 1.2) * targetR * 0.8;
              fx += (tx - (baseX + shard.dx)) * 12;
              fy += (ty - (baseY + shard.dy)) * 12;
            } else if (dist < 145 && dist > 1) {
              const falloff = Math.exp(-(dist * dist) / (115 * 115));
              fx += (rx / dist) * falloff * 520;
              fy += (ry / dist) * falloff * 520;
            }
          }

          for (const ring of rings) {
            const radius = Math.max(0, ring.age - lvl * 0.08) * Math.max(width, height) * 0.55;
            const rx = baseX + shard.dx - ring.x;
            const ry = baseY + shard.dy - ring.y;
            const dist = Math.hypot(rx, ry);
            const band = Math.exp(-((dist - radius) * (dist - radius)) / (72 * 72)) * (1 - ring.age / 2.2);
            if (band > 0.02) {
              shard.flash = Math.max(shard.flash, band);
              if (dist > 1) {
                fx += (rx / dist) * band * 260;
                fy += (ry / dist) * band * 260;
              }
            }
          }

          shard.vx += (fx - 18 * shard.dx - 7 * shard.vx) * dt;
          shard.vy += (fy - 18 * shard.dy - 7 * shard.vy) * dt;
          shard.dx += shard.vx * dt;
          shard.dy += shard.vy * dt;
          shard.flash *= Math.exp(-dt / 0.4);

          const x = baseX + shard.dx;
          const y = baseY + shard.dy;
          const angle = shard.tilt + Math.sin(clock * shard.spinSpeed + shard.spinOffset + s * 4) * 0.55;
          const depthOpacity = (0.14 + (1 - shard.depth) * 0.34) * edgeFade;
          const glint = 0.25 + 0.5 * Math.pow(0.5 + 0.5 * Math.cos(angle * 2), 2) + shard.flash * 0.45;

          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(angle);
          ctx.scale(shard.size, shard.size * (0.55 + 0.45 * Math.abs(Math.cos(clock * shard.spinSpeed + shard.spinOffset))));

          ctx.beginPath();
          shard.verts.forEach(([vx, vy], i) => {
            if (i === 0) ctx.moveTo(vx, vy);
            else ctx.lineTo(vx, vy);
          });
          ctx.closePath();

          ctx.fillStyle = `rgba(${baseRgb[0]}, ${baseRgb[1]}, ${baseRgb[2]}, ${(depthOpacity * 0.48).toFixed(3)})`;
          ctx.fill();

          ctx.strokeStyle = `rgba(${accentRgb[0]}, ${accentRgb[1]}, ${accentRgb[2]}, ${Math.min(0.85, depthOpacity * glint + 0.14).toFixed(3)})`;
          ctx.lineWidth = 1 / Math.max(shard.size * 0.7, 1);
          ctx.stroke();

          ctx.restore();
        }
      }
    };

    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      canvas.remove();
    };
  }, [shardColor, accentColor, count, dpr]);

  return <div ref={containerRef} className={['aero-shards', className].filter(Boolean).join(' ')} style={style} />;
}
