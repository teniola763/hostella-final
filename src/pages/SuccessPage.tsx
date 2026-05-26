import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/lib/theme';
// @ts-ignore
import { supabase } from '@/db/supabase';
import { Sparkles, ArrowRight, Home } from 'lucide-react';

export default function SuccessPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const t = useThemeTokens();
  const [tags, setTags] = useState<string[]>([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    if (!user) return;
    supabase.from('questionnaire_responses').select('personality_tags').eq('user_id', user.id).maybeSingle()
      .then(({ data }: { data: any }) => { if (data?.personality_tags) setTags(data.personality_tags); });
  }, [user]);

  return (
    <div style={{
      minHeight: '100vh', background: t.pageBg,
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '32px 16px',
    }}>
      <div style={{
        maxWidth: 480, width: '100%',
        background: 'rgba(255,255,255,0.85)', backdropFilter: 'blur(20px)',
        borderRadius: 28, padding: '48px 32px', textAlign: 'center',
        border: `1px solid ${t.border}`, boxShadow: '0 12px 40px rgba(0,0,0,0.06)',
        opacity: mounted ? 1 : 0, transform: mounted ? 'none' : 'translateY(20px)',
        transition: 'all 0.6s cubic-bezier(0.34, 1.56, 0.64, 1)',
      }}>
        <div style={{
          width: 72, height: 72, borderRadius: 22, background: t.buttonGrad,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          margin: '0 auto 24px', boxShadow: `0 8px 24px ${t.shadow}`,
          animation: mounted ? 'pulse 2s ease-in-out infinite' : 'none',
        }}>
          <Sparkles size={32} color="white" />
        </div>

        <h1 style={{
          fontFamily: '"Playfair Display",serif', fontSize: 28, fontWeight: 800,
          color: t.textPrimary, marginBottom: 12,
        }}>
          Quiz Complete! {t.emoji}
        </h1>
        <p style={{ color: '#6b7280', fontSize: 14, marginBottom: 28, lineHeight: 1.6 }}>
          Your personality profile is saved. One more step — let us know which hostels you'd consider so we can find the perfect roommate match.
        </p>

        {tags.length > 0 && (
          <>
            <p style={{ fontSize: 11, fontWeight: 700, color: '#9ca3af', letterSpacing: 1.5, marginBottom: 12, textTransform: 'uppercase' }}>
              Your personality tags
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginBottom: 28 }}>
              {tags.map((tag, i) => (
                <span key={i} style={{
                  background: t.primaryBg, color: t.primary,
                  padding: '6px 14px', borderRadius: 100, fontSize: 12, fontWeight: 600,
                }}>{tag}</span>
              ))}
            </div>
          </>
        )}

        <button
          onClick={() => navigate('/hostel-preferences')}
          style={{
            width: '100%', padding: '14px', borderRadius: 14, border: 'none',
            background: t.buttonGrad, color: 'white',
            fontSize: 15, fontWeight: 700, cursor: 'pointer',
            boxShadow: `0 8px 24px ${t.shadow}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
          }}
        >
          <Home size={16} /> Pick Your Hostels <ArrowRight size={16} />
        </button>
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.05); }
        }
      `}</style>
    </div>
  );
}