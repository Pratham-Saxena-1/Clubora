import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { SidebarProvider } from './context/SidebarContext';
import ProtectedRoute from './components/ProtectedRoute';
import { isEntryPathname } from './utils/routing';

import HostLayout from './layouts/HostLayout';
import LandingPage from './pages/LandingPage';
import NotFound from './pages/NotFound';
import Login from './pages/Login';
import Signup from './pages/Signup';
import HostDashboard from './pages/HostDashboard';
import HostClubProfile from './pages/HostClubProfile';
import HostRecruitment from './pages/HostRecruitment';
import HostApplicants from './pages/HostApplicants';
import HostRegistrations from './pages/HostRegistrations';
import HostTicketsCerts from './pages/HostTicketsCerts';
import HostScanner from './pages/HostScanner';
import HostSupport from './pages/HostSupport';
import HostSettings from './pages/HostSettings';
import VerifyCertificate from './pages/VerifyCertificate';

import StudentLayout from './layouts/StudentLayout';
import StudentDashboard from './pages/StudentDashboard';
import StudentDiscover from './pages/StudentDiscover';
import StudentClubs from './pages/StudentClubs';
import StudentRecruitments from './pages/StudentRecruitments';
import StudentFeedback from './pages/StudentFeedback';
import StudentSupport from './pages/StudentSupport';
import StudentSettings from './pages/StudentSettings';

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
              )}
                  </HashRouter>
                </SidebarProvider>
        </AuthProvider>
          </ToastProvider>
        </ThemeProvider>
        );
}

        export default App;
