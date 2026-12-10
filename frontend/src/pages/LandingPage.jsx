import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUp,
  Award,
  CalendarDays,
  CheckCircle2,
  Layers,
  MessageSquareHeart,
  QrCode,
  UserCheck,
  Users
} from 'lucide-react';

const BRAND_LETTERS = [
  { char: 'C', rot: '-16deg', drift: '-6px' },
  { char: 'L', rot: '13deg', drift: '4px' },
  { char: 'U', rot: '-11deg', drift: '-3px' },
  { char: 'B', rot: '15deg', drift: '5px' },
  { char: 'O', rot: '-14deg', drift: '-5px' },
  { char: 'R', rot: '12deg', drift: '6px' },
  { char: 'A', rot: '-13deg', drift: '-4px' }
];

const HERO_SUBTITLE =
  'One composed workspace uniting society hierarchies, event ticketing, hiring pipelines, and live QR attendance across hosts and students.';

const HERO_SUBTITLE_WORDS = (() => {
  let charCounter = 0;
  return HERO_SUBTITLE.split(' ').map(word => ({
    word,
    chars: word.split('').map(char => ({
      char,
      idx: charCounter++
    }))
  }));
})();

const PORTAL_WORKFLOWS = {
  host: {
    eyebrow: 'Executive Console',
    summary:
      'Command club governance, launch capacity-aware registrations, review talent cohorts, and validate gate entry from one unified console.',
    ctaLabel: 'Open Host Portal',
    ctaTo: '/login?role=host',
    steps: [
      {
        num: '01',
        title: 'Establish Club Governance',
        desc: 'Configure your faculty advisor, executive board, and technical or cultural coordinators in a living roster.'
      },
      {
        num: '02',
        title: 'Publish Events & Pass Tiers',
        desc: 'Release free RSVPs or paid tickets with automatic digital passes and live seat capacity limits.'
      },
      {
        num: '03',
        title: 'Advance Hiring Cohorts',
        desc: 'Evaluate student applications cleanly across Pending, Shortlisted, and Selected hiring waves.'
      },
      {
        num: '04',
        title: 'Validate Venue Check-Ins',
        desc: 'Scan digital event passes at the door and synchronize real attendance logs with completion badges.'
      }
    ]
  },
  student: {
    eyebrow: 'Member Workspace',
    summary:
      'Discover active campus organizations, reserve event passes in one click, track core-team interviews, and curate your earned club milestones.',
    ctaLabel: 'Enter Student Portal',
    ctaTo: '/login?role=student',
    steps: [
      {
        num: '01',
        title: 'Explore Active Societies',
        desc: 'Follow campus communities across engineering, robotics, arts, and leadership with clear role visibility.'
      },
      {
        num: '02',
        title: 'Generate Instant Passes',
        desc: 'Register for campus events and access your scannable QR entry pass straight from your dashboard.'
      },
      {
        num: '03',
        title: 'Track Team Applications',
        desc: 'Apply for open executive and volunteer positions with real-time stage feedback from club leads.'
      },
      {
        num: '04',
        title: 'Organize Earned Milestones',
        desc: 'Maintain your verified participation history and manage your private student certificates seamlessly.'
      }
    ]
  }
};

const FEATURE_CATEGORIES = [
  { key: 'all', label: 'All Systems' },
  { key: 'governance', label: 'Governance' },
  { key: 'events', label: 'Events & Access' },
  { key: 'talent', label: 'Talent & Growth' }
];

