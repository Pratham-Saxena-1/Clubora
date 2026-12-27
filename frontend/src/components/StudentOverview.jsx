import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight, Award, CalendarDays, CheckCircle2, CircleAlert, Clock, Download,
  ExternalLink, MapPin, QrCode, Send, Trash2, UserCheck, X, XCircle
} from 'lucide-react';
import { assetUrl, earnedCertificates, scheduleFor } from '../data/studentDashboard';
import { formatInterviewDate, isExternalHttpUrl, isPdfAsset } from '../utils/formatters';
import InteractiveGreetingEmblem from './InteractiveGreetingEmblem';
import CampusScene from './CampusScene';
import './StudentOverview.css';

const longDate = new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
const month = new Intl.DateTimeFormat('en', { month: 'short' });
const time = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });

function Welcome({ name, now }) {
  const firstName = name?.trim().split(/\s+/)[0];
  return (
    <header className="overview-welcome">
      <CampusScene />
      <div className="overview-welcome__date">{longDate.format(now)}</div>
      <h1>Welcome back{firstName && <>, <em>{firstName}</em></>}. <InteractiveGreetingEmblem /></h1>
      <div className="overview-welcome__actions">
        <Link to="/student/discover" className="overview-button">Discover events <ArrowUpRight size={17} /></Link>
        <Link to="/student/clubs" className="overview-link">Explore clubs <ArrowUpRight size={15} /></Link>
      </div>
    </header>
  );
}

function Metrics({ registrations, applications, awards }) {
  const totals = [
    ['Registered events', registrations?.length, CalendarDays],
    ['Events attended', registrations?.filter(reg => reg.attended).length, UserCheck],
    ['Applications', applications?.length, Send],
    ['Certificates', awards, Award]
  ];
  return (
    <dl className="overview-metrics" aria-label="Campus activity totals">
      {totals.map(([label, total, Icon]) => (
        <div key={label}>
          <dt><Icon aria-hidden="true" size={19} strokeWidth={1.6} />{label}</dt>
          <dd>{total == null ? '—' : String(total).padStart(2, '0')}</dd>
        </div>
      ))}
    </dl>
  );
}

function Empty({ title, children, to, action }) {
  return (
    <div className="overview-empty">
      <h3>{title}</h3>
      <p>{children}</p>
      {to && <Link className="overview-link" to={to}>{action} <ArrowUpRight size={15} /></Link>}
    </div>
  );
}

function ExpandableList({ items, render, limit = 3, label }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <>
      <ul>{(expanded ? items : items.slice(0, limit)).map(render)}</ul>
      {items.length > limit && (
        <button className="overview-expand" type="button" aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}>
          {expanded ? 'Show fewer' : `Show all ${items.length} ${label}`}
        </button>
      )}
    </>
  );
}

function Ticket({ registration, onClose }) {
  const ref = useRef(null);
  const [failed, setFailed] = useState(false);
  const { eventId: event, qrTicket, attended, checkInTime } = registration;
  const src = assetUrl(qrTicket);
  const isPdf = isPdfAsset(src);
  const date = new Date(event.dateTime);
  const scannedAt = checkInTime && Number.isFinite(Date.parse(checkInTime))
    ? time.format(new Date(checkInTime))
    : null;

  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog ref={ref} className="overview-ticket" aria-labelledby="ticket-title"
      onCancel={onClose} onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
      <div>
        <button type="button" aria-label="Close ticket" onClick={onClose}><X size={20} /></button>
        <p>Event ticket</p>
        <h2 id="ticket-title">{event.title}</h2>
        <p>{longDate.format(date)} · {time.format(date)}</p>
        {event.location && <p>{event.location}</p>}
        {attended && (
          <p className="overview-ticket__used" role="status">
            <CheckCircle2 size={15} />
            Already scanned{scannedAt ? ` at ${scannedAt}` : ''} — single-use pass redeemed
          </p>
        )}
        {registration.companionQr && (
          <img src={registration.companionQr} alt="Scan this entry code at check-in" />
        )}
        {isPdf ? (
          <iframe src={src} title={`Ticket PDF for ${event.title}`} className="overview-ticket__pdf" />
        ) : failed ? <p role="alert">Ticket preview unavailable.</p> : (
          <img src={src} alt={`QR ticket for ${event.title}`} onError={() => setFailed(true)} />
        )}
        <a href={src} className="overview-link" download={src.startsWith('data:') ? 'ticket' : undefined}
          target="_blank" rel="noopener noreferrer">
          {src.startsWith('data:') ? 'Download ticket' : 'Open original'} <ArrowUpRight size={15} />
        </a>
      </div>
    </dialog>
  );
}

