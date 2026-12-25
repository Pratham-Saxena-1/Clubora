import { useRef } from 'react';
import CluboraMark from './CluboraMark';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSidebar } from '../context/SidebarContext';
import {
  LayoutDashboard,
  Users,
  UserPlus,
  ClipboardList,
  CreditCard,
  Ticket,
  QrCode,
  HeadphonesIcon,
  Settings,
  LogOut,
  Menu,
} from 'lucide-react';

const navItems = [
  { to: '/host/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/host/club-profile', icon: Users, label: 'Club Profile' },
  { to: '/host/recruitment', icon: UserPlus, label: 'Recruitment' },
  { to: '/host/applicants', icon: ClipboardList, label: 'Applicants' },
  { to: '/host/registrations', icon: CreditCard, label: 'Registrations' },
  { to: '/host/tickets-certs', icon: Ticket, label: 'Tickets & Certs' },
  { to: '/host/scanner', icon: QrCode, label: 'QR Scanner' },
  { to: '/host/support', icon: HeadphonesIcon, label: 'Support' },
];

function HostSidebar() {
  const { logout } = useAuth();
  const { isCollapsed, setIsCollapsed, toggleSidebar } = useSidebar();
  const lastHoverCollapseAtRef = useRef(0);

  const canHoverDesktop = () =>
    window.innerWidth > 768 &&
    (!window.matchMedia || window.matchMedia('(hover: hover)').matches);

  const handleOptionsMouseEnter = () => {
    if (isCollapsed && canHoverDesktop()) {
      setIsCollapsed(false);
    }
  };

  const handleHamburgerMouseEnter = () => {
    if (!isCollapsed && canHoverDesktop()) {
      lastHoverCollapseAtRef.current = Date.now();
      setIsCollapsed(true);
    }
  };

  const handleHamburgerClick = () => {
    if (Date.now() - lastHoverCollapseAtRef.current < 450) {
      return;
    }
    toggleSidebar();
  };

  const handleLogout = () => {
    logout();
  };

  const handleMobileNavClick = () => {
    if (window.innerWidth <= 768) {
      setIsCollapsed(true);
    }
  };

  return (
    <aside className={`host-sidebar ${isCollapsed ? 'host-sidebar--collapsed' : ''}`}>
      <div className="host-sidebar__brand">
        <button
          className="host-sidebar__hamburger-btn"
          onClick={handleHamburgerClick}
          onMouseEnter={handleHamburgerMouseEnter}
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={isCollapsed ? "Expand sidebar" : "Hover or click to collapse"}
          id="host-sidebar-hamburger"
        >
          <Menu size={22} strokeWidth={2} />
        </button>

        {
          !isCollapsed && (
            <div className="host-sidebar__brand-title">
              <CluboraMark />
              <span className="host-sidebar__brand-text">Clubora</span>
            </div>
          )
        }
      </div >

      <nav className="host-sidebar__nav" onMouseEnter={handleOptionsMouseEnter}>
        <ul className="host-sidebar__nav-list">
          {navItems.map((item) => (
            <li key={item.to} className="host-sidebar__nav-item">
              <NavLink
                to={item.to}
                onClick={handleMobileNavClick}
                title={isCollapsed ? item.label : undefined}
                className={({ isActive }) =>
                  `host-sidebar__nav-link${isActive ? ' host-sidebar__nav-link--active' : ''}`
                }
              >
                <item.icon className="host-sidebar__nav-icon" size={20} strokeWidth={1.8} />
                {!isCollapsed && <span className="host-sidebar__nav-label">{item.label}</span>}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="host-sidebar__footer" onMouseEnter={handleOptionsMouseEnter}>
        <NavLink
          to="/host/settings"
          onClick={handleMobileNavClick}
          title={isCollapsed ? "Settings" : undefined}
          className={({ isActive }) =>
            `host-sidebar__nav-link${isActive ? ' host-sidebar__nav-link--active' : ''}`
          }
        >
          <Settings className="host-sidebar__nav-icon" size={20} strokeWidth={1.8} />
          {!isCollapsed && <span className="host-sidebar__nav-label">Settings</span>}
        </NavLink>

        <div className="host-sidebar__divider" />

        <button
          className="host-sidebar__logout"
          onClick={handleLogout}
          title={isCollapsed ? "Logout" : undefined}
        >
          <LogOut className="host-sidebar__nav-icon" size={20} strokeWidth={1.8} />
          {!isCollapsed && <span className="host-sidebar__nav-label">Logout</span>}
        </button>
      </div>
    </aside >
  );
}

export default HostSidebar;
