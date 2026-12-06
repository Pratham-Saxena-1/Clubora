import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { CalendarCheck, UserCheck, Send, QrCode, Award, Download, ArrowRight, Telescope, Building2, Trash2 } from 'lucide-react';
import StudentPageHeader from '../components/StudentPageHeader';
import LatticeLoader from '../components/LatticeLoader';
import InteractiveGreetingEmblem from '../components/InteractiveGreetingEmblem';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';

function StudentDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToast } = useToast();

  const [registrations, setRegistrations] = useState([]);
  const [applications, setApplications] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [removingCertId, setRemovingCertId] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [regsRes, appsRes, certsRes] = await Promise.all([
          api.get('/events/registrations/student/me'),
          api.get(`/applications/student/${user.id}`),
          api.get('/certificates/student/me').catch(() => ({ data: [] }))
        ]);
        setRegistrations(regsRes.data);
        setApplications(appsRes.data);
        setCertificates(certsRes.data || []);
      } catch (err) {
        console.error('Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };

    if (user?.id) {
      fetchData();
    }
  }, [user]);

  const handleViewAllEvents = () => {
    navigate('/student/discover');
  };

  const handleRemoveCertificate = async (cert) => {
    if (!window.confirm(`Are you sure you want to remove "${cert.title}" from your earned certificates?`)) {
      return;
    }
    setRemovingCertId(cert._id);
    try {
      await api.delete(`/certificates/student/${cert._id}`);
      setRegistrations(prev =>
        prev.map(r => {
          const matchesReg = r._id === cert._id;
          const matchesEvent = cert.eventId && r.eventId && (r.eventId._id || r.eventId).toString() === cert.eventId.toString();
          return (matchesReg || matchesEvent) ? { ...r, certificate: null } : r;
        })
      );
      setCertificates(prev =>
        prev.filter(c => {
          const matchesDoc = c._id === cert._id || (cert.certDocId && c._id === cert.certDocId);
          const matchesEvent = cert.eventId && c.eventId && (c.eventId._id || c.eventId).toString() === cert.eventId.toString();
          return !matchesDoc && !matchesEvent;
        })
      );
      addToast('Certificate removed from earned certificates', 'success');
    } catch (err) {
      addToast(err.response?.data?.error?.message || 'Failed to remove certificate', 'error');
    } finally {
      setRemovingCertId(null);
    }
  };

  const attendedEventsCount = registrations.filter(r => r.attended).length;
  const pendingAppsCount = applications.filter(a => a.status === 'Pending').length;

  const earnedCertificates = useMemo(() => {
    const list = [];
    const seenCerts = new Set();

    // From registrations
    for (const reg of registrations) {
      if (reg.certificate) {
        const key = reg.eventId?._id ? reg.eventId._id.toString() : reg._id;
        seenCerts.add(key);
        list.push({
          _id: reg._id,
          eventId: reg.eventId?._id,
          title: reg.eventId?.title || 'Unknown Event',
          clubName: reg.eventId?.clubId?.name || 'Campus Club',
          date: reg.updatedAt || new Date(),
          certificate: reg.certificate,
          certDocId: null
        });
      }
    }

    // From Certificate collection (if any not already in list)
    for (const cert of certificates) {
      const key = cert.eventId?._id ? cert.eventId._id.toString() : (cert.eventId ? cert.eventId.toString() : cert._id);
      if (seenCerts.has(key)) continue;
      list.push({
        _id: cert._id,
        eventId: cert.eventId?._id || cert.eventId,
        title: cert.title || cert.eventId?.title || 'Certificate of Participation',
        clubName: cert.clubId?.name || 'Campus Club',
        date: cert.issueDate || cert.createdAt || new Date(),
        certificate: cert.fileUrl,
        certDocId: cert._id
      });
    }

    return list;
  }, [registrations, certificates]);

  const certificatesCount = earnedCertificates.length;

  const upcomingEvents = registrations
    .filter(r => r.eventId && new Date(r.eventId.dateTime) >= new Date())
    .sort((a, b) => new Date(a.eventId.dateTime) - new Date(b.eventId.dateTime));

  if (loading) {
    return (
      <div className="host-dashboard" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', background: 'var(--bg-primary)' }}>
        <LatticeLoader
          status="working"
          label="Loading"
          doneLabel="Done in"
          errorLabel="Failed after"
          pattern="orbit"
          grid={3}
          shape="round"
          doneColor="var(--success)"
          errorColor="var(--danger)"
          cellSize={6}
          gap={2}
          fontSize={14}
          step={90}
          idleOpacity={0.15}
          glow={false}
          glowColor=""
          showTimer
          color="var(--gold)"
        />
      </div>
    );
  }

  // Animation delay utility
  const stagger = (idx) => ({ animation: `fadeInUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) ${idx * 0.1}s forwards`, opacity: 0, transform: 'translateY(20px)' });

  return (
    <div className="student-dashboard" style={{ position: 'relative', overflow: 'hidden' }}>



      <StudentPageHeader
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span>Welcome back, <em>{user?.name?.split(' ')[0] || 'Student'}</em></span>
            <InteractiveGreetingEmblem />
          </div>
        }
        subtitle="Here is an overview of your campus activities, event registrations, and club engagements."
      />

      {/* Stats Row */}
        <div className="student-dashboard__stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: '16px', marginBottom: '32px' }}>

          {/* Stat 1 */}
          <div className="glass-card stat-card hover-lift" style={{ ...stagger(1) }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
              <span style={{ fontSize: '9px', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '1px' }}>Registered Events</span>
              <div className="stat-icon-wrapper primary-glow">
                <CalendarCheck size={14} strokeWidth={2.5} />
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8px' }}>
              <span className="text-gradient" style={{ fontSize: '1.8rem', fontWeight: 800, lineHeight: 1 }}>{String(registrations.length).padStart(2, '0')}</span>
            </div>
          </div>

          {/* Stat 2 */}
          <div className="glass-card stat-card hover-lift" style={{ ...stagger(2) }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
              <span style={{ fontSize: '9px', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '1px' }}>Events Attended</span>
              <div className="stat-icon-wrapper primary-glow">
                <UserCheck size={14} strokeWidth={2.5} />
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8px' }}>
              <span className="text-gradient" style={{ fontSize: '1.8rem', fontWeight: 800, lineHeight: 1 }}>{String(attendedEventsCount).padStart(2, '0')}</span>
            </div>
          </div>

          {/* Stat 3 */}
          <div className="glass-card stat-card hover-lift" style={{ ...stagger(3) }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
              <span style={{ fontSize: '9px', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '1px' }}>Certificates</span>
              <div className="stat-icon-wrapper primary-glow">
                <Award size={14} strokeWidth={2.5} />
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8px' }}>
              <span className="text-gradient" style={{ fontSize: '1.8rem', fontWeight: 800, lineHeight: 1 }}>{String(certificatesCount).padStart(2, '0')}</span>
              <span className="badge-glass badge-gold" style={{ marginBottom: '4px', fontSize: '9px', padding: '3px 6px' }}>Claimed</span>
            </div>
          </div>

          {/* Stat 4 */}
          <div className="glass-card stat-card hover-lift" style={{ ...stagger(4) }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
              <span style={{ fontSize: '9px', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '1px' }}>Applications</span>
              <div className="stat-icon-wrapper primary-glow">
                <Send size={14} strokeWidth={2.5} />
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8px' }}>
              <span className="text-gradient" style={{ fontSize: '1.8rem', fontWeight: 800, lineHeight: 1 }}>{String(applications.length).padStart(2, '0')}</span>
              <span className="badge-glass badge-warning" style={{ marginBottom: '4px', fontSize: '9px', padding: '3px 6px' }}>{pendingAppsCount} Pending</span>
            </div>
          </div>
        </div>

        {/* Main Grid: 2 Columns */}
          <div className="student-dashboard__main-grid">

            {/* Left Column: Upcoming Events & Certificates */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '32px', minWidth: 0 }}>

                {/* Upcoming Events Section */}
                <section style={{ ...stagger(5) }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginBottom: '20px' }}>
                      <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>Upcoming Registered Events</h2>
                      <button onClick={handleViewAllEvents} className="btn-text-glow">
                        Browse More Events <ArrowRight size={14} />
                      </button>
                    </div>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 240px), 1fr))', gap: '20px' }}>
                        {upcomingEvents.length === 0 ? (
                          <div className="empty-state-card glass-card hover-lift" onClick={handleViewAllEvents} style={{ gridColumn: '1 / -1', cursor: 'pointer' }}>
                            <div className="empty-icon-ring">
                              <Telescope size={32} style={{ color: 'var(--primary)' }} />
                            </div>
                            <h3 style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px' }}>Your calendar is wide open!</h3>
                            <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '24px', maxWidth: '400px', margin: '0 auto 24px auto' }}>
                              You haven't registered for any upcoming events yet. Discover what's happening on campus and join the fun.
                            </p>
                            <div className="btn-primary-glow">Discover Events</div>
                          </div>
                        ) : upcomingEvents.slice(0, 4).map((reg) => {
                          const event = reg.eventId;
                          if (!event) return null;

                          return (
                            <div key={reg._id} className="event-glass-card hover-lift">
                              <div className="event-card-header">
                                <div className="event-avatar">
                                  {event.title ? event.title.substring(0, 2).toUpperCase() : 'EV'}
                                </div>
                                <div className="event-date-pill">
                                  <CalendarCheck size={12} />
                                  {new Date(event.dateTime).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                                </div>
                              </div>
                              <div style={{ flex: 1, marginTop: '20px', marginBottom: '24px' }}>
                                <h4 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px', lineHeight: 1.3 }}>{event.title}</h4>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: 'var(--text-tertiary)' }}>
                                  <Building2 size={14} />
                                  <span>{event.clubId?.name || 'Campus Event'}</span>
                                </div>
                              </div>
                              {reg.qrTicket ? (
                                <a href={reg.qrTicket.startsWith('data:') ? reg.qrTicket : `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}${reg.qrTicket}`} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none' }}>
                                  <button className="btn-ticket-active">
                                    <QrCode size={16} /> View QR Ticket
                                  </button>
                                </a>
                              ) : (
                                <button className="btn-ticket-pending" disabled>
                                  QR Pending
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </section>

                    {/* Certificates Panel */}
                    {
                      earnedCertificates.length > 0 && (
                        <section style={{ ...stagger(6) }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
                            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>Earned Certificates</h2>
                            <span className="badge-glass badge-gold" style={{ fontSize: '10px' }}>{certificatesCount} Total</span>
                          </div>
                          <div style={{ display: 'flex', gap: '16px', overflowX: 'auto', paddingBottom: '12px' }} className="hide-scrollbar">
                            {earnedCertificates.map(cert => (
                              <div key={cert._id} className="cert-glass-card hover-lift">
                                <div className="cert-bg-pattern"></div>
                                <div style={{ position: 'relative', zIndex: 1 }}>
                                  <div className="cert-icon-wrapper">
                                    <Award size={20} />
                                  </div>
                                  <h4 className="cert-title">{cert.title}</h4>
                                  <span className="cert-subtitle">{cert.clubName}</span>
                                </div>
                                <div className="cert-footer">
                                  <span className="cert-date">{new Date(cert.date).toLocaleDateString()}</span>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    {cert.certificate && (
                                      <a href={cert.certificate.startsWith('http') ? cert.certificate : `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}${cert.certificate}`} target="_blank" rel="noopener noreferrer" className="cert-download-btn" title="View / Download PDF">
                                        <Download size={14} />
                                      </a>
                                    )}
                                    <button
                                      type="button"
                                      className="cert-remove-btn"
                                      title="Remove Certificate"
                                      aria-label={`Remove ${cert.title}`}
                                      onClick={() => handleRemoveCertificate(cert)}
                                      disabled={removingCertId === cert._id}
                                    >
                                      <Trash2 size={14} />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </section>
                      )}

                  </div>

                  {/* Right Column: Applications */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>

                    <section style={{ ...stagger(7) }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
                        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>My Applications</h2>
                      </div>

                      {applications.length === 0 ? (
                        <div className="glass-card" style={{ padding: '40px 24px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                          <Send size={24} style={{ color: 'var(--text-tertiary)', marginBottom: '16px' }} />
                          <span style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>No pending applications.</span>
                        </div>
                      ) : (
                        <div className="glass-card" style={{ padding: '0' }}>
                          {applications.map((app, idx) => {
                            const isAccepted = ['Accepted', 'Hired'].includes(app.status);
                            const isRejected = ['Rejected', 'Declined'].includes(app.status);

                            return (
                              <div key={app._id} className="app-list-item" style={{ borderBottom: idx !== applications.length - 1 ? '1px solid var(--line)' : 'none' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                                  <div className="app-avatar">
                                    {app.recruitmentId?.clubId?.name ? app.recruitmentId.clubId.name.substring(0, 2).toUpperCase() : 'CL'}
                                  </div>
                                  <div>
                                    <h4 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '4px' }}>{app.recruitmentId?.clubId?.name || 'Unknown Club'}</h4>
                                    <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{app.recruitmentId?.title || 'Unknown Role'}</span>
                                  </div>
                                </div>
                                <div className={`status-pill ${isAccepted ? 'status-success' : isRejected ? 'status-danger' : 'status-pending'}`}>
                                  {app.status}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </section>

                  </div>
              </div>

              <style>{`
        /* Global & Animations */
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        
        .hover-lift {
          transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
        }
        .hover-lift:hover {
          transform: translateY(-6px);
        }
        
        .hide-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .hide-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }

        /* Glass Cards */
        .glass-card {
          background: var(--surface);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          border: 1px solid var(--line);
          border-radius: 20px;
          box-shadow: none;
        }
        
        .glass-card:hover {
          background: var(--surface-2);
          border-color: var(--gold);
          box-shadow: none;
        }

        /* Stats Component */
        .stat-card {
          padding: 12px 16px;
          display: flex;
          flex-direction: column;
        }
        
        .stat-icon-wrapper {
          width: 28px;
          height: 28px;
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--gold);
        }
        
        .primary-glow {
          background: var(--surface-2);
          border: 1px solid var(--gold);
          box-shadow: none;
        }

        .text-gradient {
          color: var(--gold);
        }

        /* Badges */
        .badge-glass {
          padding: 4px 10px;
          border-radius: 12px;
          font-family: var(--font-label);
          font-size: 11px;
          font-weight: 500;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          border: 1px solid transparent;
        }
        .badge-blue { background: var(--gold-soft); color: var(--gold); border-color: var(--line); }
        .badge-gold { background: var(--surface-2); color: var(--gold); border-color: var(--gold); }
        .badge-warning { background: var(--warning-soft); color: var(--warning); border-color: var(--warning); }

        /* Empty State */
        .empty-state-card {
          padding: 48px 32px;
          text-align: center;
          border: 1px dashed var(--line);
          display: flex;
          flex-direction: column;
          align-items: center;
        }
        .empty-icon-ring {
          width: 80px;
          height: 80px;
          border-radius: 50%;
          background: var(--surface-2);
          border: 1px solid var(--line);
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 24px;
          box-shadow: none;
        }

        /* Buttons */
        .btn-text-glow {
          background: transparent;
          border: none;
          color: var(--gold);
          font-family: var(--font-label);
          font-size: 11px;
          font-weight: 500;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 6px;
          transition: color 500ms ease;
        }
        .btn-text-glow:hover {
          color: var(--heading);
          text-shadow: none;
        }

        .btn-primary-glow {
          position: relative;
          overflow: hidden;
          padding: 10px 20px;
          background: var(--btn-primary-bg);
          color: var(--gold);
          font-family: var(--font-label);
          font-weight: 500;
          font-size: 11px;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          border-radius: 12px;
          border: 1px solid var(--gold);
          box-shadow: var(--btn-inset);
          transition: all 280ms cubic-bezier(0.22, 1, 0.36, 1);
        }
        .btn-primary-glow::before {
          content: '';
          position: absolute;
          top: 0;
          left: -120%;
          width: 60%;
          height: 100%;
          background: var(--btn-shimmer);
          transform: skewX(-22deg);
          transition: left 620ms cubic-bezier(0.22, 1, 0.36, 1);
          pointer-events: none;
        }
        .btn-primary-glow:hover::before {
          left: 140%;
        }
        .btn-primary-glow:hover {
          background: var(--gold);
          color: var(--bg);
          border-color: var(--gold);
          box-shadow: var(--btn-glow);
          transform: translateY(-2px);
        }
        .btn-primary-glow:active {
          transform: translateY(0) scale(0.97);
        }

        /* Event Cards */
        .event-glass-card {
          aspect-ratio: 1 / 1;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          padding: 24px;
          background: var(--surface);
          backdrop-filter: blur(10px);
          border: 1px solid var(--line);
          border-radius: 20px;
          position: relative;
          overflow: hidden;
        }
        .event-glass-card::before {
          display: none;
        }
        .event-glass-card:hover {
          border-color: var(--gold);
          box-shadow: none;
        }
        .event-card-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
        }
        .event-avatar {
          width: 52px;
          height: 52px;
          border-radius: 16px;
          background: var(--surface-2);
          border: 1px solid var(--gold);
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: var(--font-heading);
          font-size: 18px;
          font-weight: 500;
          color: var(--gold);
        }
        .event-date-pill {
          display: flex;
          align-items: center;
          gap: 6px;
          background: var(--bg);
          padding: 6px 12px;
          border-radius: 20px;
          font-family: var(--font-label);
          font-size: 11px;
          font-weight: 500;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: var(--text);
          border: 1px solid var(--line);
        }
        .btn-ticket-active {
          position: relative;
          overflow: hidden;
          width: 100%;
          padding: 10px 12px;
          font-family: var(--font-label);
          font-size: 11px;
          font-weight: 500;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          color: var(--gold);
          background: var(--btn-primary-bg);
          border-radius: 12px;
          border: 1px solid var(--gold);
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          transition: all 280ms cubic-bezier(0.22, 1, 0.36, 1);
          box-shadow: var(--btn-inset);
        }
        .btn-ticket-active::before {
          content: '';
          position: absolute;
          top: 0;
          left: -120%;
          width: 60%;
          height: 100%;
          background: var(--btn-shimmer);
          transform: skewX(-22deg);
          transition: left 620ms cubic-bezier(0.22, 1, 0.36, 1);
          pointer-events: none;
        }
        .btn-ticket-active:hover::before {
          left: 140%;
        }
        .btn-ticket-active:hover {
          background: var(--gold);
          color: var(--bg);
          border-color: var(--gold);
          box-shadow: var(--btn-glow);
          transform: translateY(-1px);
        }
        .btn-ticket-active:active {
          transform: translateY(0) scale(0.97);
        }
        .btn-ticket-pending {
          width: 100%;
          padding: 12px;
          font-family: var(--font-label);
          font-size: 11px;
          font-weight: 500;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          color: var(--muted);
          background: var(--bg);
          border-radius: 12px;
          border: 1px solid var(--line);
          cursor: not-allowed;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
        }

        /* Certificates */
        .cert-glass-card {
          min-width: 280px;
          background: var(--surface);
          backdrop-filter: blur(10px);
          border: 1px solid var(--line);
          border-radius: 20px;
          padding: 24px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          position: relative;
          overflow: hidden;
        }
        .cert-bg-pattern {
          position: absolute;
          top: 0; right: 0; bottom: 0; left: 0;
          background: transparent;
          opacity: 0.3;
          pointer-events: none;
        }
        .cert-glass-card:hover {
          border-color: var(--gold);
          box-shadow: none;
        }
        .cert-icon-wrapper {
          width: 40px;
          height: 40px;
          border-radius: 50%;
          background: var(--surface-2);
          border: 1px solid var(--gold);
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--gold);
          margin-bottom: 16px;
        }
        .cert-title {
          font-family: var(--font-heading);
          font-size: 18px;
          font-weight: 500;
          color: var(--heading);
          margin-bottom: 4px;
        }
        .cert-subtitle {
          font-size: 11px;
          color: var(--text);
        }
        .cert-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-top: 32px;
          position: relative;
          z-index: 1;
        }
        .cert-date {
          font-size: 11px;
          font-weight: 500;
          color: var(--muted);
          letter-spacing: 0.5px;
        }
        .cert-download-btn {
          width: 36px;
          height: 36px;
          border-radius: 10px;
          background: var(--bg);
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--text);
          transition: background-color 500ms ease, color 500ms ease, border-color 500ms ease;
          border: 1px solid var(--line);
        }
        .cert-download-btn:hover {
          background: var(--gold);
          color: var(--bg);
          border-color: var(--gold);
          transform: translateY(-2px) scale(1.06);
          box-shadow: var(--btn-glow);
        }
        .cert-download-btn:active {
          transform: scale(0.94);
        }
        .cert-remove-btn {
          width: 36px;
          height: 36px;
          border-radius: 10px;
          background: var(--bg);
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--text);
          transition: all 240ms cubic-bezier(0.22, 1, 0.36, 1);
          border: 1px solid var(--line);
          cursor: pointer;
        }
        .cert-remove-btn:hover:not(:disabled) {
          background: var(--danger);
          color: var(--bg);
          border-color: var(--danger);
          transform: translateY(-2px) scale(1.06);
          box-shadow: var(--shadow-danger);
        }
        .cert-remove-btn:active:not(:disabled) {
          transform: scale(0.94);
        }
        .cert-remove-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        /* Applications List */
        .app-list-item {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 20px 24px;
          transition: background 0.2s;
        }
        .app-list-item:hover {
          background: var(--surface-2);
        }
        .app-avatar {
          width: 44px;
          height: 44px;
          border-radius: 12px;
          background: var(--bg);
          border: 1px solid var(--line);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 14px;
          font-weight: 600;
          color: var(--text);
        }
        .status-pill {
          padding: 6px 14px;
          border-radius: 20px;
          font-family: var(--font-label);
          font-size: 11px;
          font-weight: 500;
          letter-spacing: 0.08em;
          text-transform: uppercase;
        }
        .status-success { background: var(--success-soft); color: var(--success); border: 1px solid var(--success); }
        .status-danger { background: var(--danger-soft); color: var(--danger); border: 1px solid var(--danger); }
        .status-pending { background: var(--surface-2); color: var(--text); border: 1px solid var(--line); }
      `}</style>
            </div>
            );
}

            export default StudentDashboard;