function Schedule({ registrations, now }) {
  const [view, setView] = useState('upcoming');
  const [ticket, setTicket] = useState(null);
  const upcoming = view === 'upcoming';
  const items = scheduleFor(registrations || [], view, now);
  const undated = registrations?.filter(reg => !Number.isFinite(Date.parse(reg.eventId?.dateTime))).length;
  return (
    <section className="overview-panel overview-schedule" aria-labelledby="schedule-heading">
      <header>
        <h2 id="schedule-heading">My schedule</h2>
        <div className="overview-filter" role="group" aria-label="Filter registered events">
          <button type="button" aria-pressed={upcoming} onClick={() => setView('upcoming')}>Upcoming</button>
          <button type="button" aria-pressed={!upcoming} onClick={() => setView('past')}>Past</button>
        </div>
      </header>
      {!registrations ? <Empty title="Schedule unavailable">Your registrations couldn’t be loaded.</Empty>
        : !items.length ? (upcoming ? (
          <Empty title="No upcoming events" to="/student/discover" action="Browse events">
            Your next registration will appear here with its event details and ticket.
          </Empty>
        ) : <Empty title="No past events">Past registrations and attendance will appear here.</Empty>)
          : (
            <ExpandableList key={view} items={items} label="events" limit={4} render={(reg, index) => {
              const event = reg.eventId;
              const date = new Date(event.dateTime);
              return (
                <li key={reg._id} className="overview-event">
                  <time dateTime={date.toISOString()} title={longDate.format(date)}
                    className={upcoming && index === 0 ? 'is-next' : ''}>
                    <span>{month.format(date)}</span>{date.getDate()}
                  </time>
                  <div className="overview-event__info">
                    <h3>{event.title}</h3>
                    {event.clubId?.name && <p>{event.clubId.name}</p>}
                    <div>
                      <span><Clock size={13} />{time.format(date)}</span>
                      {date.getFullYear() !== new Date(now).getFullYear() && <span>{date.getFullYear()}</span>}
                      {event.location && <span><MapPin size={13} />{event.location}</span>}
                    </div>
                  </div>
                  {upcoming && reg.qrTicket ? (
                    <div className="overview-event__actions">
                      {reg.attended && (
                        <span className="overview-scanned" title="This QR pass has already been scanned">
                          <CheckCircle2 size={14} /> Already scanned
                        </span>
                      )}
                      <button type="button" className="overview-pass" aria-label={`View ticket for ${event.title}`}
                        onClick={() => setTicket(reg)}><QrCode size={15} />Ticket</button>
                    </div>
                  ) : (
                    <span className="overview-note">{upcoming ? 'No QR ticket' : reg.attended ? 'Attended' : 'Past'}</span>
                  )}
                </li>
              );
            }} />
          )}
      {undated > 0 && (
        <p className="overview-note">
          {undated === 1 ? 'One registration has no event date.' : `${undated} registrations have no event date.`}
        </p>
      )}
      {ticket && <Ticket registration={ticket} onClose={() => setTicket(null)} />}
    </section>
  );
}

