import { useLayoutEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import HostModal from './HostModal';
import BounceCards from './BounceCards';
import { assetUrl } from '../data/studentDashboard';

export default function ClubGallery({ event, onClose }) {
  const [expanded, setExpanded] = useState(false);
  const [index, setIndex] = useState(0);
  const [focusedPhoto, setFocusedPhoto] = useState(null);
  const items = event.images.filter(Boolean).map((file, i) => ({
    src: assetUrl(file),
    alt: `${event.title}, photo ${i + 1}`
  }));
  const count = items.length;
  const deck = useRef(null);
  const [{ width, animateIn }, setLayout] = useState({ width: 0, animateIn: true });

  useLayoutEffect(() => {
    const element = deck.current;
    if (!element) return;
    // The modal is sized in vw. Changing rows must not trigger another measurement.
    const modal = element.closest('.host-modal');
    const measure = () => {
      const next = modal.clientWidth;
      if (next) setLayout(previous => previous.width === next
        ? previous
        : { width: next, animateIn: previous.width === 0 });
    };
    measure();
    element.focus();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  // Balance rows so even the last photo has a useful tap target on narrow screens.
  const size = Math.min(200, Math.round(width * 0.42));
  const room = Math.max(0, width - size * 1.2 - 32);
  const capacity = Math.max(2, 1 + Math.floor(room / 48));
  const rowCount = Math.ceil(count / capacity);

  function focusPhoto(i) {
    deck.current?.querySelectorAll('button')[i]?.focus();
  }

  function backToGallery() {
    setExpanded(false);
    if (count > 1) requestAnimationFrame(() => focusPhoto(index));
  }

  function openPhoto(i) {
    setIndex(i);
    setExpanded(true);
  }

  function move(delta) {
    setIndex(current => (current + delta + count) % count);
  }

  function handleKey(keyboardEvent) {
    if (keyboardEvent.key === 'Escape') {
      keyboardEvent.stopPropagation();
      if (expanded) backToGallery();
      else onClose();
      return;
    }
    if (!expanded) {
      if (!deck.current?.contains(keyboardEvent.target)) return;
      const forward = ['ArrowRight', 'ArrowDown'].includes(keyboardEvent.key);
      const backward = ['ArrowLeft', 'ArrowUp'].includes(keyboardEvent.key);
      if (keyboardEvent.key === 'Home') focusPhoto(0);
      else if (keyboardEvent.key === 'End') focusPhoto(count - 1);
      else if (forward) focusPhoto(((focusedPhoto ?? -1) + 1) % count);
      else if (backward) focusPhoto(((focusedPhoto ?? 0) - 1 + count) % count);
      else return;
      keyboardEvent.preventDefault();
      return;
    }
    if (keyboardEvent.key === 'ArrowLeft') move(-1);
    if (keyboardEvent.key === 'ArrowRight') move(1);
  }

  return (
    <div className="club-gallery" onKeyDown={handleKey}>
      <HostModal isOpen title={event.title} onClose={onClose}>
        {!count && <p className="collection-copy">No photos uploaded yet.</p>}
        {expanded && (
          <div className="club-expanded">
            <img src={items[index].src} alt={items[index].alt} />
            <div className="club-gallery-controls">
              <button type="button" onClick={() => move(-1)} aria-label="Previous photo"><ChevronLeft /></button>
              <span aria-live="polite">{index + 1} / {count}</span>
              <button type="button" onClick={() => move(1)} aria-label="Next photo"><ChevronRight /></button>
              <button type="button" autoFocus onClick={backToGallery} aria-label="Close expanded photo"><X /></button>
            </div>
          </div>
        )}
        {!expanded && count === 1 && (
          <button type="button" className="club-single" autoFocus onClick={() => openPhoto(0)}>
            <img src={items[0].src} alt={items[0].alt} />Select to enlarge
          </button>
        )}
        {count > 1 && (
          <div hidden={expanded}>
            <div className="club-photo-deck" ref={deck} tabIndex={-1} role="group" aria-label={`${event.title} photos`}>
              {width > 0 && Array.from({ length: rowCount }, (_, row) => {
                const start = Math.round(row * count / rowCount);
                const end = Math.round((row + 1) * count / rowCount);
                const spread = Math.min(85, room * 0.9 / Math.max(1, end - start - 1));
                return (
                  <BounceCards
                    key={start}
                    images={items.slice(start, end)}
                    containerWidth="100%"
                    containerHeight={size * 1.35 + (rowCount > 1 ? 4 : 24)}
                    cardSize={size}
                    spread={spread}
                    pushDistance={Math.min(160, (room - spread * (end - start - 1)) / 2)}
                    animateIn={animateIn}
                    animationDelay={0.12}
                    onActiveChange={i => setFocusedPhoto(i === null ? null : start + i)}
                    onCardClick={i => openPhoto(start + i)}
                  />
                );
              })}
            </div>
            <div className="club-gallery-controls">
              <span aria-live="polite">
                {focusedPhoto !== null
                  ? `Photo ${focusedPhoto + 1} of ${count} · Select to enlarge`
                  : 'Tap or click to enlarge · Use arrow keys to browse'}
              </span>
            </div>
          </div>
        )}
      </HostModal>
    </div>
  );
}
