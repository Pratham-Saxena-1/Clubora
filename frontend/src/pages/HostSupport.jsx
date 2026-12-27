import { useState, useEffect, useMemo } from 'react';
import { MessageSquarePlus, MessageCircle, Send, CheckCircle2, Star } from 'lucide-react';
import HostPageHeader from '../components/HostPageHeader';
import { useToast } from '../context/ToastContext';
import { assetUrl } from '../data/studentDashboard';
import { formatTicketRef, getRegNumber } from '../utils/formatters';
import api from '../api/axios';

const supportCategories = ['All', 'Support', 'Feedback'];
const stars = [5, 4, 3, 2, 1];

function ratingCount(ratings) {
  return stars.reduce((sum, star) => sum + ratings[star], 0);
}

function HostSupport() {
  const [activeCategory, setActiveCategory] = useState('All');
  const [tickets, setTickets] = useState([]);
  const [feedback, setFeedback] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [activeTicketId, setActiveTicketId] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [isReplying, setIsReplying] = useState(false);
  const [isResolving, setIsResolving] = useState(false);
  const { addToast } = useToast();

  const fetchTickets = async () => {
    setLoadError(false);
    setLoading(true);
    try {
      const { data } = await api.get('/support/all');
      setTickets(data.filter(item => item.type !== 'Feedback'));
      setFeedback(data.filter(item => item.type === 'Feedback' && item.ratings));
    } catch {
      setLoadError(true);
      addToast('Failed to load tickets', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, [addToast]);

  const allRatings = useMemo(() => Object.fromEntries(stars.map(star => [
    star, feedback.reduce((sum, group) => sum + group.ratings[star], 0)
  ])), [feedback]);
  const filteredTickets = activeCategory === 'All'
    ? tickets.filter(ticket => ticket.status !== 'Resolved')
    : tickets;
  const activeTicket = filteredTickets.find(ticket => ticket._id === activeTicketId);
  const group = feedback.find(item => (item.eventId?._id ?? 'unknown') === selectedEvent);
  const showRatings = activeCategory !== 'Support' && feedback.length > 0;

  const selectCategory = category => {
    setActiveCategory(category);
    setActiveTicketId(null);
    setSelectedEvent(null);
    setReplyText('');
  };

  const handleReply = async (e) => {
    e.preventDefault();
    if (isReplying || !replyText.trim() || !activeTicket) return;

    setIsReplying(true);
    try {
      const { data } = await api.post(`/support/${activeTicketId}/reply`, { text: replyText.trim() });
      setTickets(prev => prev.map(t => t._id === activeTicketId ? { ...t, messages: data.messages } : t));
      setReplyText('');
      addToast('Reply sent successfully', 'success');
    } catch {
      addToast('Failed to send reply', 'error');
    } finally {
      setIsReplying(false);
    }
  };

  const handleResolve = async () => {
    if (isResolving || !activeTicket) return;
    setIsResolving(true);
    try {
      const { data } = await api.put(`/support/${activeTicketId}/resolve`);
      setTickets(prev => prev.map(t => t._id === activeTicketId ? { ...t, status: data.status } : t));
      if (activeCategory === 'All') {
        setActiveTicketId(current => current === activeTicketId ? null : current);
      }
      addToast(`Ticket "${activeTicket.subject}" resolved`, 'info');
    } catch {
      addToast('Failed to resolve ticket', 'error');
    } finally {
      setIsResolving(false);
    }
  };

  const student = activeTicket?.userId;

  return (
    <div className="host-workspace">
      <HostPageHeader
        title={<>Support <em>inbox</em></>}
        subtitle="Manage student questions and review anonymous event ratings."
        action={
          <span className="workspace-pill">
            <MessageCircle size={16} /> Open tickets · {tickets.filter(t => t.status === 'Open').length}
          </span>
        }
      />
      <div className="inquiry-layout">
        <aside className="workspace-panel inquiry-inbox">
          <div className="inquiry-categories" role="group" aria-label="Ticket category">
            {supportCategories.map(cat => (
              <button key={cat} aria-pressed={activeCategory === cat} onClick={() => selectCategory(cat)}>{cat}</button>
            ))}
          </div>
          <div className="inquiry-list">
            {showRatings && (
              <button aria-pressed={!activeTicket && !selectedEvent} onClick={() => selectCategory('Feedback')}>
                <span className="workspace-inline">
                  <strong>{activeCategory === 'All' ? 'Event ratings' : 'All events'}</strong>
                  <span className="workspace-pill"><Star size={13} />{ratingCount(allRatings)}</span>
                </span>
              </button>
            )}
            {loading ? (
              <p className="workspace-empty">Loading…</p>
            ) : loadError ? (
              <div className="workspace-empty" role="alert">
                <p>Could not load inbox.</p>
                <button type="button" className="host-modal__btn host-modal__btn--primary" onClick={fetchTickets}>
                  Retry
                </button>
              </div>
            ) : activeCategory === 'Feedback' ? (
              feedback.length ? feedback.map(item => {
                const id = item.eventId?._id ?? 'unknown';
                return (
                  <button key={id} aria-pressed={selectedEvent === id} onClick={() => setSelectedEvent(id)}>
                    <span className="workspace-inline">
                      <strong>{item.eventId?.title || 'Event unavailable'}</strong>
                      <span className="workspace-pill"><Star size={13} />{ratingCount(item.ratings)}</span>
                    </span>
                  </button>
                );
              }) : <p className="workspace-empty">No ratings yet.</p>
            ) : filteredTickets.length ? filteredTickets.map(ticket => (
              <button key={ticket._id} aria-pressed={activeTicketId === ticket._id}
                onClick={() => {
                  if (activeTicketId !== ticket._id) setReplyText('');
                  setActiveTicketId(ticket._id);
                }}>
                <span className="workspace-inline">
                  <span className="workspace-label">{ticket.type}</span>
                  <span>{new Date(ticket.createdAt).toLocaleDateString()}</span>
                </span>
                <strong>{ticket.subject}</strong>
                <span className="workspace-inline">
                  {ticket.userId?.name || 'Unknown'}
                  <span className="workspace-pill">
                    {ticket.status === 'Resolved' && <CheckCircle2 size={13} />}
                    {ticket.status}
                  </span>
                </span>
              </button>
            )) : (
              <div className="workspace-empty"><MessageSquarePlus size={32} />
                {activeCategory === 'All' ? 'No unresolved tickets.' : 'No tickets found.'}
              </div>
            )}
          </div>
        </aside>

        {activeTicket ? (
          <section className="workspace-panel inquiry-thread">
            <div className="workspace-heading">
              <div>
                <p className="workspace-label">Ticket {formatTicketRef(activeTicket._id)} · {new Date(activeTicket.createdAt).toLocaleDateString()}</p>
                <h2>{activeTicket.subject}</h2>
              </div>
              {activeTicket.status === 'Open' && (
                <button type="button" disabled={isResolving} onClick={handleResolve} className="host-modal__btn host-modal__btn--secondary">
                  <CheckCircle2 size={16} /> {isResolving ? 'Resolving...' : 'Mark as Resolved'}
                </button>
              )}
            </div>
            <div className="workspace-person">
              <span aria-hidden="true">
                {student?.profilePic ? <img src={assetUrl(student.profilePic)} alt="" />
                  : student?.name?.substring(0, 2).toUpperCase() || 'ST'}
              </span>
              <div>
                <strong>{student?.name || 'Unknown'}</strong> · {getRegNumber(student) || 'N/A'}
                <p>{student?.email || 'N/A'}{student?.contactNumber && <> · {student.contactNumber}</>}</p>
              </div>
            </div>
            <div className="inquiry-messages" key={activeTicket._id}>
              {activeTicket.description && (
                <Message sender={student?.name || 'Unknown'} timestamp={activeTicket.createdAt} text={activeTicket.description} />
              )}
              {activeTicket.messages?.map(msg => (
                <Message key={msg._id} sender={msg.sender} timestamp={msg.timestamp} text={msg.text} host={msg.role === 'host'} />
              ))}
            </div>
            {activeTicket.status === 'Open' ? (
                <form onSubmit={handleReply} className="inquiry-reply">
                  <input type="text" aria-label="Reply to student" placeholder="Type your reply…"
                    value={replyText} onChange={e => setReplyText(e.target.value)} />
                  <button type="submit" disabled={isReplying} aria-label="Send reply" className="workspace-icon"><Send size={18} /></button>
                </form>
              ) : (
                <p className="inquiry-closed">This conversation is closed.</p>
              )}
          </section>
        ) : showRatings || activeCategory === 'Feedback' ? (
          <RatingSummary ratings={group?.ratings ?? allRatings}
            title={group ? group.eventId?.title || 'Event unavailable' : 'All events'} />
        ) : (
          <section className="workspace-panel workspace-empty inquiry-placeholder">
            <MessageCircle size={40} strokeWidth={1.2} />
            <h2 className="workspace-title">No ticket <em>selected</em></h2>
            <p>Select a ticket to see the conversation and student details.</p>
          </section>
        )}
      </div>
    </div>
  );
}

function RatingSummary({ ratings, title }) {
  const total = ratingCount(ratings);
  const average = total ? stars.reduce((sum, star) => sum + ratings[star] * star, 0) / total : 0;
  return (
    <section className="workspace-panel inquiry-ratings" aria-label="Event ratings">
      <p className="workspace-kicker">Anonymous feedback</p>
      <h2 className="workspace-title">{title}</h2>
      <div className="inquiry-rating-summary">
        <div>
          <div className="inquiry-score">{total ? average.toFixed(1) : '—'} <small>/ 5</small></div>
          <p>{total} {total === 1 ? 'rating' : 'ratings'}</p>
        </div>
        <ul aria-label="Ratings by star count">
          {stars.map(star => (
            <li key={star}>
              <span>{star} {star === 1 ? 'star' : 'stars'}</span>
              <div aria-hidden="true"><span style={{ width: total ? (ratings[star] / total * 100) + '%' : '0%' }} /></div>
              <strong>{ratings[star]}</strong>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Message({ sender, timestamp, text, host }) {
  return (
    <div className={host ? 'inquiry-message inquiry-message--host' : 'inquiry-message'}>
      <small>{sender} · {new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</small>
      <p>{text}</p>
    </div>
  );
}

export default HostSupport;
