import { useRef } from 'react';
import CluboraMark from './CluboraMark';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSidebar } from '../context/SidebarContext';
import { MenuIcon, PortalIcon } from './PortalIcons';

function SidebarLink({ item, collapsed, onClick }) {
  return (
    <NavLink
      to={item.to}
      onClick={onClick}
      aria-label={item.label}
      title={collapsed ? item.label : undefined}
      className="host-sidebar__nav-link"
    >
      <PortalIcon name={item.icon} />
      {!collapsed && <span className="host-sidebar__nav-label">{item.label}</span>}
    </NavLink>
  );
}

export default function PortalSidebar({ portal, items }) {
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

  const handleMobileNavClick = () => {
    if (window.innerWidth <= 768) {
      setIsCollapsed(true);
    }
  };

  const linkProps = { collapsed: isCollapsed, onClick: handleMobileNavClick };
  const title = portal === 'host' ? 'Host portal' : 'Student portal';

  return (
    <aside id="portal-sidebar" className={`host-sidebar ${isCollapsed ? 'host-sidebar--collapsed' : ''}`}>
      <div className="host-sidebar__brand">
        <button
          type="button"
          className="host-sidebar__hamburger-btn"
          onClick={handleHamburgerClick}
          onMouseEnter={handleHamburgerMouseEnter}
          aria-expanded={!isCollapsed}
          aria-controls="portal-navigation"
          aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={isCollapsed ? 'Expand sidebar' : 'Hover or click to collapse'}
          id={`${portal}-sidebar-hamburger`}
        >
          <MenuIcon />
        </button>
        {!isCollapsed && (
          <div className="host-sidebar__brand-title">
            <CluboraMark />
            <span className="host-sidebar__brand-text">Clubora<span className="campus-perch" /></span>
          </div>
        )}
      </div>

      <nav id="portal-navigation" className="host-sidebar__nav" aria-label={title} onMouseEnter={handleOptionsMouseEnter}>
        <div className="host-sidebar__caption" aria-hidden="true">{!isCollapsed && title}</div>
        <ul className="host-sidebar__nav-list">
          {items.map(item => (
            <li key={item.to}>
              <SidebarLink item={item} {...linkProps} />
            </li>
          ))}
        </ul>
        <div className="host-sidebar__landscape" aria-hidden="true" />
      </nav>

      <div className="host-sidebar__footer" onMouseEnter={handleOptionsMouseEnter}>
        <SidebarLink item={{ to: `/${portal}/support`, label: 'Support', icon: 'support' }} {...linkProps} />
        <SidebarLink item={{ to: `/${portal}/settings`, label: 'Settings', icon: 'settings' }} {...linkProps} />
        <button type="button" className="host-sidebar__logout" onClick={() => logout()}
          aria-label="Logout" title={isCollapsed ? 'Logout' : undefined}>
          <PortalIcon name="logout" />
          {!isCollapsed && <span className="host-sidebar__nav-label">Logout</span>}
        </button>
      </div>
    </aside>
  );
}
