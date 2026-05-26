import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import {
  LayoutDashboard, Users, Building2, Bed, Sparkles,
  Settings, LogOut, Shield, ChevronRight,
} from 'lucide-react';

const adminNav = [
  { to: '/admin',             icon: LayoutDashboard, label: 'Overview' },
  { to: '/admin/students',    icon: Users,           label: 'Students' },
  { to: '/admin/hostels',     icon: Building2,       label: 'Hostels' },
  { to: '/admin/allocations', icon: Bed,             label: 'Allocations' },
  { to: '/admin/matches',     icon: Sparkles,        label: 'Matches' },
  { to: '/admin/settings',    icon: Settings,        label: 'Settings' },
];

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const { profile, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#0f172a' }}>

      {/* Sidebar */}
      <aside style={{
        width: 260, flexShrink: 0, display: 'flex', flexDirection: 'column',
        background: '#1e293b', borderRight: '1px solid rgba(255,255,255,0.06)',
        padding: '24px 0', position: 'sticky', top: 0, height: '100vh',
      }} className="hidden md:flex">

        {/* Logo */}
        <div style={{ padding: '0 24px 28px' }}>
          <Link to="/admin" style={{ display: 'flex', alignItems: 'center', gap: 12, textDecoration: 'none' }}>
            <div style={{
              width: 40, height: 40, borderRadius: 12,
              background: 'linear-gradient(135deg,#7c3aed,#c084fc)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 4px 16px rgba(124,58,237,0.35)',
            }}>
              <Shield size={20} color="white" />
            </div>
            <div>
              <div style={{ fontFamily: '"Playfair Display",serif', fontWeight: 700, fontSize: 17, color: 'white' }}>
                Hostella
              </div>
              <div style={{ fontSize: 10, color: '#94a3b8', letterSpacing: 1.5, fontWeight: 600 }}>
                ADMIN PORTAL
              </div>
            </div>
          </Link>
        </div>

        {/* Section label */}
        <div style={{ padding: '0 24px 8px', fontSize: 10, color: '#64748b', fontWeight: 700, letterSpacing: 1.5 }}>
          NAVIGATION
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, padding: '0 12px', display: 'flex', flexDirection: 'column', gap: 2 }}>
          {adminNav.map(({ to, icon: Icon, label }) => {
            const active = to === '/admin' ? location.pathname === '/admin' : location.pathname.startsWith(to);
            return (
              <Link key={to} to={to} style={{
                display: 'flex', alignItems: 'center', gap: 12, padding: '11px 14px',
                borderRadius: 10, textDecoration: 'none', transition: 'all 0.15s',
                background: active ? 'rgba(124,58,237,0.15)' : 'transparent',
                color: active ? '#c084fc' : '#94a3b8',
                fontWeight: active ? 600 : 500, fontSize: 14,
                borderLeft: active ? '3px solid #c084fc' : '3px solid transparent',
              }}>
                <Icon size={18} />
                {label}
                {active && <ChevronRight size={14} style={{ marginLeft: 'auto' }} />}
              </Link>
            );
          })}
        </nav>

        {/* User section */}
        <div style={{ padding: '16px 12px 0', borderTop: '1px solid rgba(255,255,255,0.06)', margin: '0 12px' }}>
          {profile && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 8px', marginBottom: 4 }}>
              <div style={{
                width: 36, height: 36, borderRadius: '50%',
                background: 'linear-gradient(135deg,#7c3aed,#c084fc)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 13, fontWeight: 700, color: 'white', flexShrink: 0,
              }}>
                {profile.full_name?.[0]?.toUpperCase() || 'A'}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'white' }}>
                  {profile.full_name || 'Admin'}
                </div>
                <div style={{ fontSize: 10, color: '#94a3b8', letterSpacing: 0.5 }}>
                  Administrator
                </div>
              </div>
            </div>
          )}
          <button onClick={handleSignOut} style={{
            display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', width: '100%',
            borderRadius: 10, border: 'none', background: 'transparent', cursor: 'pointer',
            color: '#94a3b8', fontSize: 13, transition: 'all 0.15s',
          }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(239,68,68,0.15)'; (e.currentTarget as HTMLElement).style.color = '#fca5a5'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent'; (e.currentTarget as HTMLElement).style.color = '#94a3b8'; }}
          >
            <LogOut size={16} /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main content - light background */}
      <main style={{ flex: 1, background: '#f8fafc', minHeight: '100vh', overflowY: 'auto' }}>
        {children}
      </main>
    </div>
  );
}