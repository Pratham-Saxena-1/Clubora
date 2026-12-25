export const WIDTH = 600;
export const HEIGHT = 414;
export const STEP = 1 / 120;
const COUNT = 43;
const GRAVITY = 2450;
const DRAG = Math.exp(-1.85 * STEP);
const RADIUS = 52;

export function makeStrands(atRest = false) {
  // Keep each strand's length, weight and beads stable across visits.
  let seed = 1729;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };

  return Array.from({ length: COUNT }, (_, i) => {
    const u = i / (COUNT - 1);
    const anchor = 83 + 434 * u;
    const length = 287 + 47 * Math.sin(u * Math.PI) - 25 * Math.sin(u * 9) + random() * 36;
    const segments = Math.round(length / 22);
    const spacing = length / segments;
    // Release the curtain from a shallow bend, then let gravity take over.
    let x = anchor;
    let y = 0;
    const points = Array.from({ length: segments + 1 }, (_, j) => {
      if (j > 0) {
        const angle = atRest ? 0 : 0.22 * Math.sin(4 * u + 3.5 * j / segments);
        x += spacing * Math.sin(angle);
        y += spacing * Math.cos(angle);
      }
      return { x, y, oldX: x, oldY: y };
    });
    return {
      points, spacing,
      alpha: 0.43 + random() * 0.55,
      beads: Array.from({ length: segments * 3 }, () => 0.8 + random() * 1.35)
    };
  });
}

// Sample the swept path so a quick swipe also moves strands between pointer events.
function brush(point, pointer) {
  const { x, y, dx, dy } = pointer;
  const distanceSq = dx * dx + dy * dy;
  const t = distanceSq ? Math.max(0, Math.min(1,
    ((x - point.x) * dx + (y - point.y) * dy) / distanceSq
  )) : 0;
  const rx = point.x - x + t * dx;
  const ry = point.y - y + t * dy;
  const falloff = 1 - (rx * rx + ry * ry) / (RADIUS * RADIUS);
  if (falloff <= 0) return;

  const influence = falloff * falloff;
  const speedScale = 1 / (1 + Math.sqrt(distanceSq) / 22);
  // Part gently around a still cursor and carry nearby links along with a moving one.
  point.x += influence * (0.95 * Math.tanh(rx / 8) + dx * speedScale * 0.17);
  point.y += influence * dy * speedScale * 0.1;
}

export function stepCurtain(strands, pointer) {
  for (const { points, spacing } of strands) {
    // Verlet integration. Point zero stays pinned to the beam.
    for (let j = 1; j < points.length; j++) {
      const p = points[j];
      const { x, y } = p;
      p.x += (x - p.oldX) * DRAG;
      p.y += (y - p.oldY) * DRAG + GRAVITY * STEP * STEP;
      p.oldX = x;
      p.oldY = y;
      if (pointer) brush(p, pointer);
    }

    // Keep the links taut. The heavier end knot takes a smaller share of the correction.
    for (let pass = 0; pass < 8; pass++) {
      for (let j = 1; j < points.length; j++) {
        const a = points[j - 1];
        const b = points[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const stretch = 1 - spacing / (Math.sqrt(dx * dx + dy * dy) || 1);
        const share = j === 1 ? 0 : j === points.length - 1 ? 0.65 : 0.5;
        a.x += dx * stretch * share;
        a.y += dy * stretch * share;
        b.x -= dx * stretch * (1 - share);
        b.y -= dy * stretch * (1 - share);
        b.x = Math.max(4, Math.min(WIDTH - 4, b.x));
        b.y = Math.max(0, Math.min(HEIGHT - 17, b.y));
      }
    }
  }
}
