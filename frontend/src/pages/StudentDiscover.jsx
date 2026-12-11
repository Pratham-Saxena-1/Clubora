import { useState, useEffect } from 'react';
import { Search, MapPin, X, Calendar as CalendarIcon } from 'lucide-react';
import StudentPageHeader from '../components/StudentPageHeader';
import LatticeLoader from '../components/LatticeLoader';
import DynamicFormFiller from '../components/DynamicFormFiller';
import { useToast } from '../context/ToastContext';
import api from '../api/axios';

function StudentDiscover() {
  const [searchTerm, setSearchTerm] = useState('');
  const [entryFilter, setEntryFilter] = useState('All');
  const [selectedEvent, setSelectedEvent] = useState(null);

  // Real data state
  const [events, setEvents] = useState([]);
  const [registeredEvents, setRegisteredEvents] = useState({});
  const [loading, setLoading] = useState(true);

  // Registration form state
  const [isRegistering, setIsRegistering] = useState(false);
  const [answers, setAnswers] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const { addToast } = useToast();

  useEffect(() => {
    fetchEvents();
    fetchMyRegistrations();
  }, []);

  const fetchEvents = async () => {
    try {
      const res = await api.get('/events');
      setEvents(res.data);
    } catch (err) {
      addToast('Failed to load events', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchMyRegistrations = async () => {
    try {
      const res = await api.get('/events/registrations/student/me');
      const regMap = {};
      res.data.forEach(r => { regMap[r.eventId._id || r.eventId] = true; });
      setRegisteredEvents(regMap);
    } catch (err) {
      console.error(err);
    }
  };

  const filteredEvents = events.filter(event => {
    const matchesSearch = event.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (event.description || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesEntry = entryFilter === 'All' ? true : entryFilter === 'Free' ? !event.isPaid : event.isPaid;
    return matchesSearch && matchesEntry;
  });

  const handleOpenRegistration = (event) => {
    setSelectedEvent(event);
    setIsRegistering(true);
    setAnswers({});
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const formData = new FormData();
      if (selectedEvent.isPaid && e.target.paymentScreenshot) {
        formData.append('file', e.target.paymentScreenshot.files[0]); // We use 'file' in upload.single('file') in form routes
      }

      const formattedAnswers = [];
      Object.keys(answers).forEach(key => {
        formattedAnswers.push({ fieldId: key, value: answers[key] });
      });

      formData.append('contextType', 'Event');
      formData.append('contextId', selectedEvent._id);
      formData.append('formId', selectedEvent.formId?._id || selectedEvent.formId);
      formData.append('answers', JSON.stringify(formattedAnswers));

      if (selectedEvent.formId) {
        await api.post(`/forms/${selectedEvent.formId._id || selectedEvent.formId}/submit`, formData);
      } else {
        await api.post(`/events/${selectedEvent._id}/register`, formData);
      }

      setRegisteredEvents(prev => ({ ...prev, [selectedEvent._id]: true }));
      addToast('Successfully registered for the event!', 'success');
      setIsRegistering(false);
      setSelectedEvent(null);
    } catch (err) {
      addToast(err.response?.data?.error?.message || 'Failed to register', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="host-dashboard">
      <StudentPageHeader
        title={<>Discover <em>Events</em></>}
        subtitle="Explore and register for upcoming events across the campus ecosystem."
      />

      <div style={{ marginBottom: '32px', display: 'flex', gap: '16px', alignItems: 'center' }}>
        <div className="host-topbar__search" style={{ flex: 1, maxWidth: '400px', margin: 0 }}>
          <Search className="host-topbar__search-icon" size={18} strokeWidth={1.8} />
          <input
            type="text"
            className="host-topbar__search-input"
            placeholder="Search events by title or keywords..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <select
          className="host-modal__input"
          style={{ width: 'auto', padding: '10px 16px', cursor: 'pointer' }}
          value={entryFilter}
          onChange={(e) => setEntryFilter(e.target.value)}
        >
          <option value="All">All Entry Types</option>
          <option value="Free">Free Events</option>
          <option value="Paid">Paid Events</option>
        </select>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '48px' }}>
          <LatticeLoader status="working" label="Loading events" pattern="orbit" grid={3} shape="round" cellSize={6} gap={2} fontSize={14} step={90} idleOpacity={0.15} showTimer color="var(--gold)" />
        </div>
      ) : (
        <div className="host-dashboard__events-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 290px), 1fr))' }}>
          {filteredEvents.length > 0 ? (
            filteredEvents.map((event) => (
              <div key={event._id} className="host-event-card" style={{ display: 'flex', flexDirection: 'column' }}>
                <div style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '12px', borderBottom: '1px solid var(--border)' }}>
                    <div style={{ width: '32px', height: '32px', borderRadius: 'var(--radius-sm)', background: 'var(--gold-soft)', border: '1px solid var(--line)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: 700, color: 'var(--gold)' }}>
                      {event.clubId?.name?.substring(0, 2).toUpperCase() || 'EV'}
                    </div>
                    <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
                      {event.clubId?.name || 'Organizer'}
                    </span>
                  </div>

                  <div className="host-event-card__cover" style={{ height: '140px', background: 'var(--bg-tertiary)' }}>
                    {event.coverImage ? (
                      <img src={event.coverImage} alt={event.title} className="host-event-card__cover-img" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <div className="host-event-card__cover-placeholder" style={{ opacity: 0.2, fontSize: '3rem', fontWeight: 'bold' }}>
                        {event.clubId?.name?.substring(0, 2).toUpperCase() || 'EV'}
                      </div>
                    )}
                  </div>

                  <div className="host-event-card__body" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                    <h3 className="host-event-card__title" style={{ fontSize: '1.1rem', marginBottom: '8px' }}>{event.title}</h3>

                    <p className="host-event-card__desc" style={{ WebkitLineClamp: 2, display: '-webkit-box', WebkitBoxOrient: 'vertical', overflow: 'hidden', flex: 1 }}>
                      {event.description}
                    </p>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '16px', padding: '12px 16px', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)' }}>
                      <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>
                        {event.isPaid ? 'Paid Entry' : 'FREE'}
                      </span>

                      {registeredEvents[event._id] ? (
                        <button className="host-modal__btn" style={{ padding: '6px 16px', fontSize: '12px', background: 'var(--success-soft)', color: 'var(--success)', border: '1px solid var(--success)' }} disabled>
                          Registered
                        </button>
                      ) : (
                        <button
                          className="host-modal__btn host-modal__btn--primary"
                          style={{ padding: '6px 16px', fontSize: '12px' }}
                          onClick={() => setSelectedEvent(event)}
                        >
                          Explore & Register
                        </button>
                      )}
                    </div>
                  </div>
                </div>
                ))
                ) : (
                <div style={{ gridColumn: '1 / -1', padding: '40px', textAlign: 'center', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}>
                  No events found matching your search and filters.
                </div>
          )}
              </div>
            )}

          {/* Detail/Registration Modal */}
          {selectedEvent && (
            <div className="host-modal__overlay" style={{ backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)', background: 'var(--overlay)' }} onClick={() => { setSelectedEvent(null); setIsRegistering(false); }}>
              <div className="host-modal" style={{ maxWidth: '560px', padding: 0, overflow: 'hidden', maxHeight: '90vh', display: 'flex', flexDirection: 'column' }} onClick={e => e.stopPropagation()}>
                {/* Modal Header Surface */}
                <div style={{ height: '140px', flexShrink: 0, background: 'var(--surface-gradient)', borderBottom: '1px solid var(--line)', position: 'relative', padding: '24px', display: 'flex', alignItems: 'flex-end' }}>
                    <button onClick={() => { setSelectedEvent(null); setIsRegistering(false); }} style={{ position: 'absolute', top: '16px', right: '16px', width: '32px', height: '32px', borderRadius: 'var(--radius-full)', background: 'var(--surface-2)', border: '1px solid var(--line)', color: 'var(--heading)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <X size={18} />
                    </button>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <div style={{ width: '48px', height: '48px', borderRadius: 'var(--radius-md)', background: 'var(--gold-soft)', border: '1px solid var(--line)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-heading)', fontSize: '18px', fontWeight: 600, color: 'var(--gold)' }}>
                          {selectedEvent.clubId?.name?.substring(0, 2).toUpperCase() || 'EV'}
                        </div>
                        <div>
                            <span style={{ fontFamily: 'var(--font-label)', fontSize: '10.5px', fontWeight: 500, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--gold)', background: 'var(--gold-soft)', border: '1px solid var(--line)', padding: '3px 10px', borderRadius: 'var(--radius-full)' }}>
                              {selectedEvent.clubId?.name || 'Category'}
                            </span>
                            <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.35rem', fontWeight: 600, color: 'var(--heading)', marginTop: '4px' }}>{selectedEvent.title}</h2>
                        </div>
                      </div>
                    </div>

                    <div style={{ padding: '24px', overflowY: 'auto', flex: 1 }}>
                      {!isRegistering ? (
                        <>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '24px', paddingBottom: '16px', borderBottom: '1px solid var(--border)' }}>
                            <div>
                              <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', fontWeight: 600, textTransform: 'uppercase' }}>Entry Fee</span>
                              <div style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--text-primary)' }}>{selectedEvent.isPaid ? 'Paid' : 'FREE'}</div>
                            </div>
                            <div style={{ textAlign: 'right' }}>
                              <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', fontWeight: 600, textTransform: 'uppercase' }}>Organized By</span>
                              <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-secondary)' }}>{selectedEvent.clubId?.name || 'University Partner'}</div>
                            </div>
                          </div>

                          <div style={{ marginBottom: '24px' }}>
                            <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', fontWeight: 600, textTransform: 'uppercase', display: 'block', marginBottom: '8px' }}>Event Description</span>
                            <p style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: 1.6 }}>{selectedEvent.description}</p>
                          </div>

                          <div style={{ display: 'flex', gap: '24px', marginBottom: '32px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)' }}>
                              <CalendarIcon size={16} style={{ color: 'var(--primary)' }} />
                              <span style={{ fontSize: '13px' }}>{new Date(selectedEvent.dateTime).toLocaleString()}</span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)' }}>
                              <MapPin size={16} style={{ color: 'var(--primary)' }} />
                              <span style={{ fontSize: '13px' }}>{selectedEvent.location || 'TBA'}</span>
                            </div>
                          </div>

                          <div style={{ display: 'flex', gap: '12px' }}>
                            <button className="host-modal__btn host-modal__btn--secondary" style={{ flex: 1 }} onClick={() => setSelectedEvent(null)}>Close</button>
                            <button className="host-modal__btn host-modal__btn--primary" style={{ flex: 1 }} onClick={() => handleOpenRegistration(selectedEvent)}>Proceed to Register</button>
                          </div>
                        </>
                      ) : (
                        <form onSubmit={handleRegisterSubmit}>
                          <div style={{ marginBottom: '24px' }}>
                            <h3 style={{ fontSize: '1.1rem', marginBottom: '8px' }}>Complete Registration</h3>
                            <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Please fill out the following details requested by the organizer.</p>
                          </div>

                          {selectedEvent.isPaid && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px' }}>
                              <div style={{ background: 'var(--bg-tertiary)', padding: '16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
                                <h4 style={{ fontSize: '14px', marginBottom: '8px', color: 'var(--text-primary)' }}>Payment Required: ₹{selectedEvent.fee}</h4>
                                <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '16px' }}>Please complete the payment and upload a screenshot of the transaction as proof.</p>
                                <div className="host-modal__field" style={{ marginBottom: 0 }}>
                                  <label className="host-modal__label">Payment Proof (Screenshot)</label>
                                  <input
                                    type="file"
                                    name="paymentScreenshot"
                                    className="host-modal__input"
                                    accept="image/jpeg, image/png, image/jpg"
                                    required
                                  />
                                </div>
                              </div>
                            </div>
                          )}
                          {selectedEvent.formId ? (
                            <DynamicFormFiller form={selectedEvent.formId} answers={answers} setAnswers={setAnswers} />
                          ) : (
                            <div className="host-modal__field" style={{ marginBottom: '24px' }}>
                              <p style={{ color: 'var(--text-secondary)' }}>No dynamic form attached to this event. You can proceed to register.</p>
                            </div>
                          )}

                          <div style={{ display: 'flex', gap: '12px' }}>
                            <button type="button" className="host-modal__btn host-modal__btn--secondary" style={{ flex: 1 }} onClick={() => setIsRegistering(false)}>Back</button>
                            <button type="submit" className="host-modal__btn host-modal__btn--primary" style={{ flex: 1 }} disabled={submitting}>
                              {submitting ? (
                                <LatticeLoader status="working" label="Registering" pattern="orbit" grid={3} shape="round" cellSize={4} gap={2} fontSize={13} step={90} idleOpacity={0.15} showTimer={false} color="currentColor" />
                              ) : 'Confirm Registration'}
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                </div>
              </div>
      )}
              <style>{`
        .spin { animation: spin 1s linear infinite; }
        @keyframes spin { 100% { transform: rotate(360deg); } }
      `}</style>
            </div>
          );
}

          export default StudentDiscover;
