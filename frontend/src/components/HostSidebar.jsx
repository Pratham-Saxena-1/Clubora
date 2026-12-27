import PortalSidebar from './PortalSidebar';

const navItems = [
  { to: '/host/dashboard', icon: 'dashboard', label: 'Dashboard' },
  { to: '/host/club-profile', icon: 'club', label: 'Club Profile' },
  { to: '/host/recruitment', icon: 'recruitment', label: 'Recruitment' },
  { to: '/host/applicants', icon: 'applicants', label: 'Applicants' },
  { to: '/host/registrations', icon: 'registrations', label: 'Registrations' },
  { to: '/host/tickets-certs', icon: 'tickets', label: 'Tickets & Certs' },
  { to: '/host/scanner', icon: 'scanner', label: 'QR Scanner' },
];

export default function HostSidebar() {
  return <PortalSidebar portal="host" items={navItems} />;
}
