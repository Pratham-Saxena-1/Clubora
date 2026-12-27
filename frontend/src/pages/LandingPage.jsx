import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown, ArrowRight, ArrowUpRight, Award, CalendarDays,
  Menu, MessageSquareHeart, QrCode, UserCheck, Users, X
} from 'lucide-react';
import TempleCurtain from '../components/TempleCurtain';
import CluboraMark from '../components/CluboraMark';
import CluboraIntro from '../components/CluboraIntro';
import { hasSeenIntro, markIntroSeen } from '../utils/introStorage';
import './LandingPage.css';

const PORTALS = {
  host: {
    label: 'Club hosts',
    link: 'Host portal',
    steps: [
      ['Introduce your club', 'Add your team, share contact details, and showcase past events.'],
      ['Plan an event', 'Set the date, ticket price, and capacity, then open registration.'],
      ['Recruit your team', 'Create an application form and review candidates for each role.'],
      ['Welcome attendees', 'Scan QR passes at the door and issue certificates after the event.']
    ]
  },
  student: {
    label: 'Students',
    link: 'Student portal',
    steps: [
      ['Find a club', 'Search by name or category and get to know the people behind each club.'],
      ['Join an event', 'Register for an event and bring your QR pass for check-in.'],
      ['Apply for a role', 'Browse openings, submit your application, and check its status.'],
      ['Keep your certificates', 'Find the certificates your hosts issue in your student dashboard.']
    ]
  }
};

const FEATURES = [
  {
    title: 'Club profiles', category: 'Clubs', icon: Users,
    description: 'Help students get to know your club before they apply. Show who leads each team, how to reach them, and what you’ve organized together.',
    highlights: ['Team structure', 'Club contacts', 'Past events']
  },
  {
    title: 'Events & tickets', category: 'Events', icon: CalendarDays,
    description: 'Publish event details, set a registration limit, and track signups. Students can register and access their digital passes from Clubora.',
    highlights: ['Free and paid events', 'Registration limits', 'Digital passes']
  },
  {
    title: 'Recruitment', category: 'Opportunities', icon: UserCheck,
    description: 'Collect the information you need for each role with custom forms. Review submissions, shortlist candidates, and keep applicants updated.',
    highlights: ['Application forms', 'Candidate review', 'Status tracking']
  },
  {
    title: 'QR check-in', category: 'Events', icon: QrCode,
    description: 'Use your camera to scan a student’s event pass at the door. Check each registration and record attendance as guests arrive.',
    highlights: ['QR scanner', 'Pass validation', 'Attendance records']
  },
  {
    title: 'Certificates', category: 'Opportunities', icon: Award,
    description: 'Recognize students for taking part in events. Hosts can issue certificates, and students can find their awards together on their dashboard.',
    highlights: ['Event certificates', 'Student collection', 'Certificate verification']
  },
  {
    title: 'Feedback & support', category: 'Clubs', icon: MessageSquareHeart,
    description: 'Hear what students thought of an event and answer their questions. Review ratings and comments when you plan your next gathering.',
    highlights: ['Event ratings', 'Student comments', 'Support requests']
  }
];

const categories = ['All', ...new Set(FEATURES.map(feature => feature.category))];

function scrollToSection(id) {
  document.getElementById(id)?.scrollIntoView({
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
  });
}

function Wordmark() {
  return (
    <Link className="landing__brand" to="/" onClick={() => scrollToSection('landing-hero')}>
      <CluboraMark />
      Clubora
    </Link>
  );
}

