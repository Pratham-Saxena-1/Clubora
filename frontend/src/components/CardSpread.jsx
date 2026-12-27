import { useEffect, useMemo, useRef, useState } from 'react';
import './CardSpread.css';

const TO_RAD = Math.PI / 180;
const EPSILON = 0.002;

function computeTargets(count, activeIndex, deckOpen, opts) {
  const { radius, push, pushReach, lift, raiseScale, cardHeight } = opts;
  const mid = (count - 1) / 2;
  const baseTotal = count > 1 ? Math.min(44, Math.max(12, (count - 1) * 7.2)) : 0;
  const openTotal = count > 1 ? Math.min(78, Math.max(20, (count - 1) * 11.5)) : 0;
  const isSpread = deckOpen || activeIndex !== null;
  const step = count > 1 ? (isSpread ? openTotal : baseTotal) / (count - 1) : 0;
  const pivotRadius = radius + cardHeight / 2;

  return Array.from({ length: count }, (_, i) => {
    let pushDeg = 0;
    if (activeIndex !== null && i !== activeIndex) {
      const dist = Math.abs(i - activeIndex);
      if (dist <= pushReach) {
        pushDeg = Math.sign(i - activeIndex) * push * ((pushReach + 1 - dist) / pushReach);
      }
    }
    const isRaised = activeIndex === i;
    return {
      angle: (i - mid) * step + pushDeg,
      lift: isRaised ? lift : 0,
      scale: isRaised ? raiseScale : 1,
      pivotRadius,
    };
  });
}

