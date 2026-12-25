import { useState, useEffect, useMemo } from 'react';
import { MessageSquarePlus, MessageCircle, Send, CheckCircle2 } from 'lucide-react';
import HostPageHeader from '../components/HostPageHeader';
import { useToast } from '../context/ToastContext';
import api from '../api/axios';

const supportCategories = ['All', 'Support', 'Feedback'];

function HostSupport() {
  const [activeCategory, setActiveCategory] = useState('All');
  const [tickets, setTickets] = useState([]);
  const [activeTicketId, setActiveTicketId] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [loading, setLoading] = useState(true);
  const { addToast } = useToast();

  useEffect(() => {
    fetchTickets();
  }, []);

  const fetchTickets = async () => {
    try {
      const { data } = await api.get('/support/all');
      setTickets(data);
    } catch (err) {
      addToast('Failed to load tickets', 'error');
    } finally {
      setLoading(false);
    }
  };

  const filteredTickets = useMemo(() => {
    if (activeCategory === 'All') return tickets;
    return tickets.filter(t => t.type === activeCategory);
  }, [tickets, activeCategory]);

  const activeTicket = tickets.find(t => t._id === activeTicketId);

  const handleReply = async (e) => {
    e.preventDefault();
    if (!replyText.trim() || !activeTicketId) return;

    try {
      const { data } = await api.post(`/support/${activeTicketId}/reply`, { text: replyText.trim() });
      setTickets(prev => prev.map(t => t._id === activeTicketId ? data : t));
      setReplyText('');
      addToast('Reply sent successfully', 'success');
    } catch (err) {
      addToast('Failed to send reply', 'error');
    }
  };

  const handleResolve = async () => {
    if (!activeTicket) return;
    try {
      const { data } = await api.put(`/support/${activeTicketId}/resolve`);
      setTickets(prev => prev.map(t => t._id === activeTicketId ? data : t));
      addToast(`Ticket "${activeTicket.subject}" resolved`, 'info');
    } catch (err) {
      addToast('Failed to resolve ticket', 'error');
    }
  };

  return (
    <div className="host-support">
      <HostPageHeader
        title={<>Support &amp; <em>Queries</em></>}
        subtitle="Manage student inquiries, resolve issues, and provide timely assistance."
        action={
          <div className="host-support__total-badge" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <MessageCircle size={14} style={{ color: 'var(--accent)' }} />
            <span>{tickets.filter(t => t.status === 'Open').length} Open Tickets</span>
          </div>
        }
      />

      <div className="host-support__layout">
        {/* Left Column: Inbox & Filters */}
        <div className="host-support__inbox">
          <div style={{ padding: '16px', borderBottom: '1px solid var(--border)', background: 'var(--card-2)' }}>
            <h3 style={{ fontSize: 'var(--font-base)', fontWeight: 600, color: 'var(--ink)', marginBottom: '12px' }}>Inbox</h3>
            <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px' }}>
              {supportCategories.map((cat) => (
                <button
                  key={cat}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 'var(--radius-full)',
                    fontFamily: 'var(--font-label)',
                    fontSize: '12px',
                    fontWeight: 500,
                    letterSpacing: '0.02em',
                    whiteSpace: 'nowrap',
                    border: activeCategory === cat ? '1px solid var(--ink)' : '1px solid var(--border-strong)',
                    cursor: 'pointer',
                    transition: 'background-color 200ms ease, color 200ms ease, border-color 200ms ease',
                    background: activeCategory === cat ? 'var(--card-3)' : 'transparent',
                    color: activeCategory === cat ? 'var(--ink)' : 'var(--text-muted)'
                  }}
                  onClick={() => {
                    setActiveCategory(cat);
                    setActiveTicketId(null);
                  }}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div style={{ flex: 1, overflowY: 'auto' }}>
            {loading ? (
              <div style={{ padding: 'var(--space-2xl) var(--space-lg)', textAlign: 'center', color: 'var(--text-muted)' }}>Loading...</div>
            ) : filteredTickets.length > 0 ? (
              filteredTickets.map(ticket => (
                <div
                  key={ticket._id}
                  style={{
                    padding: '16px',
                    borderBottom: '1px solid var(--border)',
                    cursor: 'pointer',
                    transition: 'background-color 200ms ease',
                    background: activeTicketId === ticket._id ? 'var(--card-2)' : 'transparent',
                    borderLeft: activeTicketId === ticket._id ? '3px solid var(--accent)' : '3px solid transparent'
                  }}
                  onClick={() => setActiveTicketId(ticket._id)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '4px' }}>
                    <h4 style={{ fontSize: 'var(--font-sm)', fontWeight: 600, color: 'var(--ink)', margin: 0 }}>{ticket.subject}</h4>
                    {ticket.status === 'Open' && <span style={{ width: '8px', height: '8px', background: 'var(--ink)', borderRadius: '50%', flexShrink: 0, marginTop: '4px' }}></span>}
                  </div>
                  <div style={{ fontSize: 'var(--font-xs)', color: 'var(--text-muted)', marginBottom: '8px' }}>
                    {ticket.userId?.name || 'Unknown'} · {new Date(ticket.createdAt).toLocaleDateString()}
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <span style={{ padding: '3px 8px', background: 'var(--card-3)', border: '1px solid var(--border)', borderRadius: '9999px', fontSize: '11px', color: 'var(--text)' }}>{ticket.type}</span>
                    {ticket.status === 'Resolved' && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '3px 8px', background: 'var(--card-3)', border: '1px solid var(--border-strong)', borderRadius: '9999px', fontSize: '11px', fontWeight: 600, color: 'var(--ink)' }}>
                        <CheckCircle2 size={11} /> Resolved
                      </span>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div style={{ padding: 'var(--space-2xl) var(--space-lg)', textAlign: 'center', color: 'var(--text-muted)' }}>
                <MessageSquarePlus size={32} style={{ margin: '0 auto var(--space-md)', opacity: 0.6 }} />
                <p style={{ fontSize: 'var(--font-sm)' }}>No tickets found.</p>
              </div>
            )}
          </div>
        </div>

        {/* Center Column: Conversation Thread */}
        <div className="host-support__thread">
          {activeTicket ? (
            <>
              <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', background: 'var(--card-2)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
                <div>
                  <h3 style={{ fontSize: 'var(--font-base)', fontWeight: 600, color: 'var(--ink)', margin: '0 0 4px 0' }}>{activeTicket.subject}</h3>
                  <span style={{ fontSize: 'var(--font-xs)', color: 'var(--text-muted)' }}>Ticket ID: #{activeTicket._id.substring(0, 8)}</span>
                </div>
                {activeTicket.status === 'Open' && (
                  <button onClick={handleResolve} className="host-modal__btn host-modal__btn--secondary" style={{ padding: '6px 12px', fontSize: '12px', borderRadius: '9999px' }}>
                    <CheckCircle2 size={14} />
                    Mark as Resolved
                  </button>
                )}
              </div>

              <div style={{ flex: 1, overflowY: 'auto', padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>

                {/* Initial Description */}
                {activeTicket.description && (
                  <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignSelf: 'flex-start',
                    maxWidth: '80%'
                  }}>
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '4px', marginLeft: '4px' }}>
                      {activeTicket.userId?.name || 'Unknown'} • {new Date(activeTicket.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    <div className="card-2">
                      <p style={{ margin: 0, fontSize: 'var(--font-sm)', lineHeight: 1.6, color: 'var(--text)' }}>{activeTicket.description}</p>
                    </div>
                  </div>
                )}

                {/* Messages */}
                {activeTicket.messages?.map(msg => (
                  <div key={msg._id} style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignSelf: msg.role === 'host' ? 'flex-end' : 'flex-start',
                    maxWidth: '80%'
                  }}>
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '4px', marginLeft: msg.role === 'host' ? 'auto' : '4px', marginRight: msg.role === 'host' ? '4px' : 'auto' }}>
                      {msg.sender} • {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    <div style={{
                      padding: '12px 16px',
                      borderRadius: '12px',
                      background: msg.role === 'host' ? 'var(--card-3)' : 'var(--card-2)',
                      border: msg.role === 'host' ? '1px solid var(--border-strong)' : '1px solid var(--border)',
                      color: 'var(--text)',
                      boxShadow: 'none'
                    }}>
                      <p style={{ margin: 0, fontSize: 'var(--font-sm)', lineHeight: 1.6 }}>{msg.text}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ padding: '16px', borderTop: '1px solid var(--border)', background: 'var(--card-2)' }}>
                {activeTicket.status === 'Open' ? (
                  <form onSubmit={handleReply} style={{ display: 'flex', gap: 'var(--space-sm)', position: 'relative' }}>
                    <input
                      type="text"
                      style={{ flex: 1, padding: '12px 48px 12px 16px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--card-3)', color: 'var(--text)', fontSize: 'var(--font-sm)', transition: 'border-color 200ms ease' }}
                      placeholder="Type your reply to the student..."
                      value={replyText}
                      onChange={e => setReplyText(e.target.value)}
                      onFocus={e => e.target.style.borderColor = 'var(--border-strong)'}
                      onBlur={e => e.target.style.borderColor = 'var(--border)'}
                    />
                    <button type="submit" style={{ position: 'absolute', right: '6px', top: '50%', transform: 'translateY(-50%)', background: 'var(--accent-gradient)', color: 'var(--on-accent)', border: 'none', borderRadius: '8px', width: '34px', height: '34px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', transition: 'filter 200ms ease' }}>
                      <Send size={15} style={{ marginLeft: '-1px' }} />
                    </button>
                  </form>
                ) : (
                  <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: 'var(--font-sm)', padding: 'var(--space-xs)' }}>
                    This conversation is closed.
                  </div>
                )}
              </div>
            </>
          ) : (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', padding: '24px' }}>
              <div className="card-2" style={{ width: '76px', height: '76px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px', padding: 0 }}>
                <MessageCircle size={36} strokeWidth={1.2} />
              </div>
              <h3 style={{ fontSize: 'var(--font-base)', color: 'var(--ink)', marginBottom: '8px' }}>No Ticket Selected</h3>
              <p style={{ fontSize: 'var(--font-sm)', textAlign: 'center', color: 'var(--text-muted)' }}>Select a ticket from the inbox to view<br />the conversation details.</p>
            </div>
          )}
        </div>

        {/* Right Column: Context Panel */}
        <div className="card-1" style={{ width: '280px', padding: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', background: 'var(--card-2)' }}>
            <h3 style={{ fontSize: 'var(--font-base)', fontWeight: 600, color: 'var(--ink)', margin: 0 }}>Student Context</h3>
          </div>
          {activeTicket ? (
            <div style={{ padding: '24px 16px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <div style={{ width: '76px', height: '76px', borderRadius: 'var(--radius-full)', background: 'var(--card-2)', border: '1px solid var(--border-strong)', color: 'var(--ink)', fontFamily: 'var(--font-heading)', fontSize: 'var(--font-xl)', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '12px', overflow: 'hidden' }}>
                {activeTicket.userId?.profilePic ? (
                  <img src={`http://localhost:5000${activeTicket.userId.profilePic}`} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  activeTicket.userId?.name ? activeTicket.userId.name.substring(0, 2).toUpperCase() : 'ST'
                )}
              </div>
              <h4 style={{ fontSize: 'var(--font-lg)', fontWeight: 600, color: 'var(--ink)', marginBottom: '4px', textAlign: 'center' }}>{activeTicket.userId?.name || 'Unknown'}</h4>
              <p style={{ fontSize: 'var(--font-sm)', color: 'var(--text-muted)', marginBottom: '20px', textAlign: 'center' }}>{activeTicket.userId?.regNumber || 'N/A'}</p>

              <div className="card-2" style={{ width: '100%' }}>
                <div style={{ marginBottom: '12px' }}>
                  <span style={{ display: 'block', fontSize: '12px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600, marginBottom: '4px' }}>Email Address</span>
                  <span style={{ fontSize: 'var(--font-sm)', color: 'var(--text)' }}>{activeTicket.userId?.email || 'N/A'}</span>
                </div>
                {activeTicket.userId?.contactNumber && (
                  <div style={{ marginBottom: '12px' }}>
                    <span style={{ display: 'block', fontSize: '12px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600, marginBottom: '4px' }}>Contact Number</span>
                    <span style={{ fontSize: 'var(--font-sm)', color: 'var(--text)' }}>{activeTicket.userId.contactNumber}</span>
                  </div>
                )}
                {activeTicket.type === 'Feedback' && activeTicket.eventId && (
                  <div style={{ marginBottom: '12px' }}>
                    <span style={{ display: 'block', fontSize: '12px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600, marginBottom: '4px' }}>Related Event</span>
                    <span style={{ fontSize: 'var(--font-sm)', color: 'var(--text)', fontWeight: 500 }}>{activeTicket.eventId.title || 'Unknown Event'}</span>
                  </div>
                )}
                <div>
                  <span style={{ display: 'block', fontSize: '12px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600, marginBottom: '4px' }}>Ticket Created</span>
                  <span style={{ fontSize: 'var(--font-sm)', color: 'var(--text)' }}>{new Date(activeTicket.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
            </div>
          ) : (
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
              <p style={{ fontSize: 'var(--font-sm)', color: 'var(--text-muted)', textAlign: 'center' }}>Context details will appear here when a ticket is selected.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default HostSupport;
