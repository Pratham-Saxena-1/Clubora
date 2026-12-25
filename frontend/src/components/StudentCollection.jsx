import { useState } from 'react';
import { ArrowUpRight, CheckCircle, Search } from 'lucide-react';
import LatticeLoader from './LatticeLoader';
import { assetUrl } from '../data/studentDashboard';
import './StudentCollection.css';

export function CollectionSearch({ placeholder, value, onChange, children }) {
  return (
    <div className="collection-tools">
      <div className="collection-search">
        <Search size={17} aria-hidden="true" />
        <input type="search" aria-label={placeholder} placeholder={placeholder}
          value={value} onChange={event => onChange(event.target.value)} />
      </div>
      {children}
    </div>
  );
}

export function Collection({ loading, label, empty, children, className = '' }) {
  if (loading) {
    return (
      <div className="collection-state" role="status">
        <LatticeLoader status="working" label={label} pattern="orbit" grid={3} shape="round"
          cellSize={6} gap={2} fontSize={14} step={90} idleOpacity={0.15} showTimer color="var(--text)" />
      </div>
    );
  }
  if (!children?.length) return <div className="collection-state" role="status">{empty}</div>;
  return <div className={`collection-grid ${className}`}>{children}</div>;
}

export function ClubMark({ club, fallback = 'CL' }) {
  const [failed, setFailed] = useState(null);
  return (
    <span className="club-mark" aria-hidden="true">
      {club?.logo && failed !== club.logo ? (
        <img src={assetUrl(club.logo)} alt="" loading="lazy" onError={() => setFailed(club.logo)} />
      ) : club?.name?.slice(0, 2).toUpperCase() || fallback}
    </span>
  );
}

export function CollectionAction({ done, completedLabel, children, onClick }) {
  return (
    <button type="button" className="collection-button" onClick={onClick} disabled={done}>
      {done ? <><CheckCircle size={16} />{completedLabel}</> : <>{children}<ArrowUpRight size={16} /></>}
    </button>
  );
}

export function DateStamp({ value }) {
  const date = new Date(value);
  if (!value || !Number.isFinite(date.getTime())) return null;
  return (
    <time className="collection-date" dateTime={date.toISOString()} title={date.toLocaleDateString()}>
      <span>{date.toLocaleString('en', { month: 'short' })}</span>{date.getDate()}
    </time>
  );
}
