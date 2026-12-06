import { createContext, useContext, useState } from 'react';

const SidebarContext = createContext();

export function SidebarProvider({ children }) {
  const [isCollapsed, setIsCollapsed] = useState(() => {
    const saved = localStorage.getItem('sidebar_collapsed');
    // Default to true (only icons visible) as requested, or load preference
    return saved !== null ? saved === 'true' : true;
  });

  const setSidebarCollapsed = (next) => {
    setIsCollapsed((prev) => {
      const value = typeof next === 'function' ? next(prev) : next;
      localStorage.setItem('sidebar_collapsed', String(value));
      return value;
    });
  };

  const toggleSidebar = () => {
    setSidebarCollapsed((prev) => !prev);
  };

  return (
    <SidebarContext.Provider value={{ isCollapsed, setIsCollapsed: setSidebarCollapsed, toggleSidebar }}>
      {children}
    </SidebarContext.Provider>
  );
}

export const useSidebar = () => {
  const context = useContext(SidebarContext);
  if (!context) {
    throw new Error('useSidebar must be used within a SidebarProvider');
  }
  return context;
};
