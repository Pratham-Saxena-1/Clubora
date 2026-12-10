import { useCallback, useEffect, useMemo, useState } from 'react';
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
  Star,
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

const HERO_LEDGER = [
  {
    index: '01',
    id: 'hierarchy',
    title: 'Team Hierarchy',
    detail: 'Structured office bearers & leads'
  },
  {
    index: '02',
    id: 'events',
    title: 'Event Ledger',
    detail: 'Free & paid ticketing flows'
  },
  {
    index: '03',
    id: 'scanner',
    title: 'QR Gate Check-In',
    detail: 'Real-time venue validation'
  }
];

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

const HIERARCHY_ROLES = [
  { id: 'faculty', role: 'Faculty Advisor', holder: 'Dr. R. Kulkarni', scope: 'Policy approval & annual budget sign-off' },
  { id: 'president', role: 'Club President', holder: 'Aarav Mehta', scope: 'Event publishing, team leads & cohort strategy' },
  { id: 'lead', role: 'Technical Lead', holder: 'Neha Verma', scope: 'Workshop delivery, hiring drives & QR gate ops' }
];

const RECRUITMENT_STAGES = [
  { id: 'pending', label: 'Pending Review', count: '14 Applicants', note: 'Portfolio & interest responses awaiting lead scoring.' },
  { id: 'shortlisted', label: 'Shortlisted', count: '6 Candidates', note: 'Invited for 15-minute domain interviews with club leads.' },
  { id: 'selected', label: 'Selected Cohort', count: '3 Inducted', note: 'Onboarded into active executive & volunteer channels.' }
];

const CERT_TIERS = [
  { id: 'winner', badge: 'First Place', event: 'Winter Systems Hackathon', issuer: 'ACM Campus Chapter' },
  { id: 'organizer', badge: 'Core Organizer', event: 'Robotics Build Week', issuer: 'Robotics Guild' },
  { id: 'participant', badge: 'Verified Attendee', event: 'Cloud Architecture Summit', issuer: 'Open Source Collective' }
];

