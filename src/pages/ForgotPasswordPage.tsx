import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '@/contexts/ThemeContext';
// @ts-ignore
import { supabase } from '@/db/supabase';
import { toast } from 'sonner';
import { Mail, ArrowLeft, KeyRound, CheckCircle2, Send, AlertCircle } from 'lucide-react';

export default function ForgotPasswordPage() {
  const { theme } = useTheme();

  const isGirls = theme === 'girls';
  const isBoys  = theme === 'boys';
  const primary   = isGirls ? '#f472b6' : isBoys ? '#3b82f6' : '#a855f7';
  const primary2  = isGirls ? '#fb7185' : isBoys ? '#38bdf8' : '#c084fc';
  const primaryBg = isGirls ? 'rgba(244,114,182,0.10)' : isBoys ? 'rgba(59,130,246,0.10)' : 'rgba(168,85,247,0.10)';
  const pageBg = isGirls
    ? 'linear-gradient(135deg, #fff1f5 0%, #fdf2f8 100%)'
    : isBoys
    ? 'linear-gradient(135deg, #eff6ff 0%, #f0f9ff 100%)'
    : 'linear-gradient(135deg, #faf5ff 0%, #f5f3ff 100%)';

  const [email, setEmail]       = useState('');
  const [loading, setLoading]   = useState(false);
  const [sent, setSent]         = useState(false);
  const [error, setError]       = useState('');

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email.trim()) {
      setError('Please enter your email');
      return;
    }
    if (!email.toLowerCase().endsWith('@pau.edu.ng')) {
      setError('Please use your PAU email address');
      return;
    }

    setLoading(true);

    // Trigger Supabase reset (it will TRY to send email)
    await supabase.auth.resetPasswordForEmail(
      email.trim().toLowerCase(),
      { redirectTo: `${window.location.origin}/login` }
    );

    setLoading(false);
    setSent(true);
    toast.success('Request submitted! 📬');
  };

  return (
    <div style={{
      minHeight: '100vh', background: pageBg, padding: '24px 16px',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <div style={{ maxWidth: 440, width: '100%' }}>

        <Link to="/login" style={{
          display: 'inline-flex', alignItems: 'center', gap: 6,
          padding: '8px 14px', borderRadius: 100, border: 'none',
          background: 'rgba(255,255,255,0.7)', backdropFilter: 'blur(10px)',
          color: '#1a1a2e', fontSize: 13, fontWeight: 600,
          marginBottom: 20, textDecoration: 'none',
        }}>
          <ArrowLeft size={14} /> Back to login
        </Link>

        <div style={{
          background: 'rgba(255,255,255,0.85)', backdropFilter: 'blur(20px)',
          borderRadius: 28, padding: '40px 32px',
          border: `1px solid ${primary}20`,
          boxShadow: `0 12px 40px ${primary}15`,
        }}>

          {sent ? (
            <div style={{ textAlign: 'center' }}>
              <div style={{
                width: 80, height: 80, borderRadius: '50%',
                background: `linear-gradient(135deg,${primary},${primary2})`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                margin: '0 auto 20px',
                boxShadow: `0 8px 24px ${primary}40`,
                animation: 'bounceIn 0.6s ease',
              }}>
                <CheckCircle2 size={40} color="white" strokeWidth={2.5} />
              </div>

              <h1 style={{
                fontFamily: '"Playfair Display",serif', fontSize: 26, fontWeight: 800,
                color: '#1a1a2e', marginBottom: 12,
              }}>Request submitted!</h1>

              <p style={{ fontSize: 14, color: '#6b7280', lineHeight: 1.6, marginBottom: 20 }}>
                We've received your password reset request for{' '}
                <strong style={{ color: primary }}>{email}</strong>.
              </p>

              <div style={{
                padding: '16px 18px', background: primaryBg, borderRadius: 14,
                border: `1px solid ${primary}30`, marginBottom: 20,
                textAlign: 'left',
              }}>
                <div style={{ display: 'flex', alignItems: 'start', gap: 10, marginBottom: 10 }}>
                  <AlertCircle size={18} color={primary} style={{ flexShrink: 0, marginTop: 2 }} />
                  <div style={{ fontSize: 13, color: '#1a1a2e', fontWeight: 600 }}>What happens next?</div>
                </div>
                <p style={{ fontSize: 12, color: '#6b7280', lineHeight: 1.6, paddingLeft: 28 }}>
                  An admin will verify your identity and send you a reset link.
                  Please contact the hostel office at{' '}
                  <strong style={{ color: primary }}>hostella@pau.edu.ng</strong>{' '}
                  to expedite your request.
                </p>
              </div>

              <button onClick={() => { setSent(false); setEmail(''); }} style={{
                width: '100%', padding: '14px', borderRadius: 14, border: 'none',
                background: 'rgba(0,0,0,0.05)', color: '#1a1a2e',
                fontSize: 14, fontWeight: 600, cursor: 'pointer',
                marginBottom: 8,
              }}>
                Submit Another Request
              </button>

              <Link to="/login" style={{
                display: 'block', padding: '14px', borderRadius: 14,
                background: `linear-gradient(135deg,${primary},${primary2})`,
                color: 'white', fontSize: 14, fontWeight: 700,
                textDecoration: 'none', textAlign: 'center',
                boxShadow: `0 8px 24px ${primary}30`,
              }}>
                Back to Login
              </Link>
            </div>
          ) : (
            <>
              <div style={{ textAlign: 'center', marginBottom: 28 }}>
                <div style={{
                  width: 64, height: 64, borderRadius: 18, background: primaryBg,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  margin: '0 auto 16px', color: primary,
                }}>
                  <KeyRound size={28} />
                </div>
                <h1 style={{
                  fontFamily: '"Playfair Display",serif', fontSize: 28, fontWeight: 800,
                  color: '#1a1a2e', marginBottom: 8,
                }}>Forgot password?</h1>
                <p style={{ fontSize: 14, color: '#6b7280', lineHeight: 1.5 }}>
                  Enter your PAU email and we'll help you reset your password.
                </p>
              </div>

              <form onSubmit={handleReset}>
                <div style={{ marginBottom: 16 }}>
                  <label style={{
                    display: 'block', fontSize: 12, fontWeight: 700, color: '#6b7280',
                    marginBottom: 6, letterSpacing: 0.5,
                  }}>EMAIL</label>
                  <div style={{ position: 'relative' }}>
                    <Mail size={16} style={{
                      position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)',
                      color: '#9ca3af',
                    }} />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => { setEmail(e.target.value); setError(''); }}
                      placeholder="you@pau.edu.ng"
                      autoFocus
                      style={{
                        width: '100%', padding: '14px 14px 14px 42px',
                        borderRadius: 14, border: `1.5px solid ${error ? '#ef4444' : 'rgba(0,0,0,0.1)'}`,
                        background: 'white', fontSize: 14, color: '#1a1a2e',
                        outline: 'none', transition: 'all 0.15s',
                      }}
                    />
                  </div>
                  {error && (
                    <p style={{ fontSize: 12, color: '#ef4444', marginTop: 6 }}>{error}</p>
                  )}
                </div>

                <button type="submit" disabled={loading} style={{
                  width: '100%', padding: '14px', borderRadius: 14, border: 'none',
                  background: `linear-gradient(135deg,${primary},${primary2})`,
                  color: 'white', fontSize: 14, fontWeight: 700, cursor: 'pointer',
                  boxShadow: `0 8px 24px ${primary}30`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                  opacity: loading ? 0.7 : 1,
                  transition: 'all 0.15s',
                }}>
                  {loading ? 'Submitting...' : <>Submit Request <Send size={16} /></>}
                </button>
              </form>

              <p style={{
                fontSize: 13, color: '#6b7280', textAlign: 'center',
                marginTop: 20, lineHeight: 1.5,
              }}>
                Remember your password?{' '}
                <Link to="/login" style={{
                  color: primary, fontWeight: 600, textDecoration: 'none',
                }}>Sign in</Link>
              </p>
            </>
          )}
        </div>
      </div>

      <style>{`
        @keyframes bounceIn {
          0% { transform: scale(0.3); opacity: 0; }
          50% { transform: scale(1.1); }
          70% { transform: scale(0.95); }
          100% { transform: scale(1); opacity: 1; }
        }
      `}</style>
    </div>
  );
}