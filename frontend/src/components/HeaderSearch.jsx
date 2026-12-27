import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import './HeaderSearch.css';

function HeaderSearch({ placeholder, items = [], onSelect, emptyText = 'No matching results found.' }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef(null);

  const trimmed = query.trim().toLowerCase();

  const matches = useMemo(() => {
    if (!trimmed) return [];
    return items
      .filter(item => {
        const haystack = `${item.title || ''} ${item.subtitle || ''} ${item.category || ''} ${item.keywords || ''}`.toLowerCase();
        return haystack.includes(trimmed);
      })
      .slice(0, 8);
  }, [items, trimmed]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const choose = (item) => {
    if (!item) return;
    setOpen(false);
    setQuery('');
    onSelect?.(item);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      setOpen(false);
      return;
    }
    if (!open && (e.key === 'ArrowDown' || e.key === 'Enter')) {
      setOpen(true);
    }
    if (!matches.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex(prev => (prev + 1) % matches.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex(prev => (prev - 1 + matches.length) % matches.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      choose(matches[activeIndex] || matches[0]);
    }
  };

  const showDropdown = open && trimmed.length > 0;

  return (
    <div className="host-topbar__search" ref={containerRef}>
      <Search className="host-topbar__search-icon" size={18} strokeWidth={1.8} aria-hidden="true" />
      <input
        type="text"
        className="host-topbar__search-input"
        placeholder={placeholder}
        aria-label={placeholder || 'Search'}
        id="global-search"
        role="combobox"
        aria-expanded={showDropdown}
        aria-controls="global-search-results"
        aria-autocomplete="list"
        aria-activedescendant={showDropdown && matches[activeIndex] ? `global-search-opt-${activeIndex}` : undefined}
        value={query}
        onFocus={() => setOpen(true)}
        onChange={e => {
          setQuery(e.target.value);
          setActiveIndex(0);
          setOpen(true);
        }}
        onKeyDown={handleKeyDown}
      />
      {query && (
        <button
          type="button"
          className="host-topbar__search-clear"
          aria-label="Clear search"
          onClick={() => {
            setQuery('');
            setOpen(false);
          }}
        >
          <X size={14} />
        </button>
      )}
      {showDropdown && (
        <div id="global-search-results" role="listbox" className="host-topbar__search-results card-1">
          {matches.length > 0 ? (
            matches.map((item, idx) => (
              <button
                key={`${item.category}-${item.id}`}
                id={`global-search-opt-${idx}`}
                type="button"
                role="option"
                aria-selected={idx === activeIndex}
                className={`host-topbar__search-option${idx === activeIndex ? ' is-active' : ''}`}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => choose(item)}
              >
                <span className="host-topbar__search-cat">{item.category}</span>
                <span className="host-topbar__search-text">
                  <strong>{item.title}</strong>
                  {item.subtitle && <small>{item.subtitle}</small>}
                </span>
              </button>
            ))
          ) : (
            <div className="host-topbar__search-empty">{emptyText}</div>
          )}
        </div>
      )}
    </div>
  );
}

export default HeaderSearch;