export default function CardSpread({
  cards = [],
  radius = 440,
  cardWidth = 184,
  cardHeight = 248,
  cardRadius = 14,
  cardPadding = 5,
  cardColor = 'var(--card-1)',
  borderColor = 'var(--border)',
  shadow = 0.24,
  lift = 30,
  raiseScale = 1.06,
  push = 4.2,
  pushReach = 3,
  restOpacity = 0.88,
  restGrayscale = 0,
  restDim = 0.06,
  stiffness = 170,
  damping = 25,
  mass = 1,
  stagger = 0.055,
  fit = true,
  maxScale = 1,
  interactive = true,
  onCardClick,
  onActiveChange,
  ariaLabel = 'Card spread',
  className = '',
  style,
}) {
  const rootRef = useRef(null);
  const cardRefs = useRef([]);
  const [stageSize, setStageSize] = useState({ width: 0, height: 0 });
  const [deckOpen, setDeckOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(null);
  const [dealt, setDealt] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  );

  const count = cards.length;
  const springStatesRef = useRef([]);
  const targetsRef = useRef([]);
  const rafRef = useRef(0);
  const touchSwipeRef = useRef({ active: false, startX: 0, moved: false });

  useEffect(() => {
    const query = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!query) return undefined;
    const onChange = () => setReducedMotion(query.matches);
    query.addEventListener?.('change', onChange);
    return () => query.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    const node = rootRef.current;
    if (!node || typeof ResizeObserver === 'undefined') return undefined;
    const update = () => {
      setStageSize({ width: node.clientWidth, height: node.clientHeight });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(node);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setDealt(true));
    return () => cancelAnimationFrame(raf);
  }, [count]);

  const setActive = idx => {
    setActiveIndex(idx);
    onActiveChange?.(idx);
  };

  const targets = useMemo(
    () =>
      computeTargets(count, interactive ? activeIndex : null, interactive ? deckOpen : true, {
        radius,
        push,
        pushReach,
        lift,
        raiseScale,
        cardHeight,
      }),
    [count, interactive, activeIndex, deckOpen, radius, push, pushReach, lift, raiseScale, cardHeight]
  );

  useEffect(() => {
    targetsRef.current = targets;
    const prev = springStatesRef.current;
    springStatesRef.current = Array.from({ length: count }, (_, i) => {
      if (prev[i]) return prev[i];
      const t = targets[i] || { angle: 0, lift: 0, scale: 1 };
      return {
        angle: reducedMotion ? t.angle : 0,
        vAngle: 0,
        lift: reducedMotion ? t.lift : -14,
        vLift: 0,
        scale: reducedMotion ? t.scale : 0.94,
        vScale: 0,
      };
    });

    cancelAnimationFrame(rafRef.current);
    if (!count) return undefined;

    if (reducedMotion) {
      targetsRef.current.forEach((target, i) => {
        const el = cardRefs.current[i];
        if (!el) return;
        el.style.transform = `translate3d(-50%, -50%, 0) rotate(${target.angle}deg) translate3d(0, ${-target.lift}px, 0) scale(${target.scale})`;
      });
      return undefined;
    }

    let lastTime = performance.now();
    const tick = now => {
      const dt = Math.min((now - lastTime) / 1000, 0.032);
      lastTime = now;
      let moving = false;

      const states = springStatesRef.current;
      const list = targetsRef.current;
      for (let i = 0; i < count; i += 1) {
        const state = states[i];
        const target = list[i];
        if (!state || !target) continue;

        const stepProp = (valKey, velKey, goal) => {
          const force = -stiffness * (state[valKey] - goal) - damping * state[velKey];
          const accel = force / Math.max(mass, 0.1);
          state[velKey] += accel * dt;
          state[valKey] += state[velKey] * dt;
          if (Math.abs(state[valKey] - goal) > EPSILON || Math.abs(state[velKey]) > EPSILON) {
            moving = true;
          } else {
            state[valKey] = goal;
            state[velKey] = 0;
          }
        };

        stepProp('angle', 'vAngle', target.angle);
        stepProp('lift', 'vLift', target.lift);
        stepProp('scale', 'vScale', target.scale);

        const el = cardRefs.current[i];
        if (el) {
          el.style.transform = `translate3d(-50%, -50%, 0) rotate(${state.angle.toFixed(3)}deg) translate3d(0, ${(-state.lift).toFixed(2)}px, 0) scale(${state.scale.toFixed(4)})`;
        }
      }

      if (moving) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [count, targets, stiffness, damping, mass, reducedMotion]);

  const { fitScale, stageOffsetY } = useMemo(() => {
    if (!count) return { fitScale: 1, stageOffsetY: 0 };
    const maxTotalDeg = count > 1 ? Math.min(68, Math.max(20, (count - 1) * 11)) : 0;
    const maxHalfRad = (maxTotalDeg / 2 + push + 2) * TO_RAD;
    const pivotR = radius + cardHeight / 2;
    const halfW = pivotR * Math.sin(maxHalfRad) + (cardWidth / 2) * Math.cos(maxHalfRad) + 14;
    const arcDrop = pivotR * (1 - Math.cos(maxHalfRad));
    const offsetY = -(arcDrop - lift) * 0.28;
    if (!fit || !stageSize.width || !stageSize.height) {
      return { fitScale: 1, stageOffsetY: offsetY };
    }
    const neededW = Math.max(cardWidth + 32, halfW * 2);
    const neededH = cardHeight + lift + arcDrop + 28;
    const byW = Math.max(120, stageSize.width - 16) / neededW;
    const byH = Math.max(140, stageSize.height - 16) / neededH;
    return {
      fitScale: Math.max(0.42, Math.min(maxScale, byW, byH)),
      stageOffsetY: offsetY,
    };
  }, [fit, stageSize.width, stageSize.height, count, radius, cardHeight, cardWidth, lift, push, maxScale]);

  const handleCardKeyDown = (event, idx) => {
    if (!interactive || !count) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      const next = (idx + 1) % count;
      cardRefs.current[next]?.focus();
      setActive(next);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      const prev = (idx - 1 + count) % count;
      cardRefs.current[prev]?.focus();
      setActive(prev);
    } else if (event.key === 'Home') {
      event.preventDefault();
      cardRefs.current[0]?.focus();
      setActive(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      cardRefs.current[count - 1]?.focus();
      setActive(count - 1);
    }
  };

  const handlePointerDown = event => {
    if (event.pointerType === 'touch') {
      touchSwipeRef.current = { active: true, startX: event.clientX, moved: false };
      setDeckOpen(true);
    }
  };

  const handlePointerMove = event => {
    if (!interactive || event.pointerType !== 'touch' || !touchSwipeRef.current.active || !rootRef.current) return;
    if (Math.abs(event.clientX - touchSwipeRef.current.startX) > 8) {
      touchSwipeRef.current.moved = true;
    }
    const rect = rootRef.current.getBoundingClientRect();
    const ratio = Math.min(0.999, Math.max(0, (event.clientX - rect.left) / Math.max(rect.width, 1)));
    const hovered = Math.floor(ratio * count);
    setActive(hovered);
  };

  const handlePointerEnd = event => {
    if (event.pointerType === 'touch') {
      touchSwipeRef.current.active = false;
    }
  };

  const shadowValue = shadow > 0
    ? `0 12px 28px rgba(33, 59, 50, ${(shadow * 0.65).toFixed(3)}), 0 2px 6px rgba(33, 59, 50, ${(shadow * 0.4).toFixed(3)})`
    : 'none';
  const raisedShadowValue = shadow > 0
    ? `0 22px 42px rgba(33, 59, 50, ${(Math.min(1, shadow * 1.15)).toFixed(3)}), 0 4px 12px rgba(33, 59, 50, ${(shadow * 0.5).toFixed(3)})`
    : 'none';

  return (
    <div
      ref={rootRef}
      role="region"
      aria-label={ariaLabel}
      className={`card-spread${deckOpen ? ' is-open' : ''}${className ? ` ${className}` : ''}`}
      style={{
        '--cs-radius': `${cardRadius}px`,
        '--cs-pad': `${cardPadding}px`,
        '--cs-bg': cardColor,
        '--cs-border': borderColor,
        '--cs-shadow': shadowValue,
        '--cs-raised-shadow': raisedShadowValue,
        ...style,
      }}
      onPointerEnter={event => {
        if (interactive && event.pointerType !== 'touch') setDeckOpen(true);
      }}
      onPointerLeave={event => {
        if (interactive && event.pointerType !== 'touch') {
          setDeckOpen(false);
          setActive(null);
        }
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
    >
      <div
        className="card-spread__stage"
        style={{
          transform: `translate3d(0, ${(stageOffsetY * fitScale).toFixed(2)}px, 0) scale(${fitScale.toFixed(4)})`,
        }}
      >
        {cards.map((card, i) => {
          const isRaised = interactive && activeIndex === i;
          const isBackground = interactive && activeIndex !== null && activeIndex !== i;
          const pivotY = cardHeight / 2 + radius;
          const filterParts = [];
          if (isBackground && restGrayscale > 0) filterParts.push(`grayscale(${restGrayscale})`);
          if (isBackground && restDim > 0) filterParts.push(`brightness(${Math.max(0.25, 1 - restDim)})`);

          return (
            <button
              key={card.key || `${card.src}-${i}`}
              ref={el => {
                cardRefs.current[i] = el;
              }}
              type="button"
              className={`card-spread__card${isRaised ? ' is-raised' : ''}${dealt ? ' is-dealt' : ''}`}
              aria-label={`Photo ${i + 1} of ${count}${card.alt ? `: ${card.alt}` : ''}`}
              aria-current={isRaised ? 'true' : undefined}
              style={{
                width: `${cardWidth}px`,
                height: `${cardHeight}px`,
                transformOrigin: `50% ${pivotY}px`,
                zIndex: isRaised ? count + 12 : i + 1,
                opacity: !dealt ? 0 : isBackground ? restOpacity : 1,
                filter: filterParts.length ? filterParts.join(' ') : undefined,
                transitionDelay: !dealt && !reducedMotion ? `${(i * stagger).toFixed(3)}s` : '0s',
              }}
              onPointerEnter={event => {
                if (interactive && event.pointerType !== 'touch') {
                  setDeckOpen(true);
                  setActive(i);
                }
              }}
              onFocus={() => {
                if (interactive) {
                  setDeckOpen(true);
                  setActive(i);
                }
              }}
              onBlur={event => {
                if (interactive && !event.currentTarget.parentElement?.contains(event.relatedTarget)) {
                  setDeckOpen(false);
                  setActive(null);
                }
              }}
              onKeyDown={event => handleCardKeyDown(event, i)}
              onClick={() => {
                if (touchSwipeRef.current.moved) {
                  touchSwipeRef.current.moved = false;
                  return;
                }
                onCardClick?.(card, i);
              }}
            >
              <span className="card-spread__frame">
                <img src={card.src} alt={card.alt || ''} draggable={false} />
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