function Header() {
  const [open, setOpen] = useState(false);
  return (
    <header className="landing__header" onKeyDown={event => {
      if (event.key === 'Escape') setOpen(false);
    }}>
      <div className="landing__wrap landing__bar">
        <Wordmark />
        <nav id="landing-nav" aria-label="Main" className={open ? 'is-open' : ''} onClick={() => setOpen(false)}>
          <button onClick={() => scrollToSection('landing-workflow')}>How it works</button>
          <button onClick={() => scrollToSection('landing-features')}>Features</button>
          {Object.entries(PORTALS).map(([role, portal]) => (
            <Link key={role} to={`/login?role=${role}`}>{portal.link} <ArrowUpRight size={14} /></Link>
          ))}
        </nav>
        <div className="landing__actions">
          <Link to="/login" className="landing__pill">Sign in <ArrowUpRight size={16} /></Link>
          <button
            className="landing__menu" aria-label={open ? 'Close menu' : 'Open menu'}
            aria-controls="landing-nav" aria-expanded={open} onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}

function Workflow() {
  const [role, setRole] = useState('host');
  const portal = PORTALS[role];
  return (
    <section id="landing-workflow" className="landing__section">
      <div className="landing__wrap landing__columns">
        <div>
          <p className="landing__label">How it works</p>
          <h2>Two ways to <em>join in.</em></h2>
          <div className="landing__options" role="group" aria-label="Select portal">
            {Object.entries(PORTALS).map(([key, item]) => (
              <button key={key} aria-pressed={role === key} onClick={() => setRole(key)}>
                {item.label}
              </button>
            ))}
          </div>
          <Link className="landing__link" to={`/login?role=${role}`}>Open {portal.link.toLowerCase()} <ArrowUpRight size={17} /></Link>
        </div>
        <ol aria-live="polite">
          {portal.steps.map(([title, copy], index) => (
            <li key={title}>
              <span className="landing__number">0{index + 1}</span>
              <div><h3>{title}</h3><p>{copy}</p></div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export default function LandingPage() {
  const [introDone, setIntroDone] = useState(() => hasSeenIntro());
  const [category, setCategory] = useState('All');
  const [active, setActive] = useState(FEATURES[0]);
  const ActiveIcon = active.icon;

  useEffect(() => {
    if (introDone) return undefined;
    const handleUnload = () => markIntroSeen();
    window.addEventListener('beforeunload', handleUnload);
    return () => window.removeEventListener('beforeunload', handleUnload);
  }, [introDone]);

  const handleIntroComplete = () => {
    markIntroSeen();
    setIntroDone(true);
  };

  function filterFeatures(next) {
    setCategory(next);
    if (next !== 'All' && active.category !== next) {
      setActive(FEATURES.find(feature => feature.category === next));
    }
  }

  return (
    <div className="landing">
      {!introDone && <CluboraIntro onComplete={handleIntroComplete} />}
      <Header />
      <main>
        <section id="landing-hero" className="landing__hero ink-landscape">
          <div className="landing__wrap landing__spread">
            <div className="landing__intro">
              <p className="landing__label">Campus club management</p>
              <h1>Campus life,<br />under <em>one roof.</em></h1>
              <p className="landing__summary">
                Discover clubs, join events, and apply for roles. Host your own events, recruit members, and manage check-ins.
              </p>
              <div className="landing__actions">
                <Link to="/signup" className="landing__pill">Get started <ArrowUpRight size={18} /></Link>
                <button className="landing__link" onClick={() => scrollToSection('landing-workflow')}>
                  How it works <ArrowDown size={16} />
                </button>
              </div>
            </div>
            <TempleCurtain />
          </div>
          <button className="landing__scroll" aria-label="Scroll to how it works" onClick={() => scrollToSection('landing-workflow')}>
            <ArrowDown strokeWidth={1.3} size={22} />
          </button>
        </section>
        <Workflow />
        <section id="landing-features" className="landing__section">
          <div className="landing__wrap">
            <p className="landing__label">Features</p>
            <div className="landing__section-heading">
              <h2>Inside <em>Clubora.</em></h2>
              <div className="landing__options" role="group" aria-label="Filter features">
                {categories.map(item => (
                  <button key={item} aria-pressed={category === item} onClick={() => filterFeatures(item)}>
                    {item}
                  </button>
                ))}
              </div>
            </div>
            <div className="landing__columns">
              <div className="landing__features" role="group" aria-label="Select feature">
                {FEATURES.map((feature, index) => (
                  (category === 'All' || category === feature.category) && (
                    <button key={feature.title} aria-pressed={active === feature} onClick={() => setActive(feature)}>
                      <span className="landing__number">0{index + 1}</span>
                      {feature.title}
                      <ArrowRight size={18} />
                    </button>
                  )
                ))}
              </div>
              <article className="landing__detail ink-landscape" aria-live="polite">
                <ActiveIcon size={33} strokeWidth={1.3} />
                <h3>{active.title}</h3>
                <p>{active.description}</p>
                <ul>
                  {active.highlights.map(item => <li key={item}>{item}</li>)}
                </ul>
              </article>
            </div>
          </div>
        </section>
      </main>
      <footer className="landing__footer">
        <div className="landing__wrap">
          <div className="landing__directory">
            <Wordmark />
            <div>
              <h3>Platform</h3>
              <button onClick={() => scrollToSection('landing-workflow')}>How it works</button>
              <button onClick={() => scrollToSection('landing-features')}>Features</button>
              <Link to="/signup">Create account</Link>
              <Link to="/login">Sign in</Link>
            </div>
            <div>
              <h3>Features</h3>
              {FEATURES.map(feature => (
                <button key={feature.title} onClick={() => {
                  setCategory('All');
                  setActive(feature);
                  scrollToSection('landing-features');
                }}>{feature.title}</button>
              ))}
            </div>
            <div>
              <h3>Portals</h3>
              {Object.entries(PORTALS).map(([role, portal]) => (
                <Link key={role} to={`/login?role=${role}`}>{portal.link} <ArrowUpRight size={14} /></Link>
              ))}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
