import { X } from 'lucide-react';
import { useEffect, useId } from 'react';

function HostModal({ isOpen, onClose, title, children, footer }) {
  const titleId = useId();

  useEffect(() => {
    if (!isOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow || 'auto';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="host-modal__overlay" onClick={onClose}>
      <div
        className="host-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="host-modal__header">
          <h2 id={titleId} className="host-modal__title">{title}</h2>
          <button type="button" className="host-modal__close" onClick={onClose} aria-label="Close modal" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'transparent', border: 'none', color: 'var(--heading)', cursor: 'pointer', padding: '4px' }}>
            <X size={18} strokeWidth={2.5} aria-hidden="true" />
          </button>
        </div>

        <div className="host-modal__body">
          {children}
        </div>

        {footer && (
          <div className="host-modal__footer">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export default HostModal;
