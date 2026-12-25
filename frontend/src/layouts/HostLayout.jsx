import { Outlet } from 'react-router-dom';
import HostSidebar from '../components/HostSidebar';
import HostTopBar from '../components/HostTopBar';
import { useSidebar } from '../context/SidebarContext';

function HostLayout() {
  const { isCollapsed, setIsCollapsed } = useSidebar();

  return (
    <div className={`host-layout ink-landscape ${isCollapsed ? 'host-layout--collapsed' : ''}`}>
      {!isCollapsed && (
        <div
          className="host-sidebar__backdrop"
          onClick={() => setIsCollapsed(true)}
          aria-hidden="true"
        />
      )}
      <HostSidebar />
      <HostTopBar />
      <main className={`host-layout__main ${isCollapsed ? 'host-layout__main--collapsed' : ''}`}>
        <Outlet />
      </main>
    </div>
  );
}

export default HostLayout;
