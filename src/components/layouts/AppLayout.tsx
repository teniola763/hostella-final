import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/lib/theme';
// @ts-ignore
import { supabase } from '@/db/supabase';
import {
  LayoutDashboard, Users, MessageCircle, LogOut,
  Heart, ClipboardList, ChevronRight, User,
} from 'lucide-react';
const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/matches',   icon: Users,           label: 'My Matches' },
  { to: '/messages',  icon: MessageCircle,   label: 'Messages'   },
  { to: '/profile',   icon: User,            label: 'My Profile' },
];
function getInitials(name: string) {
  return name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '?';
}
export function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, profile, loading, signOut } = useAuth();
  const t = useThemeTokens();
  const location = useLocation();
  const navigate = useNavigate();
  const userProfile = profile as any;
  const departmentShort = userProfile?.department
    ? String(userProfile.department).split(' ')[0]
    : 'Student';
// Track whether user has completed BOTH quiz AND hostel preferences
  const [onboardingDone, setOnboardingDone] = useState(true);
  useEffect(() => {
    if (!user) return;
    (async () => {
      const [quiz, prefs] = await Promise.all([
        supabase.from('questionnaire_responses').select('id').eq('user_id', user.id).maybeSingle(),
        supabase.from('hostel_preferences').select('id').eq('user_id', user.id).maybeSingle(),
      ]);
// Only show "Take Quiz" if BOTH are missing - hide if either is done
      setOnboardingDone(!!quiz.data && !!prefs.data);
    })();
  }, [user, location.pathname]);
  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  // 🛡️ Wait for profile to load before rendering — prevents "Student" placeholder flash
  if (loading || !profile) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: t.pageBg }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            width: 40, height: 40,
            border: `3px solid ${t.primary}`,
            borderTopColor: 'transparent',
            borderRadius: '50%',
            animation: 'spin 0.8s linear infinite',
            margin: '0 auto 12px',
          }} />
          <p style={{ color: '#9ca3af', fontSize: 13 }}>Loading...</p>
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
      </div>
    );
  }

  return (
<div style={{ display: 'flex', minHeight: '100vh', background: t.pageBg }}>
<aside style={{
        width: 240, flexShrink: 0, flexDirection: 'column',
        background: 'rgba(255,255,255,0.7)', backdropFilter: 'blur(20px)',
        borderRight: `1px solid ${t.border}`, padding: '24px 0',
        position: 'sticky', top: 0, height: '100vh',
      }} className="hidden md:flex">
<div style={{ padding: '0 20px 32px' }}>
<Link to="/dashboard" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none' }}>
<div style={{
              width: 38, height: 38, borderRadius: 12,
              background: t.ringGrad,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: `0 4px 12px ${t.shadow}`,
            }}>
<Heart size={18} color="white" />
</div>
<span style={{ fontFamily: '"Playfair Display", serif', fontWeight: 700, fontSize: 18, color: t.textPrimary }}>
              Hostella
</span>
</Link>
</div>
<nav style={{ flex: 1, padding: '0 12px', display: 'flex', flexDirection: 'column', gap: 4 }}>
          {navItems.map(({ to, icon: Icon, label }) => {
            const active = location.pathname === to || (to === '/profile' && location.pathname.startsWith('/profile'));
            return (
<Link key={to} to={to} style={{
                display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px',
                borderRadius: 12, textDecoration: 'none', transition: 'all 0.15s',
                background: active ? t.primaryBg : 'transparent',
                color: active ? t.primary : '#6b7280',
                fontWeight: active ? 600 : 400,
                fontSize: 14,
              }}>
<Icon size={18} />
                {label}
                {active && <ChevronRight size={14} style={{ marginLeft: 'auto' }} />}
</Link>
            );
          })}
          {/* Take Quiz link — only shown if user hasn't completed quiz OR hostel preferences */}
          {!onboardingDone && (
<Link to="/questionnaire" style={{
              display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px',
              borderRadius: 12, textDecoration: 'none', transition: 'all 0.15s',
              color: t.primary, fontSize: 14, marginTop: 8,
              background: t.primaryBg2, fontWeight: 600,
              border: `1px dashed ${t.primary}50`,
            }}>
<ClipboardList size={18} />
              Take Quiz
</Link>
          )}
</nav>
<div style={{ padding: '16px 12px 0', borderTop: `1px solid ${t.border}`, margin: '0 12px' }}>
          {profile && (
<Link to="/profile" style={{
              display: 'flex', alignItems: 'center', gap: 10, padding: '10px 8px',
              marginBottom: 4, borderRadius: 10, textDecoration: 'none',
              cursor: 'pointer', transition: 'background 0.15s',
            }}
              onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = t.primaryBg2}
              onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
>
<div style={{
                width: 36, height: 36, borderRadius: '50%',
                background: userProfile?.avatar_url
                  ? `url(${userProfile.avatar_url}) center / cover`
                  : t.ringGrad,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 13, fontWeight: 700, color: 'white', flexShrink: 0,
                border: `2px solid ${t.primary3}`,
              }}>
                {!userProfile?.avatar_url && getInitials(profile.full_name)}
</div>
<div style={{ overflow: 'hidden', flex: 1 }}>
<div style={{ fontSize: 13, fontWeight: 600, color: t.textPrimary, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {profile.full_name}
</div>
<div style={{ fontSize: 11, color: t.textMuted }}>{departmentShort}</div>
</div>
<ChevronRight size={14} color={t.textMuted} />
</Link>
          )}
<button onClick={handleSignOut} style={{
            display: 'flex', alignItems: 'center', gap: 10, padding: '9px 12px', width: '100%',
            borderRadius: 10, border: 'none', background: 'transparent', cursor: 'pointer',
            color: '#9ca3af', fontSize: 13, transition: 'all 0.15s',
          }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(239,68,68,0.06)'; (e.currentTarget as HTMLElement).style.color = '#ef4444'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent'; (e.currentTarget as HTMLElement).style.color = '#9ca3af'; }}
>
<LogOut size={16} /> Sign Out
</button>
</div>
</aside>
<main style={{ flex: 1, overflowY: 'auto', minHeight: '100vh' }}>{children}</main>
<div className="md:hidden" style={{
        position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 50,
        background: 'rgba(255,255,255,0.9)', backdropFilter: 'blur(20px)',
        borderTop: `1px solid ${t.border}`,
        display: 'flex', justifyContent: 'space-around', padding: '8px 0 max(8px,env(safe-area-inset-bottom))',
      }}>
        {navItems.map(({ to, icon: Icon, label }) => {
          const active = location.pathname === to || (to === '/profile' && location.pathname.startsWith('/profile'));
          return (
<Link key={to} to={to} style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3,
              padding: '4px 12px', borderRadius: 10, textDecoration: 'none',
              color: active ? t.primary : '#9ca3af', transition: 'all 0.15s',
            }}>
<Icon size={20} />
<span style={{ fontSize: 10, fontWeight: active ? 600 : 400 }}>{label}</span>
</Link>
          );
        })}
</div>
</div>
  );
}