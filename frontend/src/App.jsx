import { lazy, Suspense } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { SidebarProvider } from './context/SidebarContext';
import ProtectedRoute from './components/ProtectedRoute';
import { isEntryPathname } from './utils/routing';

import LandingPage from './pages/LandingPage';
import NotFound from './pages/NotFound';
import Login from './pages/Login';
import Signup from './pages/Signup';

const VerifyCertificate = lazy(() => import('./pages/VerifyCertificate'));

const HostLayout = lazy(() => import('./layouts/HostLayout'));
const HostDashboard = lazy(() => import('./pages/HostDashboard'));
const HostClubProfile = lazy(() => import('./pages/HostClubProfile'));
const HostRecruitment = lazy(() => import('./pages/HostRecruitment'));
const HostApplicants = lazy(() => import('./pages/HostApplicants'));
const HostRegistrations = lazy(() => import('./pages/HostRegistrations'));
const HostTicketsCerts = lazy(() => import('./pages/HostTicketsCerts'));
const HostScanner = lazy(() => import('./pages/HostScanner'));
const HostSupport = lazy(() => import('./pages/HostSupport'));
const HostSettings = lazy(() => import('./pages/HostSettings'));

const StudentLayout = lazy(() => import('./layouts/StudentLayout'));
const StudentDashboard = lazy(() => import('./pages/StudentDashboard'));
const StudentDiscover = lazy(() => import('./pages/StudentDiscover'));
const StudentClubs = lazy(() => import('./pages/StudentClubs'));
const StudentRecruitments = lazy(() => import('./pages/StudentRecruitments'));
const StudentFeedback = lazy(() => import('./pages/StudentFeedback'));
const StudentSupport = lazy(() => import('./pages/StudentSupport'));
const StudentSettings = lazy(() => import('./pages/StudentSettings'));

function RouteLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        background: 'var(--bg, #191A1C)',
        color: 'var(--text-muted, #B4B7BD)',
        fontFamily: 'var(--font-sans, Inter, sans-serif)',
        fontSize: '0.95rem',
      }}
    >
      Loading workspace...
    </div>
  );
}

function App() {
  const isUnknownDocumentPath =
    typeof window !== 'undefined' && !isEntryPathname(window.location.pathname);

  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <SidebarProvider>
            <HashRouter>
              {isUnknownDocumentPath ? (
                <NotFound />
              ) : (
                  <Suspense fallback={<RouteLoadingFallback />}>
                    <Routes>
                      {/* Public Routes */}
                      <Route path="/" element={<LandingPage />} />
                      <Route path="/login" element={<Login />} />
                      <Route path="/signup" element={<Signup />} />
                      <Route path="/verify/certificate/:id" element={<VerifyCertificate />} />

                          {/* Host Protected Routes */}
                          <Route element={<ProtectedRoute allowedRoles={['Host']} />}>
                            <Route path="/host" element={<Navigate to="/host/dashboard" replace />} />
                            <Route element={<HostLayout />}>
                              <Route path="/host/dashboard" element={<HostDashboard />} />
                              <Route path="/host/club-profile" element={<HostClubProfile />} />
                              <Route path="/host/recruitment" element={<HostRecruitment />} />
                              <Route path="/host/applicants" element={<HostApplicants />} />
                              <Route path="/host/registrations" element={<HostRegistrations />} />
                              <Route path="/host/tickets-certs" element={<HostTicketsCerts />} />
                              <Route path="/host/scanner" element={<HostScanner />} />
                              <Route path="/host/support" element={<HostSupport />} />
                              <Route path="/host/settings" element={<HostSettings />} />
                            </Route>
                          </Route>

                            {/* Student Protected Routes */}
                            <Route element={<ProtectedRoute allowedRoles={['Student']} />}>
                              <Route path="/student" element={<Navigate to="/student/dashboard" replace />} />
                              <Route element={<StudentLayout />}>
                                <Route path="/student/dashboard" element={<StudentDashboard />} />
                                <Route path="/student/discover" element={<StudentDiscover />} />
                                <Route path="/student/clubs" element={<StudentClubs />} />
                                <Route path="/student/recruitments" element={<StudentRecruitments />} />
                                <Route path="/student/feedback" element={<StudentFeedback />} />
                                <Route path="/student/support" element={<StudentSupport />} />
                                <Route path="/student/settings" element={<StudentSettings />} />
                              </Route>
                            </Route>

                        <Route path="*" element={<NotFound />} />
                    </Routes>
                  </Suspense>
              )}
                </HashRouter>
                </SidebarProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;
