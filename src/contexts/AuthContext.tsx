import {
  createContext, useContext, useEffect, useState, type ReactNode,
} from 'react';
import { supabase } from '@/db/supabase';
import type { User as SupabaseUser } from '@supabase/supabase-js';
import type { User } from '@/types/types';
import { toast } from 'sonner';

export interface PendingProfile {
  full_name: string;
  student_id: string;
  department: string;
  year: string;
  gender: string;
}

export async function getProfile(userId: string): Promise<User | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();
  if (error) { console.error('Profile fetch error:', error); return null; }
  return data;
}

interface AuthContextType {
  user: SupabaseUser | null;
  profile: User | null;
  loading: boolean;
  signUp: (email: string, password: string, profile: PendingProfile) => Promise<{ error: Error | null }>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// ─── Helper: Clear all cached user data on signout ────
function clearUserCache() {
  // Clear role cache
  Object.keys(sessionStorage)
    .filter(key => key.startsWith('role_'))
    .forEach(key => sessionStorage.removeItem(key));
  // Clear theme cache
  sessionStorage.removeItem('user_theme');
}

// ─── Helper: Cache role when profile loads ────────────
function cacheRole(userId: string, role: string) {
  sessionStorage.setItem(`role_${userId}`, role);
}

// ─── Helper: Cache theme when profile loads ───────────
function cacheTheme(gender: any) {
  if (gender === 'female') sessionStorage.setItem('user_theme', 'girls');
  else if (gender === 'male') sessionStorage.setItem('user_theme', 'boys');
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser]       = useState<SupabaseUser | null>(null);
  const [profile, setProfile] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshProfile = async () => {
    if (!user) { setProfile(null); return; }
    const p = await getProfile(user.id);
    setProfile(p);
    if ((p as any)?.role) cacheRole(user.id, (p as any).role);
    if ((p as any)?.gender) cacheTheme((p as any).gender);
  };

  useEffect(() => {
    supabase.auth.getSession()
      .then(({ data: { session } }) => {
        setUser(session?.user ?? null);
        if (session?.user) {
          getProfile(session.user.id).then(p => {
            setProfile(p);
            if ((p as any)?.role && session.user) cacheRole(session.user.id, (p as any).role);
            if ((p as any)?.gender) cacheTheme((p as any).gender);
          });
        }
      })
      .catch((e: Error) => toast.error(`Session error: ${e.message}`))
      .finally(() => setLoading(false));

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const u = session?.user ?? null;
      setUser(u);
      if (u) {
        getProfile(u.id).then(p => {
          setProfile(p);
          if ((p as any)?.role) cacheRole(u.id, (p as any).role);
          if ((p as any)?.gender) cacheTheme((p as any).gender);
        });
      } else {
        setProfile(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const signUp = async (email: string, password: string, pending: PendingProfile) => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: pending.full_name } },
      });
      if (error) throw error;

      // Save profile to DB immediately
      if (data.user) {
        await supabase.from('profiles').upsert({
          id:         data.user.id,
          full_name:  pending.full_name,
          student_id: pending.student_id,
          department: pending.department,
          year:       pending.year,
          gender:     pending.gender,
          role:       'user',
        });
        // Cache role and theme immediately
        cacheRole(data.user.id, 'user');
        cacheTheme(pending.gender);
      }
      return { error: null };
    } catch (e) {
      return { error: e as Error };
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      return { error: null };
    } catch (e) {
      return { error: e as Error };
    }
  };

  const signOut = async () => {
    // 🧹 Clear ALL cached user data before signing out
    clearUserCache();
    // Also clear the data-theme attribute so next user doesn't briefly see old theme
    document.documentElement.removeAttribute('data-theme');
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, signUp, signIn, signOut, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}