export default function LandingPage() {
  const [portalMode, setPortalMode] = useState('host');
  const [activeCategory, setActiveCategory] = useState('all');
  const [activeFeatureId, setActiveFeatureId] = useState('hierarchy');
  const [activeNavSection, setActiveNavSection] = useState('');
  const [dropOrder, setDropOrder] = useState([]);
  const [isRestoringLogo, setIsRestoringLogo] = useState(false);

  // Interactive per-module stage states
  const [selectedRoleKey, setSelectedRoleKey] = useState('president');
  const [eventTier, setEventTier] = useState('free');
  const [demoSeatsTaken, setDemoSeatsTaken] = useState(42);
  const [recruitStage, setRecruitStage] = useState('shortlisted');
  const [gateCheckedIn, setGateCheckedIn] = useState(false);
  const [certTier, setCertTier] = useState('winner');
  const [demoRating, setDemoRating] = useState(5);
  const [supportTopic, setSupportTopic] = useState('Event Inquiry');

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

  const renderStageDemo = () => {
    switch (activeFeature.id) {
      case 'hierarchy': {
        const currentRole = HIERARCHY_ROLES.find(r => r.id === selectedRoleKey) || HIERARCHY_ROLES[0];
        return (
          <div className="landing__stage-demo">
            <div className="landing__demo-label">Interactive Role Inspector</div>
            <div className="landing__demo-pills">
              {HIERARCHY_ROLES.map(r => (
                <button
                  key={r.id}
                  type="button"
                  className={`landing__demo-pill ${selectedRoleKey === r.id ? 'is-active' : ''}`}
                  onClick={() => setSelectedRoleKey(r.id)}
                >
                  {r.role}
                </button>
              ))}
            </div>
            <div className="landing__demo-readout">
              <div className="landing__demo-readout-top">
                <span className="landing__demo-emphasis">{currentRole.holder}</span>
                <span className="landing__demo-meta">{currentRole.role}</span>
              </div>
              <p className="landing__demo-desc">{currentRole.scope}</p>
            </div>
          </div>
        );
      }

      case 'events': {
        const capacity = 60;
        const pct = Math.min(100, Math.round((demoSeatsTaken / capacity) * 100));
        return (
          <div className="landing__stage-demo">
            <div className="landing__demo-label">Live Pass & Capacity Simulator</div>
            <div className="landing__demo-row-split">
              <div className="landing__demo-pills">
                <button
                  type="button"
                  className={`landing__demo-pill ${eventTier === 'free' ? 'is-active' : ''}`}
                  onClick={() => setEventTier('free')}
                >
                  Free RSVP
                </button>
                <button
                  type="button"
                  className={`landing__demo-pill ${eventTier === 'paid' ? 'is-active' : ''}`}
                  onClick={() => setEventTier('paid')}
                >
                  Paid Pass
                </button>
              </div>
              <button
                type="button"
                className="landing__demo-action"
                onClick={() => setDemoSeatsTaken(prev => (prev >= capacity ? 38 : prev + 1))}
              >
                + Simulate RSVP
              </button>
            </div>
            <div className="landing__demo-readout">
              <div className="landing__demo-readout-top">
                <span className="landing__demo-emphasis">
                  {eventTier === 'free' ? 'Open Campus Entry — ₹0' : 'Workshop Kit Pass — ₹199'}
                </span>
                <span className="landing__demo-meta">
                  {demoSeatsTaken} / {capacity} seats claimed
                </span>
              </div>
              <div className="landing__demo-meter" aria-hidden="true">
                <span className="landing__demo-meter-fill" style={{ width: `${pct}%` }} />
              </div>
            </div>
          </div>
        );
      }

      case 'recruitment': {
        const currentStage =
          RECRUITMENT_STAGES.find(s => s.id === recruitStage) || RECRUITMENT_STAGES[0];
        return (
          <div className="landing__stage-demo">
            <div className="landing__demo-label">Cohort Stage Switcher</div>
            <div className="landing__demo-pills">
              {RECRUITMENT_STAGES.map(stage => (
                <button
                  key={stage.id}
                  type="button"
                  className={`landing__demo-pill ${recruitStage === stage.id ? 'is-active' : ''}`}
                  onClick={() => setRecruitStage(stage.id)}
                >
                  {stage.label}
                </button>
              ))}
            </div>
            <div className="landing__demo-readout">
              <div className="landing__demo-readout-top">
                <span className="landing__demo-emphasis">{currentStage.count}</span>
                <span className="landing__demo-meta">Stage: {currentStage.label}</span>
              </div>
              <p className="landing__demo-desc">{currentStage.note}</p>
            </div>
          </div>
        );
      }

      case 'scanner':
        return (
          <div className="landing__stage-demo">
            <div className="landing__demo-label">Gate Check-In Simulator</div>
            <div className="landing__demo-row-split">
              <div className="landing__demo-ticket-id">PASS #CLB-204 • Main Auditorium</div>
              <button
                type="button"
                className="landing__demo-action"
                onClick={() => setGateCheckedIn(prev => !prev)}
              >
                {gateCheckedIn ? 'Reset Pass State' : 'Scan Gate Pass'}
              </button>
            </div>
            <div className="landing__demo-readout">
              <div className="landing__demo-readout-top">
                <span className="landing__demo-emphasis">
                  {gateCheckedIn ? 'Checked In • Seat Confirmed' : 'Valid Pass • Awaiting Gate Scan'}
                </span>
                <span className={`landing__demo-status ${gateCheckedIn ? 'is-verified' : ''}`}>
                  {gateCheckedIn ? 'Verified' : 'Ready'}
                </span>
              </div>
              <p className="landing__demo-desc">
                {gateCheckedIn
                  ? 'Duplicate scans blocked automatically. Attendance synced to host analytics.'
                  : 'Click Scan Gate Pass to test real-time door verification behavior.'}
              </p>
            </div>
          </div>
        );

      case 'certificates': {
        const currentCert = CERT_TIERS.find(c => c.id === certTier) || CERT_TIERS[0];
        return (
          <div className="landing__stage-demo">
            <div className="landing__demo-label">Student Milestone Portfolio Preview</div>
            <div className="landing__demo-pills">
              {CERT_TIERS.map(c => (
                <button
                  key={c.id}
                  type="button"
                  className={`landing__demo-pill ${certTier === c.id ? 'is-active' : ''}`}
                  onClick={() => setCertTier(c.id)}
                >
                  {c.badge}
                </button>
              ))}
            </div>
            <div className="landing__demo-readout">
              <div className="landing__demo-readout-top">
                <span className="landing__demo-emphasis">{currentCert.event}</span>
                <span className="landing__demo-meta">{currentCert.issuer}</span>
              </div>
              <p className="landing__demo-desc">
                Issued directly to your student dashboard after confirmed event attendance.
              </p>
            </div>
          </div>
        );
      }

      case 'feedback':
      default:
        return (
          <div className="landing__stage-demo">
            <div className="landing__demo-label">Interactive Pulse & Support Desk</div>
            <div className="landing__demo-row-split">
              <div className="landing__demo-stars" role="group" aria-label="Sample rating selector">
                {[1, 2, 3, 4, 5].map(starVal => (
                  <button
                    key={starVal}
                    type="button"
                    aria-label={`Rate ${starVal} out of 5`}
                    className={`landing__demo-star ${demoRating >= starVal ? 'is-lit' : ''}`}
                    onClick={() => setDemoRating(starVal)}
                  >
                    <Star size={14} fill={demoRating >= starVal ? 'currentColor' : 'none'} />
                  </button>
                ))}
              </div>
              <div className="landing__demo-pills">
                {['Event Inquiry', 'Club Help'].map(topic => (
                  <button
                    key={topic}
                    type="button"
                    className={`landing__demo-pill ${supportTopic === topic ? 'is-active' : ''}`}
                    onClick={() => setSupportTopic(topic)}
                  >
                    {topic}
                  </button>
                ))}
              </div>
            </div>
            <div className="landing__demo-readout">
              <div className="landing__demo-readout-top">
                <span className="landing__demo-emphasis">
                  {demoRating}.0 / 5 Rating • {supportTopic}
                </span>
                <span className="landing__demo-meta">Routed to Lead Coordinator</span>
              </div>
            </div>
          </div>
        );
    }
  };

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
        {/* Hero Spread */}
        <section className="landing__hero">
          <div className="landing__hero-badge">Campus Community Architecture</div>
          <h1 className="landing__hero-title">
            Orchestrate Every Club.
            <br />
            <span className="landing__hero-title--accent">Ignite</span> Campus Culture.
          </h1>
          <p className="landing__hero-subtitle">
            One composed workspace uniting society hierarchies, event ticketing, hiring pipelines,
            and live QR attendance across hosts and students.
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

          {/* Borderless 3-Item Architectural Index Rail */}
          <div className="landing__index-rail" aria-label="Primary Capabilities Index">
            {HERO_LEDGER.map(item => (
              <button
                key={item.id}
                type="button"
                className="landing__index-item"
                onClick={() => jumpToFeature(item.id)}
              >
                <span className="landing__index-num">{item.index}</span>
                <span className="landing__index-content">
                  <span className="landing__index-title">{item.title}</span>
                  <span className="landing__index-detail">{item.detail}</span>
                </span>
              </button>
            ))}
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

              {renderStageDemo()}

              <div className="landing__stage-footer">
                <Link to="/signup" className="landing__stage-link">
                  <span>Start Using {activeFeature.title}</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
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
