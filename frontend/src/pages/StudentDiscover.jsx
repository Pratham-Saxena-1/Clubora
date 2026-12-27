import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Clock, MapPin, X, Calendar as CalendarIcon } from 'lucide-react';
import { ClubMark, Collection, CollectionAction, CollectionSearch, DateStamp } from '../components/StudentCollection';
import StudentPageHeader from '../components/StudentPageHeader';
import LatticeLoader from '../components/LatticeLoader';
import DynamicFormFiller from '../components/DynamicFormFiller';
import { useToast } from '../context/ToastContext';
import api from '../api/axios';
import { buildDynamicFormData, MAX_UPLOAD_BYTES, validateDynamicForm } from '../utils/formSubmission';

import { assetUrl } from '../data/studentDashboard';

function EventCover({ event }) {
  const [failed, setFailed] = useState(null);
  return (
    <div className="discover-cover">
      {event.coverImage && event.coverImage !== failed && (
        <img src={assetUrl(event.coverImage)} alt={event.title} loading="lazy"
          onError={() => setFailed(event.coverImage)} />
      )}
      <DateStamp value={event.dateTime} />
    </div>
  );
}

function StudentDiscover() {
  const location = useLocation();
  const [searchTerm, setSearchTerm] = useState(location.state?.searchQuery || '');
  const [entryFilter, setEntryFilter] = useState('All');
  const [selectedEvent, setSelectedEvent] = useState(null);

  // Real data state
  const [events, setEvents] = useState([]);
  const [registeredEvents, setRegisteredEvents] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  // Registration form state
  const [isRegistering, setIsRegistering] = useState(false);
  const [answers, setAnswers] = useState({});
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const { addToast } = useToast();

  useEffect(() => {
    if (location.state?.searchQuery !== undefined) {
      setSearchTerm(location.state.searchQuery);
    }
  }, [location.state?.searchQuery]);

  useEffect(() => {
    fetchEvents();
    fetchMyRegistrations();
  }, []);

  const fetchEvents = async () => {
    setLoadError(false);
    try {
      const res = await api.get('/events');
      setEvents(res.data);
    } catch (err) {
      setLoadError(true);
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

  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      setNow(Date.now());
    }, 10000);
    return () => clearInterval(timer);
  }, []);
  const closedReason = event => {
    if (event && Date.parse(event.dateTime) <= now) return 'Registration closed';
    return event?.isFull ? 'Event full' : '';
  };
  const closed = closedReason(selectedEvent);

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
    setFieldErrors({});
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const paymentFile = selectedEvent.isPaid ? e.target.paymentScreenshot?.files?.[0] : null;
    if (paymentFile && paymentFile.size > MAX_UPLOAD_BYTES) {
      addToast('Payment proof image exceeds the 5 MB file size limit.', 'error');
      return;
    }

    if (selectedEvent.formId) {
      const check = validateDynamicForm(selectedEvent.formId, answers);
      if (!check.valid) {
        setFieldErrors(check.errors);
        addToast(check.firstMessage, 'error');
        return;
      }
    }
    setFieldErrors({});
    setSubmitting(true);

    try {
      const formData = buildDynamicFormData({
        answers,
        contextType: 'Event',
        contextId: selectedEvent._id,
        formId: selectedEvent.formId?._id || selectedEvent.formId,
        paymentScreenshotFile: paymentFile,
      });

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
      if (['EVENT_FULL', 'EVENT_CLOSED'].includes(err.response?.data?.error?.code)) {
        setIsRegistering(false);
        setSelectedEvent(null);
        fetchEvents();
      }
      addToast(err.response?.data?.error?.message || 'Failed to register', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="student-collection">
      <StudentPageHeader
        title={<>Discover <em>Events</em></>}
        subtitle="Explore and register for events across campus."
        action={
          <CollectionSearch placeholder="Search events by title or keywords..." value={searchTerm} onChange={setSearchTerm}>
            <select aria-label="Entry type" value={entryFilter} onChange={e => setEntryFilter(e.target.value)}>
              <option value="All">All Entry Types</option>
              <option value="Free">Free Events</option>
              <option value="Paid">Paid Events</option>
            </select>
          </CollectionSearch>
        }
      />

      {loadError && !loading && (
        <div className="workspace-panel workspace-empty" role="alert" style={{ marginBottom: '20px' }}>
          <p>Unable to load events right now.</p>
          <button type="button" className="host-modal__btn host-modal__btn--primary" onClick={() => { setLoading(true); fetchEvents(); fetchMyRegistrations(); }}>
            Retry
          </button>
        </div>
      )}

      <Collection loading={loading} label="Loading events" empty="No events found matching your search and filters.">
        {filteredEvents.map(event => (
          <article key={event._id} className="collection-card">
            <EventCover event={event} />
            <div className="collection-content">
              <div className="collection-byline">
                <ClubMark club={event.clubId} fallback="EV" />
                {event.clubId?.name || 'Organizer'}
              </div>
              <h2>{event.title}</h2>
              <div className="collection-meta">
                {event.dateTime && (
                  <span><Clock size={15} />{new Date(event.dateTime).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</span>
                )}
                <span><MapPin size={15} />{event.location || 'TBA'}</span>
              </div>
              {event.description && <p className="collection-copy">{event.description}</p>}
              <footer className="collection-footer">
                <span className="collection-label">
                  {event.isPaid ? (event.fee ? `Paid · ₹${event.fee}` : 'Paid Entry') : 'Free'}
                </span>
                <CollectionAction done={registeredEvents[event._id]} completedLabel="Registered"
                  onClick={() => setSelectedEvent(event)}>
                  {closedReason(event) ? 'View details' : 'Explore & Register'}
                </CollectionAction>
              </footer>
            </div>
          </article>
        ))}
      </Collection>

      {/* Detail/Registration Modal */}
      {selectedEvent && (
        <div className="host-modal__overlay" style={{ backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)', background: 'var(--scrim)' }} onClick={() => { setSelectedEvent(null); setIsRegistering(false); }}>
          <div className="host-modal" role="dialog" aria-modal="true" aria-label={selectedEvent.title} style={{ maxWidth: '560px', padding: 0, overflowY: 'auto', maxHeight: '90dvh', display: 'flex', flexDirection: 'column' }} onClick={e => e.stopPropagation()}>
            {/* Modal Header Surface */}
            <div style={{ minHeight: '140px', background: 'var(--hero-gradient)', borderBottom: '1px solid var(--border)', position: 'relative', padding: '48px 24px 22px', display: 'flex', alignItems: 'flex-end' }}>
              <button aria-label="Close event" onClick={() => { setSelectedEvent(null); setIsRegistering(false); }} style={{ position: 'absolute', top: '16px', right: '16px', width: '32px', height: '32px', borderRadius: 'var(--radius-full)', background: 'var(--card-2)', border: '1px solid var(--border-strong)', color: 'var(--ink)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <X size={18} />
              </button>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'var(--card-2)', border: '1px solid var(--border-strong)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-heading)', fontSize: '18px', fontWeight: 700, color: 'var(--ink)' }}>
                  {selectedEvent.clubId?.name?.substring(0, 2).toUpperCase() || 'EV'}
                </div>
                <div>
                  <span style={{ fontFamily: 'var(--font-label)', fontSize: '11px', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--text)', background: 'var(--card-3)', border: '1px solid var(--border-strong)', padding: '3px 10px', borderRadius: 'var(--radius-full)' }}>
                    {selectedEvent.clubId?.name || 'Category'}
                  </span>
                  <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.35rem', fontWeight: 700, color: 'var(--ink)', marginTop: '6px' }}>{selectedEvent.title}</h2>
                </div>
              </div>
            </div>

            <div style={{ padding: '24px' }}>
              {!isRegistering ? (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px', paddingBottom: '16px', borderBottom: '1px solid var(--border)' }}>
                    <div>
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>Entry Fee</span>
                      <div style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--ink)' }}>{selectedEvent.isPaid ? 'Paid' : 'FREE'}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>Organized By</span>
                      <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text)' }}>{selectedEvent.clubId?.name || 'University Partner'}</div>
                    </div>
                  </div>

                  <div style={{ marginBottom: '20px' }}>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', display: 'block', marginBottom: '8px' }}>Event Description</span>
                    <p style={{ fontSize: '15px', color: 'var(--text)', lineHeight: 1.6 }}>{selectedEvent.description}</p>
                  </div>

                  <div style={{ display: 'flex', gap: '24px', marginBottom: '28px', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-muted)' }}>
                      <CalendarIcon size={16} style={{ color: 'var(--accent)' }} />
                      <span style={{ fontSize: '13px', color: 'var(--text)' }}>{new Date(selectedEvent.dateTime).toLocaleString()}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-muted)' }}>
                      <MapPin size={16} style={{ color: 'var(--accent)' }} />
                      <span style={{ fontSize: '13px', color: 'var(--text)' }}>{selectedEvent.location || 'TBA'}</span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '12px' }}>
                    <button className="host-modal__btn host-modal__btn--secondary" style={{ flex: 1 }} onClick={() => setSelectedEvent(null)}>Close</button>
                    <button className="host-modal__btn host-modal__btn--primary" style={{ flex: 1 }} disabled={!!closed} onClick={() => handleOpenRegistration(selectedEvent)}>{closed || 'Proceed to Register'}</button>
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
                      <div className="card-2">
                        <h4 style={{ fontSize: '14px', marginBottom: '8px', color: 'var(--ink)' }}>Payment Required: ₹{selectedEvent.fee}</h4>
                        <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '16px' }}>Please complete the payment and upload a screenshot of the transaction as proof.</p>
                        <div className="host-modal__field" style={{ marginBottom: 0 }}>
                          <label className="host-modal__label" htmlFor="payment-proof">Payment Proof (Screenshot)</label>
                          <input
                            type="file"
                            id="payment-proof" name="paymentScreenshot"
                            className="host-modal__input"
                            accept="image/jpeg, image/png, image/jpg"
                            required
                          />
                        </div>
                      </div>
                    </div>
                  )}
                  {selectedEvent.formId ? (
                    <DynamicFormFiller form={selectedEvent.formId} answers={answers} setAnswers={setAnswers} fieldErrors={fieldErrors} />
                  ) : (
                    <div className="host-modal__field" style={{ marginBottom: '24px' }}>
                      <p style={{ color: 'var(--text-secondary)' }}>No dynamic form attached to this event. You can proceed to register.</p>
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: '12px' }}>
                    <button type="button" className="host-modal__btn host-modal__btn--secondary" style={{ flex: 1 }} onClick={() => setIsRegistering(false)}>Back</button>
                    <button type="submit" className="host-modal__btn host-modal__btn--primary" style={{ flex: 1 }} disabled={submitting || !!closed}>
                      {submitting ? (
                        <LatticeLoader status="working" label="Registering" pattern="orbit" grid={3} shape="round" cellSize={4} gap={2} fontSize={13} step={90} idleOpacity={0.15} showTimer={false} color="currentColor" />
                      ) : closed || 'Confirm Registration'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default StudentDiscover;