function Applications({ applications }) {
  const pending = applications?.filter(item => item.status === 'Pending').length;
  return (
    <section className="overview-panel" aria-labelledby="applications-heading">
      <header>
        <h2 id="applications-heading">Applications</h2>
        {pending > 0 && <span className="overview-note">{pending} pending</span>}
      </header>
      {!applications ? <Empty title="Applications unavailable">Your applications couldn’t be loaded.</Empty>
        : !applications.length ? (
          <Empty title="No applications yet" to="/student/recruitments" action="Explore openings">
            Apply for a club role to track your progress here.
          </Empty>
        ) : (
          <>
            <ExpandableList items={applications} label="applications" render={item => {
              const { status, recruitmentId: role, interview } = item;
              const accepted = ['Hired', 'Accepted'].includes(status);
              const declined = ['Not Hired', 'Not Shortlisted', 'Rejected'].includes(status);
              const Icon = accepted ? CheckCircle2 : declined ? XCircle : Clock;
              return (
                <li className="overview-application" key={item._id}>
                  <div>
                    <h3>{role?.title || 'Role unavailable'}</h3>
                    {role?.clubId?.name && <p>{role.clubId.name}</p>}
                    {interview?.date && (
                      <div className="overview-application__interview">
                        <span>
                          <CalendarDays size={13} />
                          {formatInterviewDate(interview.date)}
                          {interview.time ? ` · ${interview.time}` : ''}
                        </span>
                        {interview.link && (
                          <span>
                            <MapPin size={13} />
                            {isExternalHttpUrl(interview.link) ? (
                              <a href={interview.link} target="_blank" rel="noopener noreferrer">Join / Room link</a>
                            ) : interview.link}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                  <span className={accepted ? 'is-accepted' : ''}><Icon size={13} />{status}</span>
                </li>
              );
            }} />
            <Link className="overview-link" to="/student/recruitments">Browse openings <ArrowUpRight size={15} /></Link>
          </>
        )}
    </section>
  );
}

function Certificates({ items, partial, removing, onRemove }) {
  return (
    <section className="overview-panel overview-awards" aria-labelledby="certificates-heading">
      <header>
        <h2 id="certificates-heading">Earned certificates</h2>
        <Award size={22} strokeWidth={1.5} />
      </header>
      {partial && <p className="overview-note">Some certificate records couldn’t be loaded.</p>}
      {!items.length && !partial && (
        <p className="overview-note">Certificates issued by event hosts will appear here.</p>
      )}
      <ExpandableList items={items} label="certificates" render={cert => (
        <li className="overview-certificate" key={cert.id}>
          <div>
            <h3>{cert.title}</h3>
            <p>{[cert.club, cert.issued && new Date(cert.issued).toLocaleDateString()].filter(Boolean).join(' · ')}</p>
          </div>
          {cert.file && (
            <a href={assetUrl(cert.file)} target="_blank" rel="noopener noreferrer"
              aria-label={`Open certificate for ${cert.title}`} title="View or download certificate">
              <Download size={17} />
            </a>
          )}
          {(cert.source === 'certificate' || (!cert.source && cert.id && !String(cert.id).startsWith('reg'))) && (
            <Link to={`/verify/certificate/${cert.id}`}
              aria-label={`Verify and share ${cert.title}`} title="Verify & share on LinkedIn">
              <ExternalLink size={16} />
            </Link>
          )}
          <button type="button" aria-label={`Remove ${cert.title}`} title="Remove certificate"
            disabled={Boolean(removing)} onClick={() => onRemove(cert)}>
            <Trash2 size={16} />
          </button>
        </li>
      )} />
    </section>
  );
}

export default function StudentOverview({ name, registrations, applications, certificates, removing, onRemove, onRetry }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);

  const awards = earnedCertificates(registrations || [], certificates || []);
  const partial = !registrations || !certificates;
  return (
    <div className="student-overview">
      <Welcome name={name} now={now} />
      <Metrics registrations={registrations} applications={applications} awards={partial ? null : awards.length} />
      {(partial || !applications) && (
        <div className="overview-error" role="alert">
          <CircleAlert size={18} /> Some activity couldn’t be loaded.
          <button disabled={Boolean(removing)} type="button" onClick={onRetry}>Try again</button>
        </div>
      )}
      <div className="overview-columns">
        <div>
          <Schedule registrations={registrations} now={now} />
          <Certificates items={awards} partial={partial} removing={removing} onRemove={onRemove} />
        </div>
        <Applications applications={applications} />
      </div>
    </div>
  );
}
