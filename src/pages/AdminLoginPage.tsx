import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
// @ts-ignore
import { supabase } from '@/db/supabase';
import { toast } from 'sonner';
import { Shield, Mail, Lock, ArrowRight, AlertCircle, ArrowLeft, Loader2 } from 'lucide-react';

export default function AdminLoginPage() {
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError('');
    setLoading(true);

    try {
      // 1️⃣ Direct supabase sign-in (no middleman, faster)
      const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (signInError) {
        setError(signInError.message || 'Invalid credentials');
        setLoading(false);
        return;
      }

      if (!signInData.user) {
        setError('Sign in failed. Please try again.');
        setLoading(false);
        return;
      }

      // 2️⃣ Check admin role - use user from signIn response (no extra getUser call)
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', signInData.user.id)
        .maybeSingle();

      if (profileError) {
        console.error('Profile fetch error:', profileError);
        setError('Could not verify admin status. Please try again.');
        setLoading(false);
        return;
      }

      if (!profile || profile.role !== 'admin') {
        setError('This account does not have admin privileges.');
        await supabase.auth.signOut();
        setLoading(false);
        return;
      }

      // ✅ Success — navigate instantly
      toast.success('Welcome back, admin');
      navigate('/admin');
    } catch (err: any) {
      console.error('Admin login error:', err);
      setError(err.message || 'Something went wrong. Check your network.');
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: `
        radial-gradient(ellipse at 20% 30%, rgba(124,58,237,0.18) 0%, transparent 50%),
        radial-gradient(ellipse at 80% 70%, rgba(192,132,252,0.15) 0%, transparent 50%),
        #0f172a
      `,
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px 16px',
    }}>
      <div style={{ maxWidth: 440, width: '100%' }}>

        <Link to="/" style={{
          display: 'inline-flex', alignItems: 'center', gap: 6,
          color: '#94a3b8', fontSize: 13, textDecoration: 'none',
          marginBottom: 24,
        }}>
          <ArrowLeft size={14} /> Back to homepage
        </Link>

        <div style={{
          background: 'rgba(30,41,59,0.7)', backdropFilter: 'blur(20px)',
          borderRadius: 24, padding: '40px 32px',
          border: '1px solid rgba(255,255,255,0.08)',
          boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
        }}>

          <div style={{ textAlign: 'center', marginBottom: 28 }}>
            <div style={{
              width: 64, height: 64, borderRadius: 18,
              background: 'linear-gradient(135deg,#7c3aed,#c084fc)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 16px',
              boxShadow: '0 12px 32px rgba(124,58,237,0.4)',
            }}>
              <Shield size={28} color="white" />
            </div>
            <h1 style={{
              fontFamily: '"Playfair Display",serif', fontSize: 26, fontWeight: 800, color: 'white', marginBottom: 6,
            }}>
              Admin Portal
            </h1>
            <p style={{ fontSize: 13, color: '#94a3b8' }}>
              Sign in to access the administrator dashboard
            </p>
          </div>

          {error && (
            <div style={{
              background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)',
              borderRadius: 10, padding: '10px 12px', marginBottom: 16,
              display: 'flex', alignItems: 'center', gap: 8,
              color: '#fca5a5', fontSize: 13,
            }}>
              <AlertCircle size={16} /> {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#cbd5e1', marginBottom: 6 }}>
              Email
            </label>
            <div style={{ position: 'relative', marginBottom: 16 }}>
              <Mail size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="admin@pau.edu.ng"
                required
                autoComplete="email"
                style={{
                  width: '100%', padding: '12px 12px 12px 36px',
                  borderRadius: 10, border: '1px solid rgba(255,255,255,0.1)',
                  background: 'rgba(15,23,42,0.5)', color: 'white',
                  fontSize: 14, outline: 'none',
                }}
              />
            </div>

            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#cbd5e1', marginBottom: 6 }}>
              Password
            </label>
            <div style={{ position: 'relative', marginBottom: 24 }}>
              <Lock size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                autoComplete="current-password"
                style={{
                  width: '100%', padding: '12px 12px 12px 36px',
                  borderRadius: 10, border: '1px solid rgba(255,255,255,0.1)',
                  background: 'rgba(15,23,42,0.5)', color: 'white',
                  fontSize: 14, outline: 'none',
                }}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{
                width: '100%', padding: '13px', borderRadius: 12, border: 'none',
                background: 'linear-gradient(135deg,#7c3aed,#c084fc)', color: 'white',
                fontSize: 14, fontWeight: 700, cursor: loading ? 'wait' : 'pointer',
                boxShadow: '0 8px 24px rgba(124,58,237,0.35)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                opacity: loading ? 0.7 : 1,
              }}
            >
              {loading ? <Loader2 size={16} className="animate-spin" /> : <Shield size={16} />}
              {loading ? 'Signing in...' : 'Sign In as Admin'}
              {!loading && <ArrowRight size={16} />}
            </button>
          </form>

          <p style={{ fontSize: 11, color: '#64748b', textAlign: 'center', marginTop: 20 }}>
            🔒 Admin access only. Student accounts use the regular sign-in.
          </p>
        </div>

        <style>{`
          .animate-spin { animation: spin 0.8s linear infinite; }
          @keyframes spin { to { transform: rotate(360deg); } }
        `}</style>
      </div>
    </div>
  );
}