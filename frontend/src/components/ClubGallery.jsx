import { lazy, Suspense, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, X } from 'lucide-react';
import HostModal from './HostModal';
import { assetUrl } from '../data/studentDashboard';

const CircularCarousel = lazy(() => import('./CircularCarousel'));

export default function ClubGallery({ event, onClose }) {
  const [expanded, setExpanded] = useState(false);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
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

  function handleKey(event) {
    if (event.key === 'Escape') {
      if (expanded) setExpanded(false);
      else onClose();
    }
    if (!expanded) return;
    if (event.key === 'ArrowLeft') move(-1);
    if (event.key === 'ArrowRight') move(1);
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
              <Suspense fallback={<p role="status">Loading photos…</p>}>
                <CircularCarousel items={items} preset="cylinder" intro={index ? 'none' : 'rise'}
                  initialIndex={index} cardWidth={220} aspectRatio={1} speed={14} captions
                  fadeColor="#ffffff" autoplay={paused ? 'off' : 'drift'}
                  onItemClick={(_, i) => openPhoto(i)} />
              </Suspense>
            </div>
            <div className="club-gallery-controls">
              <span>Drag to rotate · Select a photo to enlarge</span>
              <button type="button" className="club-motion" aria-label={paused ? 'Play rotation' : 'Pause rotation'}
                onClick={() => setPaused(!paused)}>
                {paused ? <Play size={16} /> : <Pause size={16} />}
              </button>
            </div>
          </>
        )}
      </HostModal>
    </div>
  );
}
