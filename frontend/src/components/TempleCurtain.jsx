import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import roof from '../assets/temple-color.webp';
import { WIDTH, HEIGHT, STEP, makeStrands, stepCurtain } from './curtainPhysics';

const beadColors = ['#90532b', '#b87d39', '#446451', '#915531', '#6f4930', '#48715d'];

function drawCurtain(ctx, strands) {
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  ctx.strokeStyle = '#825e3b';
  ctx.lineWidth = 0.65;

  for (const [index, { points, alpha, beads }] of strands.entries()) {
    ctx.fillStyle = beadColors[index % beadColors.length];
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let j = 1; j < points.length; j++) {
      const a = points[j - 1];
      const b = points[j];
      ctx.lineTo(b.x, b.y);
      ctx.globalAlpha = alpha * (1 - 0.35 * j / points.length);
      for (let i = 0; i < 3; i++) {
        const t = i / 3;
        const x = a.x + (b.x - a.x) * t;
        const y = a.y + (b.y - a.y) * t;
        const r = beads[(j - 1) * 3 + i];
        ctx.fillRect(x - r, y - r, 2 * r, 2.25 * r);
      }
    }
    ctx.globalAlpha = alpha * 0.62;
    ctx.stroke();

    const { x, y } = points.at(-1);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = index % 3 === 0 ? '#346451' : '#a55a28';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 2.7, y + 5);
    ctx.lineTo(x, y + 10);
    ctx.lineTo(x - 2.7, y + 5);
    ctx.fill();
    ctx.fillRect(x - 0.6, y + 10, 1.2, 6);
  }
}

export default function TempleCurtain() {
  const canvasRef = useRef(null);
  const scene = useRef(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(2, 0, 0, 2, 0, 0);

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    scene.current ??= makeStrands(motion.matches);
    let pointer = null;
    let visible = false;
    let frame = null;
    let last = 0;
    let accumulated = 0;
    let quietTime = 0;

    function render(now) {
      frame = null;
      accumulated += Math.min((now - last) / 1000, 0.05);
      last = now;
      const steps = Math.floor(accumulated / STEP);
      if (steps > 0) {
        accumulated -= steps * STEP;
        const dx = pointer ? (pointer.targetX - pointer.x) / steps : 0;
        const dy = pointer ? (pointer.targetY - pointer.y) / steps : 0;
        for (let i = 0; i < steps; i++) {
          if (pointer) {
            pointer.x += dx;
            pointer.y += dy;
          }
          stepCurtain(scene.current, pointer && { x: pointer.x, y: pointer.y, dx, dy });
        }
        drawCurtain(ctx, scene.current);
        const moving = scene.current.some(strand => strand.points.some(p =>
          Math.abs(p.x - p.oldX) + Math.abs(p.y - p.oldY) > 0.015
        ));
        quietTime = moving ? 0 : quietTime + steps * STEP;
      }
      if (quietTime < 0.3) frame = requestAnimationFrame(render);
    }

    function wake() {
      if (frame !== null || paused || !visible || motion.matches) return;
      quietTime = 0;
      last = performance.now();
      frame = requestAnimationFrame(render);
    }

    function sync() {
      cancelAnimationFrame(frame);
      frame = null;
      pointer = null;
      if (motion.matches) scene.current = makeStrands(true);
      drawCurtain(ctx, scene.current);
      wake();
    }

    function move(event) {
      if (paused || motion.matches) return;
      const rect = canvas.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width * WIDTH;
      const y = (event.clientY - rect.top) / rect.height * HEIGHT;
      pointer ??= { x, y };
      pointer.targetX = x;
      pointer.targetY = y;
      wake();
    }

    function leave() {
      pointer = null;
      wake();
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(canvas);
    motion.addEventListener('change', sync);
    canvas.addEventListener('pointerdown', move);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerleave', leave);
    canvas.addEventListener('pointercancel', leave);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      motion.removeEventListener('change', sync);
      canvas.removeEventListener('pointerdown', move);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerleave', leave);
      canvas.removeEventListener('pointercancel', leave);
    };
  }, [paused]);

  return (
    <div className="temple">
      <img src={roof} alt="" width="2172" height="724" fetchPriority="high" />
      <canvas ref={canvasRef} width={WIDTH * 2} height={HEIGHT * 2} aria-hidden="true" />
      <button
        className="temple__motion"
        type="button"
        onClick={() => setPaused(value => !value)}
        aria-label={paused ? 'Resume string animation' : 'Pause string animation'}
      >
        {paused ? <Play size={13} fill="currentColor" /> : <Pause size={13} fill="currentColor" />}
      </button>
    </div>
  );
}
