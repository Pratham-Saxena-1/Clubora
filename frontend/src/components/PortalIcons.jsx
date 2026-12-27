export function MenuIcon() {
  return (
    <svg className="portal-menu-icon" viewBox="0 0 24 24" width="24" height="24" fill="none"
      stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" aria-hidden="true">
      <path d="M3 6h11" />
      <path d="M3 12h18" />
      <path d="M3 18h11" />
      <circle cx="19.5" cy="6" r="2.1" fill="var(--brass)" stroke="none" />
    </svg>
  );
}

// Each mark has an ink outline and a small brass detail that lightens on pine.
const symbols = {
  dashboard: <>
    <rect x="3" y="3" width="7" height="9" rx="2" />
    <rect x="3" y="16" width="7" height="5" rx="1.5" />
    <rect x="14" y="12" width="7" height="9" rx="2" />
    <path className="detail" d="M17.5 2.5q.7 3.7 4 4-3.3.4-4 4-.6-3.6-4-4 3.4-.3 4-4Z" />
  </>,
  club: <>
    <path d="M2 9l10-6 10 6H2Zm3 3v6m5-6v6m4-6v6m5-6v6M2 21h20" />
    <path className="detail" d="M12 6.5h.01M4 18h16" />
  </>,
  recruitment: <>
    <circle cx="9" cy="7.5" r="4" />
    <path d="M2 20a7 6 0 0 1 14 0" />
    <path className="detail" d="M19 7v6m-3-3h6" />
  </>,
  applicants: <>
    <path d="M8 5H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-3M9 12h6m-6 4h4" />
    <rect className="detail" x="8" y="2.5" width="8" height="5" rx="1.5" />
  </>,
  registrations: <>
    <rect x="3" y="5" width="18" height="16" rx="3" />
    <path d="M7.5 3v4m9-4v4M3 10h18" />
    <path className="detail" d="m9 15 2 2 4-4" />
  </>,
  tickets: <>
    <path d="M2 6h20v4a2.5 2.5 0 0 0 0 5v4H2v-4a2.5 2.5 0 0 0 0-5Z" />
    <path className="detail" d="M15 6v2m0 3.5v2m0 3.5v2" />
  </>,
  scanner: <>
    <path d="M3 8V4q0-1 1-1h4m8 0h4q1 0 1 1v4m0 8v4q0 1-1 1h-4m-8 0H4q-1 0-1-1v-4" />
    <path className="detail" d="M7 7h3v3H7zm7 0h3v3h-3zm-7 7h3v3H7zm7 0v1h3v2" />
  </>,
  discover: <>
    <circle cx="12" cy="12" r="9.5" />
    <path className="detail" d="m17 7-3 7-7 3 3-7Z" />
  </>,
  feedback: <>
    <path d="M8 4h8a6 6 0 0 1 6 6v2a6 6 0 0 1-6 6h-6l-6 3 1-5a6 6 0 0 1-3-5v-1a6 6 0 0 1 6-6Z" />
    <path className="detail" d="M8 9.5h8m-8 4h5" />
  </>,
  support: <>
    <circle cx="12" cy="12" r="9.5" />
    <circle cx="12" cy="12" r="4" />
    <path className="detail" d="m5.3 5.3 3.8 3.8m5.8 5.8 3.8 3.8m0-13.4-3.8 3.8m-5.8 5.8-3.8 3.8" />
  </>,
  settings: <>
    <path d="M3 7h3m5 0h10M3 17h10m5 0h3" />
    <g className="detail"><circle cx="8.5" cy="7" r="2.5" /><circle cx="15.5" cy="17" r="2.5" /></g>
  </>,
  logout: <>
    <path d="M13 5V3H4v18h9v-2" />
    <path className="detail" d="M9 12h12m-4-4 4 4-4 4" />
  </>,
};

export function PortalIcon({ name }) {
  return (
    <svg className="host-sidebar__nav-icon" viewBox="0 0 24 24" width="21" height="21"
      fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round"
      strokeLinejoin="round" aria-hidden="true">
      {symbols[name]}
    </svg>
  );
}
