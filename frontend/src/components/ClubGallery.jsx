import { useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import HostModal from './HostModal';
import CardSpread from './CardSpread';
import { assetUrl } from '../data/studentDashboard';

export default function ClubGallery({ event, onClose }) {
  const [expanded, setExpanded] = useState(false);
  const [index, setIndex] = useState(0);
  const [focusedPhoto, setFocusedPhoto] = useState(null);
  const items = event.images.filter(Boolean).map((file, i) => ({
    src: assetUrl(file),
    alt: `${event.title}, photo ${i + 1}`,
    title: event.title
  }));
  const count = items.length;

  function openPhoto(i) {
    setIndex(i);
    setExpanded(true);
  }

  function move(delta) {
    setIndex(current => (current + delta + count) % count);
  }

  function handleKey(keyboardEvent) {
    if (keyboardEvent.key === 'Escape') {
      if (expanded) setExpanded(false);
      else onClose();
    }
    if (!expanded) return;
    if (keyboardEvent.key === 'ArrowLeft') move(-1);
    if (keyboardEvent.key === 'ArrowRight') move(1);
  }

  return (
    <div className="club-gallery" onKeyDown={handleKey}>
      <HostModal isOpen title={event.title} onClose={onClose}>
        {!count ? <p className="collection-copy">No photos uploaded yet.</p> : expanded ? (
          <div className="club-expanded">
            <img src={items[index].src} alt={items[index].alt} />
            <div className="club-gallery-controls">
              <button type="button" onClick={() => move(-1)} aria-label="Previous photo"><ChevronLeft /></button>
              <span aria-live="polite">{index + 1} / {count}</span>
              <button type="button" onClick={() => move(1)} aria-label="Next photo"><ChevronRight /></button>
              <button type="button" autoFocus onClick={() => setExpanded(false)} aria-label="Close expanded photo"><X /></button>
            </div>
          </div>
        ) : count === 1 ? (
          <button type="button" className="club-single" autoFocus onClick={() => openPhoto(0)}>
            <img src={items[0].src} alt={items[0].alt} />Select to enlarge
          </button>
        ) : (
          <>
            <div className="club-ring">
              <CardSpread
                cards={items}
                radius={440}
                cardWidth={184}
                cardHeight={248}
                cardRadius={14}
                cardPadding={5}
                cardColor="var(--card-1)"
                borderColor="var(--border)"
                shadow={0.26}
                lift={28}
                raiseScale={1.06}
                push={4.2}
                pushReach={3}
                restOpacity={0.9}
                restDim={0.05}
                stiffness={170}
                damping={25}
                mass={1}
                stagger={0.055}
                ariaLabel={`${event.title} photos`}
                onActiveChange={setFocusedPhoto}
                onCardClick={(_, i) => openPhoto(i)}
              />
            </div>
            <div className="club-gallery-controls">
              <span aria-live="polite">
                {focusedPhoto !== null
                  ? `Photo ${focusedPhoto + 1} of ${count} · Select to enlarge`
                  : 'Hover or use arrow keys to spread · Select a photo to enlarge'}
              </span>
            </div>
          </>
        )}
      </HostModal>
    </div>
  );
}
