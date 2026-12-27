'use client';

import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import './BounceCards.css';

// Adapted from React Bits BounceCards for native button activation and touch selection.
const PATTERN = [1, 0.5, -0.3, -1, 0.2, 0.75, -0.6, 0.35, -0.85, 0.1];
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function parseTransform(value) {
  if (typeof value !== 'string') return null;
  const rotate = value.match(/rotate\(\s*(-?[\d.]+)deg\s*\)/);
  const translate = value.match(/translate\(\s*(-?[\d.]+)px(?:\s*,\s*(-?[\d.]+)px)?\s*\)/);
  return {
    x: Number(translate?.[1] ?? 0),
    y: Number(translate?.[2] ?? 0),
    rotate: Number(rotate?.[1] ?? 0)
  };
}

function step(value, velocity, target, stiffness, damping, dt) {
  const next = velocity + ((target - value) * stiffness - velocity * damping) * dt;
  return [value + next * dt, next];
}

export default function BounceCards({
  images = [], className = '', style, containerWidth = 400, containerHeight = 400,
  cardSize = 200, spread = 85, rotation = 10, arc = 0, animationDelay = 0.5,
  animationStagger = 0.06, bounciness = 0.6, enableHover = true, pushDistance = 160,
  hoverScale = 1.06, borderWidth = 5, borderColor = '#ffffff', radius = 25,
  shadow = true, transformStyles, onCardClick, onActiveChange, ariaLabel, animateIn = true
}) {
  const cardRefs = useRef([]);
  const bodies = useRef([]);
  const wake = useRef(null);
  const touch = useRef(null);
  const [active, setActive] = useState(-1);
  const count = images.length;
  const middle = (count - 1) / 2;
  const size = Math.max(10, cardSize);
  const hovered = enableHover && active < count ? active : -1;
  const clickable = typeof onCardClick === 'function';
  const Card = clickable ? 'button' : 'div';
  const slots = useMemo(() => Array.from({ length: count }, (_, i) => parseTransform(transformStyles?.[i]) ?? {
    x: (i - middle) * spread,
    y: arc * ((i - middle) / Math.max(1, middle)) ** 2,
    rotate: rotation * PATTERN[i % PATTERN.length]
  }), [count, middle, transformStyles, spread, arc, rotation]);

  // Retain spring positions and velocities across pointer changes and resizes.
  useLayoutEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const popDamping = 2 * (1 - 0.85 * clamp(bounciness, 0, 1)) * Math.sqrt(170);
    const moveDamping = 2 * 0.72 * Math.sqrt(210);
    let last = performance.now();
    let raf;
    bodies.current.length = count;

    function frame(now) {
      const dt = clamp((now - last) / 1000, 1 / 240, 1 / 30);
      last = now;
      const steps = Math.ceil(dt * 240);
      const h = dt / steps;
      let moving = 0;

      slots.forEach((slot, i) => {
        const element = cardRefs.current[i];
        if (!element) return;
        const card = bodies.current[i] ??= {
          ...slot, scale: animateIn ? 0 : 1, vx: 0, vy: 0, vr: 0, vs: 0,
          delay: animateIn ? Math.max(0, animationDelay) + i * Math.max(0, animationStagger) : 0
        };
        card.delay -= dt;
        const appeared = reduce || card.delay <= 0;
        const selected = hovered === i && appeared;
        const x = slot.x + (hovered >= 0 && appeared ? Math.sign(i - hovered) * pushDistance : 0);
        const y = slot.y - (selected ? size * 0.04 : 0);
        const tilt = selected ? 0 : slot.rotate;
        const scale = selected ? clamp(hoverScale, 0.5, 2) : Number(appeared);

        if (reduce) {
          Object.assign(card, { x, y, rotate: tilt, scale, vx: 0, vy: 0, vr: 0, vs: 0 });
        } else {
          for (let k = 0; k < steps; k++) {
            [card.x, card.vx] = step(card.x, card.vx, x, 210, moveDamping, h);
            [card.y, card.vy] = step(card.y, card.vy, y, 210, moveDamping, h);
            [card.rotate, card.vr] = step(card.rotate, card.vr, tilt, 210, moveDamping, h);
            [card.scale, card.vs] = step(card.scale, card.vs, scale, 170, popDamping, h);
          }
          moving += Math.abs(card.vx) + Math.abs(card.vy) + Math.abs(card.vr) + Math.abs(card.vs) * 100
            + Math.abs(x - card.x) + Math.abs(y - card.y) + Math.abs(tilt - card.rotate)
            + Math.abs(scale - card.scale) * 100 + Number(!appeared);
        }
        element.style.transform = `translate(-50%, -50%) translate3d(${card.x.toFixed(2)}px, ${card.y.toFixed(2)}px, 0) rotate(${card.rotate.toFixed(3)}deg) scale(${Math.max(0, card.scale).toFixed(4)})`;
      });
      if (moving > 0.02) raf = requestAnimationFrame(frame);
    }

    wake.current = () => {
      cancelAnimationFrame(raf);
      last = performance.now();
      frame(last);
    };
    frame(last);
    return () => {
      cancelAnimationFrame(raf);
      wake.current = null;
    };
  }, [slots, count, hovered, animateIn, animationDelay, animationStagger, bounciness, pushDistance, size, hoverScale]);

  function activate(i) {
    if (i === active) return;
    setActive(i);
    onActiveChange?.(i < 0 ? null : i);
  }

  function handleMove(event) {
    if (!enableHover || !count) return;
    if (event.pointerType === 'touch') {
      if (!touch.current) return;
      if (Math.abs(event.clientX - touch.current.start) < 8 && !touch.current.moved) return;
      touch.current.moved = true;
    }
    // Pick from the resting positions so moving neighbours cannot steal hover.
    const rect = event.currentTarget.getBoundingClientRect();
    const px = event.clientX - rect.left - rect.width / 2;
    const py = event.clientY - rect.top - rect.height / 2;
    let best = 0;
    slots.forEach((slot, i) => {
      if (Math.abs(px - slot.x) < Math.abs(px - slots[best].x)) best = i;
    });
    const distance = Math.abs(px - slots[best].x);
    if (Math.abs(py - slots[best].y) > size / 2 + 12 || distance > size / 2 + 12) {
      activate(-1);
    } else if (!slots[hovered] || Math.abs(px - slots[hovered].x) - distance >= 6) {
      activate(best);
    }
  }

  function select(event, i) {
    if (event.detail && touch.current?.moved) return;
    const card = bodies.current[i];
    if (card) {
      card.vs -= 2.2;
      wake.current?.();
    }
    activate(i);
    onCardClick?.(i);
  }

  return (
    <div
      className={`bounce-cards ${className}`}
      role={ariaLabel ? 'group' : undefined}
      aria-label={ariaLabel}
      onPointerDown={event => {
        touch.current = event.pointerType === 'touch' ? { start: event.clientX, moved: false } : null;
      }}
      onPointerMove={handleMove}
      onPointerLeave={event => { if (event.pointerType !== 'touch') activate(-1); }}
      onPointerCancel={() => activate(-1)}
      style={{
        width: containerWidth, height: containerHeight,
        '--bounce-cards-size': `${size}px`,
        '--bounce-cards-border': `${Math.max(0, borderWidth)}px`,
        '--bounce-cards-border-color': borderColor,
        '--bounce-cards-radius': `${Math.max(0, radius)}px`,
        '--bounce-cards-shadow': shadow ? '0 1px 2px #0002, 0 10px 28px -6px rgba(0,0,0,.32)' : 'none',
        '--bounce-cards-shadow-active': shadow ? '0 2px 4px #0002, 0 22px 44px -10px rgba(0,0,0,.42)' : 'none',
        ...style
      }}
    >
      {images.map((item, i) => {
        const { src, alt = '' } = typeof item === 'string' ? { src: item } : item;
        return (
          <Card
            key={i}
            ref={el => { cardRefs.current[i] = el; }}
            className="bounce-cards__card"
            data-active={hovered === i || undefined}
            style={{ zIndex: hovered === i ? count + 1 : i + 1 }}
            {...(clickable && {
              type: 'button',
              'aria-label': alt || `Card ${i + 1}`,
              onFocus: () => activate(i),
              onBlur: () => activate(-1),
              onClick: event => select(event, i)
            })}
          >
            {src && <img src={src} alt={alt} draggable={false} />}
          </Card>
        );
      })}
    </div>
  );
}