const FEATURE_MODULES = [
  {
    id: 'hierarchy',
    index: '01',
    category: 'governance',
    categoryLabel: 'Governance',
    title: 'Club Profile & Hierarchy',
    tagline: 'Mapped executive roles & mentorship tree',
    icon: Users,
    description:
      'Give every campus society a crisp organizational backbone. Assign faculty mentors, executive office bearers, and department coordinators so incoming members immediately understand who leads each initiative.',
    highlights: [
      'Multi-tier office bearer tree with clear accountability',
      'Departmental & social handles surfaced cleanly',
      'Instant handoff clarity across academic cohorts'
    ]
  },
  {
    id: 'events',
    index: '02',
    category: 'events',
    categoryLabel: 'Events & Access',
    title: 'Events & Ticketing',
    tagline: 'Free RSVPs & structured paid registration',
    icon: CalendarDays,
    description:
      'Orchestrate workshops, hackathons, and flagship festivals without external form chaos. Enforce live seat caps, configure free or paid ticket tiers, and auto-issue unique digital passes upon sign-up.',
    highlights: [
      'Configurable free entry or paid pass workflows',
      'Automatic pass minting on confirmed registration',
      'Live capacity counters preventing overbooking'
    ]
  },
  {
    id: 'recruitment',
    index: '03',
    category: 'talent',
    categoryLabel: 'Talent & Growth',
    title: 'Recruitment Pipeline',
    tagline: 'Role applications & cohort progression',
    icon: UserCheck,
    description:
      'Turn seasonal club hiring into a disciplined pipeline. Open role-specific drives, review candidate submissions centrally, and update selection stages so applicants always know where they stand.',
    highlights: [
      'Role-targeted intake questionnaires per vertical',
      'Unified review stream from Pending to Selected',
      'Instant status visibility inside student portals'
    ]
  },
  {
    id: 'scanner',
    index: '04',
    category: 'events',
    categoryLabel: 'Events & Access',
    title: 'Attendance Scanner',
    tagline: 'Live QR pass validation at venue doors',
    icon: QrCode,
    description:
      'Eliminate manual check-in sheets at busy auditorium entrances. Host coordinators scan student QR passes directly in the browser to validate identity, prevent duplicates, and commit instant attendance.',
    highlights: [
      'Camera & manual pass validation at entrance gates',
      'Duplicate check-in guard for high-volume venues',
      'Live verified headcount syncing back to host analytics'
    ]
  },
  {
    id: 'certificates',
    index: '05',
    category: 'talent',
    categoryLabel: 'Talent & Growth',
    title: 'Earned Certificates',
    tagline: 'Curated student achievements & control',
    icon: Award,
    description:
      'Recognize event winners, volunteers, and organizers once sessions wrap. Hosts award event-backed credentials directly to confirmed attendees, while students manage or prune items in their private gallery.',
    highlights: [
      'Direct issuance tied to verified attendance logs',
      'Clean student-side gallery with removal control',
      'Structured award tiers across events & roles'
    ]
  },
  {
    id: 'feedback',
    index: '06',
    category: 'governance',
    categoryLabel: 'Governance',
    title: 'Feedback & Support',
    tagline: 'Post-event sentiment & resolution desk',
    icon: MessageSquareHeart,
    description:
      'Close the loop after every campus gathering. Collect structured star ratings, surface attendee reflections, and route unresolved participant queries directly to club coordinators.',
    highlights: [
      'Event rating trends & qualitative highlights',
      'Categorized student support ticketing thread',
      'Direct coordinator resolution status updates'
    ]
  }
];

