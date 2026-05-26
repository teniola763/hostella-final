import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { AppLayout }   from '@/components/layouts/AppLayout';
import { AdminLayout } from '@/components/layouts/AdminLayout';

// Public pages
import LandingPage           from '@/pages/LandingPage';
import LoginPage             from '@/pages/LoginPage';
import Register              from '@/pages/Register';
import AdminLoginPage        from '@/pages/AdminLoginPage';
import ForgotPasswordPage    from '@/pages/ForgotPasswordPage';

// Onboarding flows
import QuestionnairePage        from '@/pages/QuestionnairePage';
import SuccessPage              from '@/pages/SuccessPage';
import HostelPreferencesPage    from '@/pages/HostelPreferencesPage';
import RoomTypePreferencesPage  from '@/pages/RoomTypePreferencesPage';

// Student app pages
import DashboardPage         from '@/pages/DashboardPage';
import MatchesPage           from '@/pages/MatchesPage';
import MessagesPage          from '@/pages/MessagesPage';
import MyProfilePage         from '@/pages/MyProfilePage';
import MatchProfilePage      from '@/pages/MatchProfilePage';

// Admin pages
import AdminDashboardPage    from '@/pages/AdminDashboardPage';
import AdminStudentsPage     from '@/pages/AdminStudentsPage';
import AdminHostelsPage      from '@/pages/AdminHostelsPage';
import AdminAllocationsPage  from '@/pages/AdminAllocationsPage';
import AdminMatchesPage      from '@/pages/AdminMatchesPage';
import AdminSettingsPage     from '@/pages/AdminSettingsPage';

// Misc
import NotFound              from '@/pages/NotFound';


function Loader() {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ width: 40, height: 40, border: '3px solid #f472b6', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 12px' }} />
        <p style={{ color: '#9ca3af', fontSize: 13 }}>Loading...</p>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    </div>
  );
}

/**
 * Get role instantly from cache OR profile — NO database call
 */
function getRoleFromContext(userId: string | undefined, profile: any): string | null {
  if (!userId) return null;
  // Try sessionStorage first (instant)
  const cached = sessionStorage.getItem(`role_${userId}`);
  if (cached) return cached;
  // Fall back to profile from AuthContext (also instant, no DB call)
  if (profile?.role) {
    sessionStorage.setItem(`role_${userId}`, profile.role);
    return profile.role;
  }
  return null;
}

/**
 * ProtectedRoute - For STUDENT pages only
 */
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, profile, loading } = useAuth();

  if (loading) return <Loader />;
  if (!user) return <Navigate to="/login" replace />;

  const role = getRoleFromContext(user.id, profile);
  // If we don't know the role yet, show loader briefly
  if (!role && !profile) return <Loader />;
  // If admin, redirect to admin dashboard
  if (role === 'admin') return <Navigate to="/admin" replace />;
  return <>{children}</>;
}

/**
 * AdminRoute - For ADMIN pages only
 */
function AdminRoute({ children }: { children: React.ReactNode }) {
  const { user, profile, loading } = useAuth();

  if (loading) return <Loader />;
  if (!user) return <Navigate to="/admin-login" replace />;

  const role = getRoleFromContext(user.id, profile);
  // If we don't know the role yet, show loader briefly
  if (!role && !profile) return <Loader />;
  // If not admin, redirect to student dashboard
  if (role !== 'admin') return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

function AppPage({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute>
      <AppLayout>{children}</AppLayout>
    </ProtectedRoute>
  );
}

function AdminPage({ children }: { children: React.ReactNode }) {
  return (
    <AdminRoute>
      <AdminLayout>{children}</AdminLayout>
    </AdminRoute>
  );
}

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes */}
        <Route path="/"                element={<LandingPage />} />
        <Route path="/login"           element={<LoginPage />} />
        <Route path="/register"        element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/admin-login"     element={<AdminLoginPage />} />

        {/* Onboarding flows (full-screen, no sidebar) */}
        <Route path="/questionnaire"      element={<ProtectedRoute><QuestionnairePage /></ProtectedRoute>} />
        <Route path="/success"            element={<ProtectedRoute><SuccessPage /></ProtectedRoute>} />
        <Route path="/hostel-preferences" element={<ProtectedRoute><HostelPreferencesPage /></ProtectedRoute>} />
        <Route path="/room-preferences"   element={<ProtectedRoute><RoomTypePreferencesPage /></ProtectedRoute>} />

        {/* Student app (with sidebar) */}
        <Route path="/dashboard"       element={<AppPage><DashboardPage /></AppPage>} />
        <Route path="/matches"         element={<AppPage><MatchesPage /></AppPage>} />
        <Route path="/messages"        element={<AppPage><MessagesPage /></AppPage>} />
        <Route path="/profile"         element={<AppPage><MyProfilePage /></AppPage>} />
        <Route path="/profile/:userId" element={<AppPage><MatchProfilePage /></AppPage>} />

        {/* Admin routes */}
        <Route path="/admin"             element={<AdminPage><AdminDashboardPage /></AdminPage>} />
        <Route path="/admin/students"    element={<AdminPage><AdminStudentsPage /></AdminPage>} />
        <Route path="/admin/hostels"     element={<AdminPage><AdminHostelsPage /></AdminPage>} />
        <Route path="/admin/allocations" element={<AdminPage><AdminAllocationsPage /></AdminPage>} />
        <Route path="/admin/matches"     element={<AdminPage><AdminMatchesPage /></AdminPage>} />
        <Route path="/admin/settings"    element={<AdminPage><AdminSettingsPage /></AdminPage>} />

        {/* Catch-all 404 */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}