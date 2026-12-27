import PortalSidebar from './PortalSidebar';

const navItems = [
  { to: '/student/dashboard', icon: 'dashboard', label: 'Dashboard' },
  { to: '/student/discover', icon: 'discover', label: 'Discover Events' },
  { to: '/student/clubs', icon: 'club', label: 'Clubs Profile' },
  { to: '/student/recruitments', icon: 'recruitment', label: 'Club Recruitments' },
  { to: '/student/feedback', icon: 'feedback', label: 'Feedback' },
];

export default function StudentSidebar() {
  return <PortalSidebar portal="student" items={navItems} />;
}