export default function LandingPage() {
  const [portalMode, setPortalMode] = useState('host');
  const [activeCategory, setActiveCategory] = useState('all');
  const [activeFeatureId, setActiveFeatureId] = useState('hierarchy');
  const [activeNavSection, setActiveNavSection] = useState('');
  const [dropOrder, setDropOrder] = useState([]);
  const [isRestoringLogo, setIsRestoringLogo] = useState(false);

  // If all letters are dropped, restore quickly after the last falls off-screen.
  // If any partial set of letters is left dropped, automatically restore them after 15s.
  useEffect(() => {
    if (isRestoringLogo || dropOrder.length === 0) return undefined;
    const waitMs = dropOrder.length === BRAND_LETTERS.length ? 920 : 15000;
    const timer = setTimeout(() => setIsRestoringLogo(true), waitMs);
    return () => clearTimeout(timer);
  }, [dropOrder, isRestoringLogo]);

  useEffect(() => {
    if (!isRestoringLogo) return undefined;
    const restoreDurationMs = 850 + Math.max(0, dropOrder.length - 1) * 60 + 120;
    const timer = setTimeout(() => {
      setDropOrder([]);
      setIsRestoringLogo(false);
    }, restoreDurationMs);
    return () => clearTimeout(timer);
  }, [isRestoringLogo, dropOrder.length]);

  const handleLetterHover = useCallback(
    letterIdx => {
      if (isRestoringLogo) return;
      setDropOrder(prev => (prev.includes(letterIdx) ? prev : [...prev, letterIdx]));
    },
    [isRestoringLogo]
  );

  const scrollToSection = useCallback(sectionId => {
    setActiveNavSection(sectionId);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const jumpToFeature = useCallback(
    featureId => {
      setActiveCategory('all');
      setActiveFeatureId(featureId);
      scrollToSection('landing-features');
    },
    [scrollToSection]
  );

  const filteredModules = useMemo(() => {
    if (activeCategory === 'all') return FEATURE_MODULES;
    return FEATURE_MODULES.filter(item => item.category === activeCategory);
  }, [activeCategory]);

  const activeFeature = useMemo(() => {
    return (
      filteredModules.find(m => m.id === activeFeatureId) ||
      filteredModules[0] ||
      FEATURE_MODULES[0]
    );
  }, [filteredModules, activeFeatureId]);

  const handleSelectCategory = categoryKey => {
    setActiveCategory(categoryKey);
    if (categoryKey !== 'all') {
      const firstMatch = FEATURE_MODULES.find(m => m.category === categoryKey);
      if (firstMatch && activeFeature.category !== categoryKey) {
        setActiveFeatureId(firstMatch.id);
      }
    }
  };

  const activeWorkflow = PORTAL_WORKFLOWS[portalMode];
  const ActiveStageIcon = activeFeature.icon;

  return (
    <div className="landing">
      <svg className="landing__bg-grid" width="100%" height="100%" aria-hidden="true">
        <defs>
          <pattern id="clubora-grid" width="44" height="44" patternUnits="userSpaceOnUse">
            <path d="M 44 0 L 0 0 0 44" fill="none" stroke="currentColor" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#clubora-grid)" />
      </svg>

      {/* Pinned Persistent Top Header */}
      <header className="landing__header">
        <Link
          to="/"
          className="landing__logo"
          onClick={() => {
            setActiveNavSection('');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        >
          <div className="landing__logo-icon">C</div>
          <span className="landing__logo-text" aria-label="CLUBORA">
            {BRAND_LETTERS.map((item, idx) => {
              const dropPos = dropOrder.indexOf(idx);
              const isDropped = dropPos !== -1;
              const reverseDelay =
                isRestoringLogo && isDropped
                  ? `${(dropOrder.length - 1 - dropPos) * 60}ms`
                  : '0ms';
              const letterClass =
                isRestoringLogo && isDropped
                  ? 'landing__logo-letter is-restoring'
                  : isDropped
                    ? 'landing__logo-letter is-dropped'
                    : 'landing__logo-letter';
              return (
                <span
                  key={item.char + idx}
                  aria-hidden="true"
                  className={letterClass}
                  style={{
                    '--fall-rot': item.rot,
                    '--fall-drift': item.drift,
                    animationDelay: reverseDelay
                  }}
                  onMouseEnter={() => handleLetterHover(idx)}
                >
                  {item.char}
                </span>
              );
            })}
          </span>
        </Link>

        <nav className="landing__header-nav" aria-label="Primary Header Navigation">
          <button
            type="button"
            className={`landing__header-nav-item ${activeNavSection === 'landing-workflow' ? 'is-active' : ''}`}
            onClick={() => scrollToSection('landing-workflow')}
          >
            Workflow
          </button>
          <button
            type="button"
            className={`landing__header-nav-item ${activeNavSection === 'landing-features' ? 'is-active' : ''}`}
            onClick={() => scrollToSection('landing-features')}
          >
            Capabilities
          </button>
          <Link to="/login?role=host" className="landing__header-nav-item">
            Host Portal
          </Link>
          <Link to="/login?role=student" className="landing__header-nav-item">
            Student Portal
          </Link>
        </nav>

        <div className="landing__header-actions">
          <Link to="/login" className="landing__header-signin">
            Sign In
          </Link>
          <button
            id="header-features-capsule"
            type="button"
            className="landing__features-capsule"
            onClick={() => scrollToSection('landing-features')}
          >
            <Layers size={13} aria-hidden="true" />
            <span>Features</span>
          </button>
        </div>
      </header>

      <main className="landing__main">
        {/* Hero Editorial Broadsheet Spread */}
        <section className="landing__hero">
          <div className="landing__hero-spread">
            <div className="landing__hero-title-col">
              <h1 className="landing__hero-title">
                Orchestrate Every Club.
                <br />
                <span className="landing__hero-title--accent">Ignite Campus Culture.</span>
              </h1>
            </div>

            <div className="landing__hero-detail-col">
              <p className="landing__hero-subtitle" aria-label={HERO_SUBTITLE}>
                {HERO_SUBTITLE_WORDS.map((item, wIdx) => (
                  <Fragment key={wIdx}>
                    <span className="landing__wave-word" aria-hidden="true">
                      {item.chars.map(ch => (
                        <span
                          key={ch.idx}
                          className="landing__wave-char"
                          style={{ '--char-idx': ch.idx }}
                        >
                          {ch.char}
                        </span>
                      ))}
                    </span>
                    {wIdx < HERO_SUBTITLE_WORDS.length - 1 ? ' ' : null}
                  </Fragment>
                ))}
              </p>

              <div className="landing__cta-group">
                <Link to="/signup" className="landing__cta landing__cta--host">
                  Launch Workspace
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  className="landing__cta landing__cta--student"
                  onClick={() => scrollToSection('landing-workflow')}
                >
                  See Operating Flow
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Dual-Portal Connected Vertical Timeline */}
        <section id="landing-workflow" className="landing__workflow-section">
          <div className="landing__workflow-spread">
            <div className="landing__workflow-intro">
              <span className="landing__section-eyebrow">{activeWorkflow.eyebrow}</span>
              <h2 className="landing__section-title">
                Two Portals, <em className="landing__italic">Aligned</em> In Sync
              </h2>
              <p className="landing__workflow-copy">{activeWorkflow.summary}</p>

              <div className="landing__portal-switch" role="tablist" aria-label="Portal View Selector">
                <button
                  type="button"
                  role="tab"
                  aria-selected={portalMode === 'host'}
                  className={`landing__portal-tab ${portalMode === 'host' ? 'is-active' : ''}`}
                  onClick={() => setPortalMode('host')}
                >
                  For Club Hosts
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={portalMode === 'student'}
                  className={`landing__portal-tab ${portalMode === 'student' ? 'is-active' : ''}`}
                  onClick={() => setPortalMode('student')}
                >
                  For Students
                </button>
              </div>

              <div className="landing__workflow-cta-wrap">
                <Link to={activeWorkflow.ctaTo} className="landing__cta landing__cta--host">
                  {activeWorkflow.ctaLabel}
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
            </div>

            <ol key={portalMode} className="landing__timeline" aria-label="Portal workflow sequence">
              {activeWorkflow.steps.map((step, stepIdx) => (
                <li
                  key={step.num}
                  className="landing__timeline-step"
                  style={{ animationDelay: `${stepIdx * 75}ms` }}
                >
                  <span className="landing__timeline-node" aria-hidden="true">
                    {step.num}
                  </span>
                  <div className="landing__timeline-body">
                    <h3 className="landing__timeline-title">{step.title}</h3>
                    <p className="landing__timeline-desc">{step.desc}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Creative Split-Stage Interactive Features Showcase */}
        <section id="landing-features" className="landing__features-section">
          <div className="landing__section-header">
            <div>
              <span className="landing__section-eyebrow">Core Architecture</span>
              <h2 className="landing__section-title">
                Six Integrated <em className="landing__italic">Modules</em>
              </h2>
            </div>

            <div className="landing__filter-bar" role="tablist" aria-label="Filter Platform Modules">
              {FEATURE_CATEGORIES.map(cat => (
                <button
                  key={cat.key}
                  type="button"
                  role="tab"
                  aria-selected={activeCategory === cat.key}
                  className={`landing__filter-tab ${activeCategory === cat.key ? 'is-active' : ''}`}
                  onClick={() => handleSelectCategory(cat.key)}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          <div className="landing__split-stage">
            {/* Left Borderless Indexed Module Selector */}
            <div className="landing__module-rail" role="tablist" aria-label="Clubora Modules">
              {filteredModules.map(mod => {
                const Icon = mod.icon;
                const isSelected = activeFeature.id === mod.id;
                return (
                  <button
                    key={mod.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    className={`landing__module-row ${isSelected ? 'is-active' : ''}`}
                    onClick={() => setActiveFeatureId(mod.id)}
                  >
                    <span className="landing__module-index">{mod.index}</span>
                    <span className="landing__module-icon" aria-hidden="true">
                      <Icon size={16} />
                    </span>
                    <span className="landing__module-meta">
                      <span className="landing__module-name">{mod.title}</span>
                      <span className="landing__module-tagline">{mod.tagline}</span>
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Right Live Interactive Preview Stage */}
            <div key={activeFeature.id} className="landing__stage-viewport" role="tabpanel">
              <div className="landing__stage-top">
                <div className="landing__stage-kicker">
                  <span>SYSTEM {activeFeature.index}</span>
                  <span aria-hidden="true">/</span>
                  <span>{activeFeature.categoryLabel}</span>
                </div>
                <span className="landing__stage-emblem" aria-hidden="true">
                  <ActiveStageIcon size={20} />
                </span>
              </div>

              <h3 className="landing__stage-title">{activeFeature.title}</h3>
              <p className="landing__stage-desc">{activeFeature.description}</p>

              <ul className="landing__stage-highlights">
                {activeFeature.highlights.map(item => (
                  <li key={item} className="landing__stage-highlight">
                    <CheckCircle2 size={14} aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </main>

      {/* Architectural 4-Column Footer */}
      <footer id="landing-footer" className="landing__footer">
        <div className="landing__footer-inner">
          <div className="landing__footer-brand-col">
            <div className="landing__footer-wordmark">C L U B O R A</div>
            <p className="landing__footer-tagline">
              Campus club orchestration platform.
              <br />
              Run governance, events, and check-ins effortlessly.
            </p>
          </div>

          <div className="landing__footer-col">
            <div className="landing__footer-col-title">PLATFORM</div>
            <div className="landing__footer-links">
              <button
                type="button"
                className="landing__footer-link"
                onClick={() => scrollToSection('landing-workflow')}
              >
                Operating Flow
              </button>
              <button
                type="button"
                className="landing__footer-link"
                onClick={() => scrollToSection('landing-features')}
              >
                Core Modules
              </button>
              <Link to="/login?role=host" className="landing__footer-link">
                Host Portal
              </Link>
              <Link to="/login?role=student" className="landing__footer-link">
                Student Portal
              </Link>
            </div>
          </div>

          <div className="landing__footer-col">
            <div className="landing__footer-col-title">CAPABILITIES</div>
            <div className="landing__footer-links">
              <button
                type="button"
                className="landing__footer-link"
                onClick={() => jumpToFeature('hierarchy')}
              >
                Club Hierarchy
              </button>
              <button
                type="button"
                className="landing__footer-link"
                onClick={() => jumpToFeature('events')}
              >
                Events & Ticketing
              </button>
              <button
                type="button"
                className="landing__footer-link"
                onClick={() => jumpToFeature('recruitment')}
              >
                Recruitment Pipeline
              </button>
              <button
                type="button"
                className="landing__footer-link"
                onClick={() => jumpToFeature('scanner')}
              >
                QR Gate Scanner
              </button>
            </div>
          </div>

          <div className="landing__footer-col">
            <div className="landing__footer-col-title">ACCESS</div>
            <div className="landing__footer-links">
              <Link to="/signup" className="landing__footer-link">
                Create Account
              </Link>
              <Link to="/login" className="landing__footer-link">
                Sign In
              </Link>
              <button
                type="button"
                className="landing__footer-link"
                onClick={() => jumpToFeature('certificates')}
              >
                Earned Milestones
              </button>
              <button
                type="button"
                className="landing__footer-link"
                onClick={() => jumpToFeature('feedback')}
              >
                Feedback Desk
              </button>
            </div>
          </div>
        </div>

        <div className="landing__footer-bottom">
          <span className="landing__footer-text">Clubora Campus Suite — Unified Host & Student Architecture</span>
          <button
            type="button"
            className="landing__footer-top-btn"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          >
            <span>Back to Top</span>
            <ArrowUp size={13} aria-hidden="true" />
          </button>
        </div>
      </footer>
    </div>
  );
}
