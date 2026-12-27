import { useState, useRef, useEffect } from 'react';
import { Bell, Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { MenuIcon } from './PortalIcons';
import HeaderSearch from './HeaderSearch';
import { useSidebar } from '../context/SidebarContext';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { assetUrl } from '../data/studentDashboard';
import { formatYmdLabel, toLocalYmd } from '../utils/formatters';
import api from '../api/axios';

function StudentTopBar() {
  const { isCollapsed, toggleSidebar } = useSidebar();
  const navigate = useNavigate();
  const [showNotifs, setShowNotifs] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);
  const [selectedDate, setSelectedDate] = useState(null);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const { user } = useAuth();

  const [notifications, setNotifications] = useState([]);
  const [studentRegisteredEvents, setStudentRegisteredEvents] = useState([]);
  const [searchItems, setSearchItems] = useState([]);

  useEffect(() => {
    let notifInterval;
    let active = true;
    if (user?.id) {
      const fetchNotifs = () => {
        if (typeof document !== 'undefined' && document.hidden) return;
        api.get('/notifications/me').then(res => setNotifications(res.data)).catch(console.error);
      };

      fetchNotifs();
      notifInterval = setInterval(fetchNotifs, 10000);

      api.get('/events/registrations/student/me').then(res => {
        if (!active) return;
        const events = res.data.map(reg => ({
          id: reg._id,
          title: reg.eventId?.title,
          date: toLocalYmd(reg.eventId?.dateTime),
          time: reg.eventId?.dateTime ? new Date(reg.eventId.dateTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'TBD',
          location: reg.eventId?.location
        })).filter(e => e.date);
        setStudentRegisteredEvents(events);
      }).catch(console.error);

      Promise.all([
        api.get('/events').catch(() => ({ data: [] })),
        api.get('/clubs').catch(() => ({ data: [] })),
      ]).then(([eventsRes, clubsRes]) => {
        if (!active) return;
        const items = [];
        (Array.isArray(eventsRes.data) ? eventsRes.data : []).forEach(ev => {
          items.push({
            id: ev._id,
            category: 'Event',
            title: ev.title,
            subtitle: [ev.clubId?.name, ev.location].filter(Boolean).join(' · '),
            keywords: ev.description || '',
            to: '/student/discover',
            state: { searchQuery: ev.title },
          });
        });
        (Array.isArray(clubsRes.data) ? clubsRes.data : []).forEach(club => {
          items.push({
            id: club._id,
            category: 'Club',
            title: club.name,
            subtitle: (club.categories || []).join(', ') || 'Campus Club',
            keywords: club.hostId?.name || '',
            to: '/student/clubs',
            state: { searchQuery: club.name },
          });
          if (club.hostId?.name) {
            items.push({
              id: `org-${club._id}`,
              category: 'Organizer',
              title: club.hostId.name,
              subtitle: club.name,
              to: '/student/clubs',
              state: { searchQuery: club.hostId.name },
            });
          }
        });
        setSearchItems(items);
      }).catch(console.error);
    }
    return () => {
      active = false;
      if (notifInterval) clearInterval(notifInterval);
    };
  }, [user]);

  const markAsRead = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`);
      setNotifications(prev => prev.map(n => n._id === id ? { ...n, read: true } : n));
    } catch (err) {
      console.error(err);
    }
  };

  const notifRef = useRef(null);
  const calendarRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setShowNotifs(false);
      }
      if (calendarRef.current && !calendarRef.current.contains(event.target)) {
        setShowCalendar(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <header className={`host-topbar ${isCollapsed ? 'host-topbar--collapsed' : ''}`}>
      <button
        type="button"
        className="host-topbar__mobile-menu"
        onClick={toggleSidebar}
        aria-label="Toggle navigation menu"
        aria-expanded={!isCollapsed}
        aria-controls="portal-sidebar"
      >
        <MenuIcon />
      </button>

      <span className="campus-brand">Clubora<span className="campus-perch" /></span>
      <HeaderSearch
        placeholder="Search events, clubs, or organizers..."
        items={searchItems}
        onSelect={item => navigate(item.to, { state: item.state })}
        emptyText="No matching events, clubs, or organizers."
      />

      <div className="host-topbar__actions">
        <div style={{ position: 'relative' }} ref={calendarRef}>
          <button
            className="host-topbar__icon-btn"
            aria-label="Calendar"
            onClick={() => setShowCalendar(!showCalendar)}
          >
            <Calendar size={20} strokeWidth={1.8} />
          </button>

          {showCalendar && (
            <div className="host-topbar__dropdown host-topbar__dropdown--calendar card-1" style={{
              position: 'absolute', top: '100%', right: 0, marginTop: '8px', width: '320px',
              background: 'var(--card-1)', border: '1px solid var(--border)', borderRadius: '16px',
              boxShadow: 'var(--shadow-outer)', zIndex: 100, overflow: 'hidden',
              padding: '24px'
            }}>
              <div className="host-calendar" style={{ padding: 0, border: 'none', background: 'transparent', boxShadow: 'none', animation: 'none' }}>
                <div className="host-calendar__header" style={{ marginBottom: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <button
                    onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1))}
                    style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <h3 className="host-calendar__month" style={{ fontSize: 'var(--font-sm)', margin: 0 }}>
                    {currentMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}
                  </h3>
                  <button
                    onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1))}
                    style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
                <div className="host-calendar__weekdays" style={{ gap: '2px', marginBottom: '4px' }}>
                  <span>Su</span><span>Mo</span><span>Tu</span><span>We</span><span>Th</span><span>Fr</span><span>Sa</span>
                </div>
                <div className="host-calendar__grid" style={{ gap: '2px' }}>
                  {Array.from({ length: new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1).getDay() }).map((_, i) => (
                    <div key={`empty-${i}`} className="host-calendar__day host-calendar__day--empty" style={{ padding: '2px', minHeight: '30px' }}></div>
                  ))}
                  {Array.from({ length: new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0).getDate() }).map((_, i) => {
                    const day = i + 1;
                    const dateStr = `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                    const dayEvents = studentRegisteredEvents.filter(e => e.date === dateStr);
                    const isSelected = selectedDate === dateStr;
                    return (
                      <button
                        type="button"
                        key={day}
                        disabled={dayEvents.length === 0}
                        aria-pressed={dayEvents.length > 0 ? isSelected : undefined}
                        aria-label={dayEvents.length > 0 ? `${formatYmdLabel(dateStr)}: ${dayEvents.map(e => e.title).join(', ')}` : `Day ${day}`}
                        className="host-calendar__day"
                        style={{
                          padding: '4px', minHeight: '30px', justifyContent: 'center', alignItems: 'center', cursor: dayEvents.length > 0 ? 'pointer' : 'default',
                          border: dayEvents.length > 0 ? '1px solid var(--border-strong)' : '1px solid transparent',
                          borderRadius: dayEvents.length > 0 ? '50%' : '8px',
                          background: isSelected ? 'var(--accent-gradient)' : 'transparent',
                          color: isSelected ? 'var(--on-accent)' : 'var(--text)',
                          opacity: 1
                        }}
                        title={dayEvents.map(e => e.title).join(', ')}
                        onClick={() => {
                          if (dayEvents.length > 0) {
                            setSelectedDate(isSelected ? null : dateStr);
                          }
                        }}
                      >
                        <span className="host-calendar__date" style={{ fontSize: '12px', color: isSelected ? 'var(--on-accent)' : 'var(--text)', fontWeight: isSelected ? 700 : 500 }}>{day}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              {selectedDate && (
                <div style={{ marginTop: '12px', borderTop: '1px solid var(--border)', paddingTop: '12px' }}>
                  <h4 style={{ fontSize: 'var(--font-xs)', color: 'var(--text-secondary)', marginBottom: '8px', textTransform: 'uppercase' }}>
                    {`Events on ${formatYmdLabel(selectedDate)}`}
                  </h4>
                  <div style={{ maxHeight: '120px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {(() => {
                      const displayEvents = studentRegisteredEvents.filter(e => e.date === selectedDate);
                      if (displayEvents.length === 0) {
                        return <div style={{ fontSize: 'var(--font-sm)', color: 'var(--text-tertiary)' }}>No events scheduled.</div>;
                      }
                      return displayEvents.map(evt => (
                        <div key={evt.id} style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                          <span style={{ fontSize: 'var(--font-sm)', fontWeight: 600, color: 'var(--text)' }}>{evt.title}</span>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{evt.time}{evt.location ? ` • ${evt.location}` : ''}</span>
                        </div>
                      ));
                    })()}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div style={{ position: 'relative' }} ref={notifRef}>
          <button
            className="host-topbar__icon-btn host-topbar__icon-btn--bell"
            aria-label="Notifications"
            id="notifications-btn"
            onClick={() => setShowNotifs(!showNotifs)}
          >
            <Bell size={20} strokeWidth={1.8} />
            {unreadCount > 0 && <span className="host-topbar__notification-dot" />}
          </button>

          {showNotifs && (
            <div className="host-topbar__dropdown host-topbar__dropdown--notifs card-1" style={{
              position: 'absolute', top: '100%', right: 0, marginTop: '8px', width: '320px',
              background: 'var(--card-1)', border: '1px solid var(--border)', borderRadius: '16px',
              boxShadow: 'var(--shadow-outer)', zIndex: 100, overflow: 'hidden', padding: 0
            }}>
              <div style={{ padding: '16px', borderBottom: '1px solid var(--border)', background: 'var(--card-2)', fontWeight: 600, fontSize: 'var(--font-sm)', color: 'var(--ink)' }}>
                Notifications
              </div>
              <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                {notifications.map(n => (
                  <button type="button" key={n._id} onClick={() => {
                    if (!n.read) markAsRead(n._id);
                    if (n.link) {
                      navigate(n.link === '/student/events' ? '/student/discover' : n.link);
                      setShowNotifs(false);
                    }
                  }} style={{ width: '100%', textAlign: 'left', display: 'block', border: 'none', borderBottom: '1px solid var(--border)', padding: '12px 16px', background: n.read ? 'transparent' : 'var(--card-2)', cursor: 'pointer' }}>
                    <div style={{ fontSize: 'var(--font-sm)', color: 'var(--text)', marginBottom: '4px' }}>{n.text}</div>
                    <div style={{ fontSize: 'var(--font-xs)', color: 'var(--text-muted)' }}>{new Date(n.createdAt).toLocaleString()}</div>
                  </button>
                ))}
                {notifications.length === 0 && <div style={{ padding: '16px', textAlign: 'center', color: 'var(--text-muted)' }}>No notifications</div>}
              </div>
            </div>
          )}
        </div>

        <button
          className="host-topbar__user"
          onClick={() => navigate('/student/settings')}
          style={{ cursor: 'pointer', background: 'var(--card-2)' }}
          aria-label="Go to settings"
        >
          <div className="host-topbar__avatar" style={{ padding: 0, overflow: 'hidden' }}>
            {user?.profilePic ? (
              <img src={assetUrl(user.profilePic)} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              user?.name ? user.name.substring(0, 2).toUpperCase() : 'ST'
            )}
          </div>
          <div className="host-topbar__user-info" style={{ textAlign: 'left' }}>
            <span className="host-topbar__user-name">{user?.name || 'Student'}</span>
            <span className="host-topbar__user-role">Student</span>
          </div>
        </button>
      </div >
    </header >
  );
}

export default StudentTopBar;
