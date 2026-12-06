import { useState, useEffect, useMemo } from 'react';
import { MessageSquarePlus, MessageCircle, Send } from 'lucide-react';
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
              <span style={{ width: '8px', height: '8px', background: 'var(--success)', borderRadius: '50%', display: 'inline-block' }}></span>
              {tickets.filter(t => t.status === 'Open').length} Open Tickets
            </div>
          }
        />

          <div className="host-support__layout">
            {/* Left Column: Inbox & Filters */}
              <div className="host-support__inbox">
                <div style={{ padding: 'var(--space-lg)', borderBottom: '1px solid var(--border)', background: 'var(--bg-tertiary)' }}>
                  <h3 style={{ fontSize: 'var(--font-base)', fontWeight: 600, color: 'var(--text-primary)', marginBottom: 'var(--space-md)' }}>Inbox</h3>
                  <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px' }}>
                    {supportCategories.map((cat) => (
                      <button
                        key={cat}
                        style={{
                          padding: '6px 12px',
                          borderRadius: 'var(--radius-full)',
                          fontFamily: 'var(--font-label)',
                          fontSize: '10.5px',
                          fontWeight: 500,
                          textTransform: 'uppercase',
                          letterSpacing: '0.08em',
                          whiteSpace: 'nowrap',
                          border: activeCategory === cat ? '1px solid var(--gold)' : '1px solid var(--line)',
                          cursor: 'pointer',
                          transition: 'all var(--transition-fast)',
                          background: activeCategory === cat ? 'var(--gold)' : 'var(--bg-hover)',
                          color: activeCategory === cat ? 'var(--bg)' : 'var(--text-secondary)'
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
                    <div style={{ padding: 'var(--space-2xl) var(--space-lg)', textAlign: 'center', color: 'var(--text-tertiary)' }}>Loading...</div>
                  ) : filteredTickets.length > 0 ? (
                    filteredTickets.map(ticket => (
                      <div
                        key={ticket._id}
                        style={{
                          padding: 'var(--space-md) var(--space-lg)',
                          borderBottom: '1px solid var(--border)',
                          cursor: 'pointer',
                          transition: 'all var(--transition-fast)',
                          background: activeTicketId === ticket._id ? 'var(--accent-soft)' : 'transparent',
                          borderLeft: activeTicketId === ticket._id ? '3px solid var(--primary)' : '3px solid transparent'
                        }}
                        onClick={() => setActiveTicketId(ticket._id)}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '4px' }}>
                          <h4 style={{ fontSize: 'var(--font-sm)', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>{ticket.subject}</h4>
                          {ticket.status === 'Open' && <span style={{ width: '8px', height: '8px', background: 'var(--primary)', borderRadius: '50%', flexShrink: 0, marginTop: '4px' }}></span>}
                        </div>
                        <div style={{ fontSize: 'var(--font-xs)', color: 'var(--text-tertiary)', marginBottom: '8px' }}>
                          {ticket.userId?.name || 'Unknown'} · {new Date(ticket.createdAt).toLocaleDateString()}
                        </div>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <span style={{ padding: '2px 8px', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-sm)', fontSize: '10px', color: 'var(--text-secondary)' }}>{ticket.type}</span>
                          {ticket.status === 'Resolved' && (
                            <span style={{ padding: '2px 8px', background: 'var(--success-soft)', borderRadius: 'var(--radius-sm)', fontSize: '10px', color: 'var(--success)' }}>Resolved</span>
                          )}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div style={{ padding: 'var(--space-2xl) var(--space-lg)', textAlign: 'center', color: 'var(--text-tertiary)' }}>
                      <MessageSquarePlus size={32} style={{ margin: '0 auto var(--space-md)', opacity: 0.5 }} />
                      <p style={{ fontSize: 'var(--font-sm)' }}>No tickets found.</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Center Column: Conversation Thread */}
                <div className="host-support__thread">
                  {activeTicket ? (
                    <>
                      <div style={{ padding: 'var(--space-md) var(--space-lg)', borderBottom: '1px solid var(--border)', background: 'var(--bg-tertiary)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <h3 style={{ fontSize: 'var(--font-base)', fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 4px 0' }}>{activeTicket.subject}</h3>
                          <span style={{ fontSize: 'var(--font-xs)', color: 'var(--text-secondary)' }}>Ticket ID: #{activeTicket._id.substring(0, 8)}</span>
                        </div>
                        {activeTicket.status === 'Open' && (
                          <button onClick={handleResolve} style={{ padding: '6px 12px', background: 'var(--success-soft)', color: 'var(--success)', border: 'none', borderRadius: 'var(--radius-full)', fontSize: 'var(--font-xs)', fontWeight: 600, cursor: 'pointer' }}>
                            Mark as Resolved
                          </button>
                        )}
                      </div>

                      <div style={{ flex: 1, overflowY: 'auto', padding: 'var(--space-xl)', display: 'flex', flexDirection: 'column', gap: 'var(--space-lg)' }}>

                        {/* Initial Description */}
                        {activeTicket.description && (
                          <div style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignSelf: 'flex-start',
                            maxWidth: '80%'
                          }}>
                            <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', marginBottom: '4px', marginLeft: '12px' }}>
                              {activeTicket.userId?.name || 'Unknown'} • {new Date(activeTicket.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                            <div style={{
                              padding: '12px 16px',
                              borderRadius: '16px',
                              background: 'var(--bg-tertiary)',
                              border: '1px solid var(--line)',
                              color: 'var(--text-primary)',
                              borderBottomLeftRadius: '4px',
                              boxShadow: 'none'
                            }}>
                              <p style={{ margin: 0, fontSize: 'var(--font-sm)', lineHeight: 1.5 }}>{activeTicket.description}</p>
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
                            <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', marginBottom: '4px', marginLeft: msg.role === 'host' ? 'auto' : '12px', marginRight: msg.role === 'host' ? '12px' : 'auto' }}>
                              {msg.sender} • {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                            <div style={{
                              padding: '12px 16px',
                              borderRadius: '16px',
                              background: msg.role === 'host' ? 'var(--surface-2)' : 'var(--bg-tertiary)',
                              border: '1px solid var(--line)',
                              color: msg.role === 'host' ? 'var(--heading)' : 'var(--text-primary)',
                              borderBottomRightRadius: msg.role === 'host' ? '4px' : '16px',
                              borderBottomLeftRadius: msg.role === 'host' ? '16px' : '4px',
                              boxShadow: 'none'
                            }}>
                              <p style={{ margin: 0, fontSize: 'var(--font-sm)', lineHeight: 1.5 }}>{msg.text}</p>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div style={{ padding: 'var(--space-md) var(--space-lg)', borderTop: '1px solid var(--border)', background: 'var(--bg-tertiary)' }}>
                        {activeTicket.status === 'Open' ? (
                          <form onSubmit={handleReply} style={{ display: 'flex', gap: 'var(--space-sm)', position: 'relative' }}>
                            <input
                              type="text"
                              style={{ flex: 1, padding: '14px 48px 14px 20px', borderRadius: 'var(--radius-full)', border: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)', outline: 'none', fontSize: 'var(--font-sm)', transition: 'border-color var(--transition-fast)' }}
                              placeholder="Type your reply to the student..."
                              value={replyText}
                              onChange={e => setReplyText(e.target.value)}
                              onFocus={e => e.target.style.borderColor = 'var(--primary)'}
                              onBlur={e => e.target.style.borderColor = 'var(--border)'}
                            />
                            <button type="submit" style={{ position: 'absolute', right: '8px', top: '50%', transform: 'translateY(-50%)', background: 'var(--btn-primary-bg)', color: 'var(--gold)', border: '1px solid var(--gold)', borderRadius: '50%', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', transition: 'all 260ms cubic-bezier(0.22, 1, 0.36, 1)' }} onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-50%) scale(1.08)'; e.currentTarget.style.background = 'var(--gold)'; e.currentTarget.style.color = 'var(--bg)'; e.currentTarget.style.boxShadow = 'var(--btn-glow)'; }} onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(-50%) scale(1)'; e.currentTarget.style.background = 'var(--btn-primary-bg)'; e.currentTarget.style.color = 'var(--gold)'; e.currentTarget.style.boxShadow = 'none'; }}>
                              <Send size={16} style={{ marginLeft: '-2px' }} />
                            </button>
                          </form>
                        ) : (
                          <div style={{ textAlign: 'center', color: 'var(--text-tertiary)', fontSize: 'var(--font-sm)', padding: 'var(--space-xs)' }}>
                            This conversation is closed.
                          </div>
                        )}
                      </div>
                    </>
                  ) : (
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-tertiary)', padding: 'var(--space-2xl)' }}>
                      <div style={{ width: '80px', height: '80px', borderRadius: '50%', background: 'var(--bg-tertiary)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 'var(--space-lg)' }}>
                        <MessageCircle size={40} strokeWidth={1} style={{ opacity: 0.5 }} />
                      </div>
                      <h3 style={{ fontSize: 'var(--font-base)', color: 'var(--text-secondary)', marginBottom: '8px' }}>No Ticket Selected</h3>
                      <p style={{ fontSize: 'var(--font-sm)', textAlign: 'center' }}>Select a ticket from the inbox to view<br />the conversation details.</p>
                    </div>
                  )}
                </div>

                {/* Right Column: Context Panel */}
                <div style={{ width: '280px', background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                  <div style={{ padding: 'var(--space-md) var(--space-lg)', borderBottom: '1px solid var(--border)', background: 'var(--bg-tertiary)' }}>
                    <h3 style={{ fontSize: 'var(--font-base)', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>Student Context</h3>
                  </div>
                  {activeTicket ? (
                    <div style={{ padding: 'var(--space-xl) var(--space-lg)', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                      <div style={{ width: '80px', height: '80px', borderRadius: 'var(--radius-full)', background: 'var(--surface-2)', border: '1px solid var(--gold)', color: 'var(--gold)', fontFamily: 'var(--font-heading)', fontSize: 'var(--font-2xl)', fontWeight: 500, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 'var(--space-md)', boxShadow: 'none', overflow: 'hidden' }}>
                        {activeTicket.userId?.profilePic ? (
                          <img src={`http://localhost:5000${activeTicket.userId.profilePic}`} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                          activeTicket.userId?.name ? activeTicket.userId.name.substring(0, 2).toUpperCase() : 'ST'
                        )}
                      </div>
                      <h4 style={{ fontSize: 'var(--font-lg)', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '4px', textAlign: 'center' }}>{activeTicket.userId?.name || 'Unknown'}</h4>
                      <p style={{ fontSize: 'var(--font-sm)', color: 'var(--text-secondary)', marginBottom: 'var(--space-xl)', textAlign: 'center' }}>{activeTicket.userId?.regNumber || 'N/A'}</p>

                      <div style={{ width: '100%', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)', padding: 'var(--space-md)' }}>
                        <div style={{ marginBottom: '12px' }}>
                          <span style={{ display: 'block', fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-tertiary)', fontWeight: 600, marginBottom: '4px' }}>Email Address</span>
                          <span style={{ fontSize: 'var(--font-sm)', color: 'var(--text-primary)' }}>{activeTicket.userId?.email || 'N/A'}</span>
                        </div>
                        {activeTicket.userId?.contactNumber && (
                          <div style={{ marginBottom: '12px' }}>
                            <span style={{ display: 'block', fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-tertiary)', fontWeight: 600, marginBottom: '4px' }}>Contact Number</span>
                            <span style={{ fontSize: 'var(--font-sm)', color: 'var(--text-primary)' }}>{activeTicket.userId.contactNumber}</span>
                          </div>
                        )}
                        {activeTicket.type === 'Feedback' && activeTicket.eventId && (
                          <div style={{ marginBottom: '12px' }}>
                            <span style={{ display: 'block', fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-tertiary)', fontWeight: 600, marginBottom: '4px' }}>Related Event</span>
                            <span style={{ fontSize: 'var(--font-sm)', color: 'var(--text-primary)', fontWeight: 500 }}>{activeTicket.eventId.title || 'Unknown Event'}</span>
                          </div>
                        )}
                        <div>
                          <span style={{ display: 'block', fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-tertiary)', fontWeight: 600, marginBottom: '4px' }}>Ticket Created</span>
                          <span style={{ fontSize: 'var(--font-sm)', color: 'var(--text-primary)' }}>{new Date(activeTicket.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 'var(--space-xl)' }}>
                      <p style={{ fontSize: 'var(--font-sm)', color: 'var(--text-tertiary)', textAlign: 'center' }}>Context details will appear here when a ticket is selected.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
            );
}

            export default HostSupport;
