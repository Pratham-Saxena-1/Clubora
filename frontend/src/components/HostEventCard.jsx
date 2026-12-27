import { Calendar, Pencil, ArrowUpRight, Trash2, MapPin } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { useNavigate } from 'react-router-dom';
import { assetUrl } from '../data/studentDashboard';

function HostEventCard({ event, onEdit, onDelete }) {
  const { addToast } = useToast();
  const navigate = useNavigate();

  const handleEdit = () => {
    if (onEdit) {
      onEdit(event);
    } else {
      addToast(`Editing event: ${event.title}`, 'info');
    }
  };

  const handleViewRegs = () => {
    navigate('/host/registrations');
  };

  const handleDelete = () => {
    if (window.confirm('Are you sure you want to delete this event?')) {
      if (onDelete) {
        onDelete(event);
      }
    }
  };

  const rawDate = event.dateTime ? new Date(event.dateTime) : null;
  const date = rawDate && !Number.isNaN(rawDate.getTime()) ? rawDate : null;
  const formattedDate = date ? date.toLocaleDateString() : (event.date || 'TBA');
  const formattedTime = date ? date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : (event.time || 'TBA');

  return (
    <article className="host-event-card">
      <div className="host-event-card__cover">
        {event.coverImage ? (
          <img src={assetUrl(event.coverImage)} alt={event.title} loading="lazy" className="host-event-card__cover-img" />
        ) : date && (
          <div className="organizer-event-date" aria-hidden="true">
            {date.toLocaleDateString(undefined, { day: '2-digit' })}
            <span className="workspace-label">{date.toLocaleDateString(undefined, { month: 'long' })}</span>
          </div>
        )}
        <span className="workspace-pill">{event.isPaid && event.fee > 0 ? `Paid · ₹${event.fee}` : 'Free'}</span>
        {onDelete && (
          <button type="button" className="workspace-icon" onClick={handleDelete} aria-label="Delete event" title="Delete event">
            <Trash2 size={16} />
          </button>
        )}
      </div>
      <div className="host-event-card__body">
        <div className="workspace-inline"><Calendar size={15} />{formattedDate} · {formattedTime}</div>
        <h3 className="workspace-title">{event.title}</h3>
        {event.location && <div className="workspace-inline"><MapPin size={15} />{event.location}</div>}
        <p className="host-event-card__desc">{event.description}</p>
        <footer className="host-event-card__footer">
          <button className="host-event-card__action-btn" aria-label="Edit event" onClick={handleEdit}>
            <Pencil size={14} /> Edit
          </button>
          <button className="host-event-card__action-btn" aria-label="View registrations" onClick={handleViewRegs}>
            Registrations <ArrowUpRight size={16} />
          </button>
        </footer>
      </div>
    </article>
  );
}

export default HostEventCard;
