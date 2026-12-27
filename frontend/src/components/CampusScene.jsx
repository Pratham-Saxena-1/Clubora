import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSidebar } from '../context/SidebarContext';
import campus from '../assets/student-campus-color.webp';
import './CampusScene.css';

// Coordinates use the original illustration's 2172 × 724 viewBox.
const flock = [
  { x: 1323, y: 171, left: 0.11, top: 0.17, delay: 0 },
  { x: 1382, y: 148, left: 0.36, top: 0.36, delay: 360 },
  { x: 1434, y: 164, left: 0.65, top: 0.36, delay: 920 },
  { x: 1481, y: 139, left: 0.92, top: 0.36, delay: 1220 },
];
const flightDuration = 5400;

function ClockFace({ transform, hour, minute, second }) {
  return (
    <g transform={transform} stroke="#50391e" strokeLinecap="round">
      <circle r="29" fill="#fff7df" strokeWidth="2.4" />
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} d={i % 3 ? 'M0 -25v3' : 'M0 -25v5'} transform={`rotate(${30 * i})`} strokeWidth="2.4" />
      ))}
      <path d="M0 1V-14" transform={`rotate(${hour})`} strokeWidth="5" />
      <path d="M0 2V-21" transform={`rotate(${minute})`} strokeWidth="3.5" />
      <path d="M0 5V-23" transform={`rotate(${second})`} stroke="#a34525" strokeWidth="1.6" />
      <circle r="2.6" fill="#533b1e" />
    </g>
  );
}

function TowerClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    let timer;
    function sync() {
      clearTimeout(timer);
      if (document.hidden) return;
      const date = new Date();
      setNow(date);
      timer = setTimeout(sync, 1000 - date.getMilliseconds());
    }
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', sync);
    };
  }, []);

  const second = now.getSeconds() * 6;
  const minute = now.getMinutes() * 6 + second / 60;
  const hour = (now.getHours() % 12) * 30 + minute / 12;
  const hands = { hour, minute, second };
  const label = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

  return (
    <g role="img" aria-label={`Local time ${label}`} className="campus-clock">
      <title>{label}</title>
      <ClockFace transform="translate(1658 321) skewY(-10) scale(0.98 1.03)" {...hands} />
      <ClockFace transform="translate(1735 323) skewY(20) scale(0.43 0.98)" {...hands} />
    </g>
  );
}

function Bird({ index, perched }) {
  const beat = 0.46 + index * 0.036;
  return (
    <svg viewBox="0 0 32 25" fill="currentColor" aria-hidden="true">
      {!perched && <g className="campus-bird__flight">
        <path d="M10 13Q5 9 6 2Q10 8 17 12Z" fill="#876749">
          <animate attributeName="d" dur={`${beat}s`} repeatCount="indefinite"
            values="M10 13Q5 9 6 2Q10 8 17 12Z;M10 13Q8 16 9 22Q12 18 17 12Z;M10 13Q5 9 6 2Q10 8 17 12Z" />
        </path>
        <path d="M0 13L4 11Q7 8 12 10L22 12L32 9L28 13L31 15L21 14Q9 19 5 13Z" />
        <path d="M10 14Q14 5 28 0Q24 9 17 14Z">
          <animate attributeName="d" dur={`${beat}s`} repeatCount="indefinite"
            values="M10 14Q14 5 28 0Q24 9 17 14Z;M10 14Q16 12 30 10Q24 15 17 14Z;M10 14Q18 20 22 25Q14 24 11 14Z;M10 14Q16 12 30 10Q24 15 17 14Z;M10 14Q14 5 28 0Q24 9 17 14Z" />
        </path>
      </g>}
      <g className="campus-bird__rest" transform={index % 2 ? 'translate(32 0) scale(-1 1)' : undefined}>
        <path d="M0 8L4 6C5 1 12 1 14 6Q20 7 23 13L32 19L23 17Q17 22 10 19Q5 17 5 10Z" />
        <path d="M9 10Q15 7 23 15Q14 17 9 10" fill="#986940" />
        <circle cx="8" cy="6.5" r="1.1" fill="#fff3ce" />
        <path d="M11 18l1 5h-3m7-5 2 5h-3" stroke="currentColor" strokeWidth="1.65" fill="none" />
      </g>
    </svg>
  );
}

function CampusFlock({ artwork }) {
  const { isCollapsed } = useSidebar();
  const layer = useRef(null);
  const takeoff = useRef(null);
  const [perch, setPerch] = useState(null);

  useEffect(() => {
    const layout = artwork.current.closest('.host-layout');
    const brand = layout?.querySelector(isCollapsed ? '.campus-brand' : '.host-sidebar__brand-text');
    const destination = brand?.querySelector('.campus-perch');
    if (!destination || destination === perch) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame;
    function fly(now) {
      takeoff.current ??= now + 450;
      const elapsed = now - takeoff.current;
      const target = brand.getBoundingClientRect();
      if (perch || reduced.matches || !target.width || elapsed >= flightDuration + flock.at(-1).delay) {
        setPerch(destination);
        return;
      }

      const sky = artwork.current.getBoundingClientRect();
      const scale = sky.height / 724;
      const size = Math.min(22, target.width * 0.2);
      flock.forEach(({ x, y, left, top, delay }, i) => {
        const bird = layer.current.children[i];
        const t = Math.min(1, Math.max(0, (elapsed - delay) / flightDuration));
        const travel = t * t * (3 - 2 * t);
        const fromX = sky.left + x * scale;
        const fromY = sky.top + y * scale;
        const toX = target.left + target.width * left;
        // Aim the feet (y=23 in the bird's 32x25 viewBox) at the letter.
        const toY = target.top + target.height * top - size * (23 - 12.5) / 32;
        const lift = Math.sin(Math.PI * t);
        const rise = lift * (20 + 5 * i + 9 * Math.sin(12 * t + i));
        const width = scale * 24 + (size - scale * 24) * travel + 7 * lift;
        const px = fromX + (toX - fromX) * travel;
        const py = Math.max(12, fromY + (toY - fromY) * travel - rise);
        bird.style.transform = `translate3d(${px}px, ${py}px, 0) scale(${width / 32})`;
        bird.classList.toggle('is-landing', t > 0.975);
      });
      frame = requestAnimationFrame(fly);
    }
    frame = requestAnimationFrame(fly);
    return () => cancelAnimationFrame(frame);
  }, [artwork, isCollapsed, perch]);

  return createPortal(
    <span ref={layer} className={perch ? 'campus-flock is-perched' : 'campus-flock'} aria-hidden="true">
      {flock.map(({ left, top }, i) => (
        <span key={i} style={perch ? { left: `${left * 100}%`, top: `${top * 100}%` } : undefined}>
          <Bird index={i} perched={Boolean(perch)} />
        </span>
      ))}
    </span>,
    perch || document.body
  );
}

export default function CampusScene() {
  const artwork = useRef(null);
  return (
    <div className="campus-scene">
      <svg ref={artwork} viewBox="0 0 2172 724" width="2172" height="724">
        <image width="2172" height="724" href={campus} />
        {/* A patch of sky covers the four painted silhouettes under the flying birds. */}
        <ellipse cx="1401" cy="155" rx="113" ry="36" fill="#fefcfa" />
        <TowerClock />
      </svg>
      <CampusFlock artwork={artwork} />
    </div>
  );
}
