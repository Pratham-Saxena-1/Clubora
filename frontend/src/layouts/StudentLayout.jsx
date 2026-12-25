import { Outlet } from 'react-router-dom';
import StudentSidebar from '../components/StudentSidebar';
import StudentTopBar from '../components/StudentTopBar';
import { useSidebar } from '../context/SidebarContext';

function StudentLayout() {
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
      <StudentSidebar />
      <StudentTopBar />
      <main className={`host-layout__main ${isCollapsed ? 'host-layout__main--collapsed' : ''}`}>
        <Outlet />
      </main>
    </div>
  );
}

export default StudentLayout;
