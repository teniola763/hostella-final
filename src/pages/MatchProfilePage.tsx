import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/lib/theme';
// @ts-ignore
import { supabase } from '@/db/supabase';
import {
  Phone, AtSign, Home, Sparkles, Heart,
  ArrowLeft, Music, Lock,
} from 'lucide-react';

const HOSTEL_NAMES: Record<string, string> = {
  'trinity':'Trinity','pearl':'Pearl','queen-mary':'Queen Mary',
  'cooperative-queens':'Cooperative Queens','redwood':'Redwood',
  'cedar':'Cedar','trezadel':'Trezadel',
  'edc-boys':'EDC Boys','emerald':'Emerald','amethyst':'Amethyst',
  'faith':'Faith','pod':'Pod','cooperative-kings':'Cooperative Kings',
};

export default function MatchProfilePage() {
  const { userId } = useParams<{ userId: string }>();
  const { user } = useAuth();
  const t = useThemeTokens();
  const navigate = useNavigate();

  const [profile, setProfile] = useState<any>(null);
  const [hostelPrefs, setHostelPrefs] = useState<string[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [isMatched, setIsMatched] = useState(false);
  const [matchScore, setMatchScore] = useState<number | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    if (!userId || !user) return;

    supabase.from('profiles').select('*').eq('id', userId).maybeSingle()
      .then(({ data }: { data: any }) => setProfile(data));

    supabase.from('hostel_preferences').select('hostel_ids').eq('user_id', userId).maybeSingle()
      .then(({ data }: { data: any }) => { if (data?.hostel_ids) setHostelPrefs(data.hostel_ids); });

    supabase.from('questionnaire_responses').select('personality_tags').eq('user_id', userId).maybeSingle()
      .then(({ data }: { data: any }) => { if (data?.personality_tags) setTags(data.personality_tags); });

    supabase.from('matches').select('mutual_match, score').eq('user_id', user.id).eq('matched_user_id', userId).maybeSingle()
      .then(({ data }: { data: any }) => {
        if (data) {
          setIsMatched(!!data.mutual_match);
          setMatchScore(data.score);
        }
      });
  }, [userId, user]);

  if (!profile) return (
    <div style={{ minHeight: '100vh', background: t.pageBg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <p style={{ color: t.textMuted, fontSize: 14 }}>Loading profile...</p>
    </div>
  );

  const initials = (profile.full_name || '').split(' ').map((n:string)=>n[0]).join('').toUpperCase().slice(0,2);
  const isFemale = profile.gender === 'female';
  const partnerGradient = isFemale
    ? 'linear-gradient(135deg, #f472b6 0%, #fb7185 50%, #f9a8d4 100%)'
    : 'linear-gradient(135deg, #3b82f6 0%, #38bdf8 50%, #60a5fa 100%)';
  const partnerShadow = isFemale ? 'rgba(244,114,182,0.25)' : 'rgba(59,130,246,0.25)';

  return (
    <div style={{ minHeight: '100vh', background: t.pageBg, padding: '24px 16px 100px' }}>
      <div style={{ maxWidth: 720, margin: '0 auto' }}>

        <button onClick={() => navigate(-1)} style={{
          display: 'flex', alignItems: 'center', gap: 6, padding: '8px 14px',
          borderRadius: 100, border: 'none', background: 'rgba(255,255,255,0.7)',
          backdropFilter: 'blur(10px)', cursor: 'pointer',
          color: t.textPrimary, fontSize: 13, fontWeight: 600, marginBottom: 16,
        }}>
          <ArrowLeft size={14} /> Back
        </button>

        <div style={{
          background: partnerGradient, borderRadius: 28, padding: '40px 28px 80px',
          position: 'relative', overflow: 'hidden', marginBottom: 100,
          boxShadow: `0 20px 60px ${partnerShadow}`,
          opacity: mounted ? 1 : 0, transform: mounted ? 'none' : 'translateY(12px)',
          transition: 'all 0.5s ease',
        }}>
          <div style={{ position: 'absolute', right: -60, top: -60, width: 200, height: 200, borderRadius: '50%', background: 'rgba(255,255,255,0.08)' }} />
          <div style={{ position: 'absolute', left: -40, bottom: 60, width: 160, height: 160, borderRadius: '50%', background: 'rgba(255,255,255,0.06)' }} />

          {matchScore !== null && (
            <div style={{
              position: 'absolute', top: 20, right: 20, zIndex: 2,
              background: 'rgba(255,255,255,0.25)', backdropFilter: 'blur(10px)',
              border: '1px solid rgba(255,255,255,0.3)', borderRadius: 100,
              padding: '6px 14px', color: 'white', fontSize: 12, fontWeight: 700,
              display: 'flex', alignItems: 'center', gap: 6,
            }}>
              <Sparkles size={12} /> {matchScore}% Match
            </div>
          )}

          <div style={{ position: 'relative', zIndex: 1, color: 'white', textAlign: 'center', marginTop: 20 }}>
            <h1 style={{ fontFamily: '"Playfair Display",serif', fontSize: 'clamp(26px,4vw,34px)', fontWeight: 800, marginBottom: 6 }}>
              {profile.full_name}
            </h1>
            <p style={{ fontSize: 14, opacity: 0.92, marginBottom: 4 }}>
              {profile.department}
            </p>
            <p style={{ fontSize: 13, opacity: 0.78 }}>
              {profile.year ? `${profile.year}00 Level` : ''}
            </p>
          </div>
        </div>

        <div style={{ position: 'relative', marginTop: -160, marginBottom: 24, display: 'flex', justifyContent: 'center' }}>
          <div style={{
            width: 140, height: 140, borderRadius: '50%',
            background: profile.avatar_url
              ? `url(${profile.avatar_url}) center / cover`
              : partnerGradient,
            border: '5px solid white',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 42, fontWeight: 800, color: 'white',
            boxShadow: `0 12px 32px ${partnerShadow}`,
          }}>
            {!profile.avatar_url && initials}
          </div>
        </div>

        {profile.bio && (
          <div style={{
            background: 'rgba(255,255,255,0.85)', backdropFilter: 'blur(20px)',
            borderRadius: 20, padding: '20px 24px', marginBottom: 16,
            border: `1px solid ${t.border}`,
          }}>
            <p style={{
              fontSize: 15, color: t.textPrimary, lineHeight: 1.6, fontStyle: 'italic',
              textAlign: 'center',
            }}>
              "{profile.bio}"
            </p>
          </div>
        )}

        {profile.hobbies && profile.hobbies.length > 0 && (
          <div style={{
            background: 'rgba(255,255,255,0.85)', backdropFilter: 'blur(20px)',
            borderRadius: 20, padding: '24px', marginBottom: 16,
            border: `1px solid ${t.border}`,
          }}>
            <h2 style={{
              fontFamily: '"Playfair Display",serif', fontSize: 16, fontWeight: 700,
              color: t.textPrimary, marginBottom: 14,
            }}>
              Hobbies & Interests
            </h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {profile.hobbies.map((h: string, i: number) => (
                <span key={i} style={{
                  background: t.tagColors[i % t.tagColors.length], color: t.primaryDark,
                  padding: '7px 14px', borderRadius: 100, fontSize: 13, fontWeight: 600,
                }}>{h}</span>
              ))}
            </div>
          </div>
        )}

        {tags.length > 0 && (
          <div style={{
            background: 'rgba(255,255,255,0.85)', backdropFilter: 'blur(20px)',
            borderRadius: 20, padding: '24px', marginBottom: 16,
            border: `1px solid ${t.border}`,
          }}>
            <h2 style={{
              fontFamily: '"Playfair Display",serif', fontSize: 16, fontWeight: 700,
              color: t.textPrimary, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8,
            }}>
              <Sparkles size={18} color={t.primary} /> Personality Profile
            </h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {tags.map((tag, i) => (
                <span key={i} style={{
                  background: t.primaryBg, color: t.primary,
                  padding: '7px 14px', borderRadius: 100, fontSize: 13, fontWeight: 600,
                  border: `1px solid ${t.border}`,
                }}>{tag}</span>
              ))}
            </div>
          </div>
        )}

        {hostelPrefs.length > 0 && (
          <div style={{
            background: 'rgba(255,255,255,0.85)', backdropFilter: 'blur(20px)',
            borderRadius: 20, padding: '24px', marginBottom: 16,
            border: `1px solid ${t.border}`,
          }}>
            <h2 style={{
              fontFamily: '"Playfair Display",serif', fontSize: 16, fontWeight: 700,
              color: t.textPrimary, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8,
            }}>
              <Home size={18} color={t.primary} /> Preferred Hostels
            </h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {hostelPrefs.map(id => (
                <span key={id} style={{
                  background: t.primaryBg2, color: t.primaryDark,
                  padding: '7px 14px', borderRadius: 100, fontSize: 13, fontWeight: 600,
                }}>{HOSTEL_NAMES[id] || id}</span>
              ))}
            </div>
          </div>
        )}

        <div style={{
          background: 'rgba(255,255,255,0.85)', backdropFilter: 'blur(20px)',
          borderRadius: 20, padding: '24px', marginBottom: 16,
          border: `1px solid ${t.border}`,
        }}>
          <h2 style={{
            fontFamily: '"Playfair Display",serif', fontSize: 16, fontWeight: 700,
            color: t.textPrimary, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8,
          }}>
            <Heart size={18} color={t.primary} /> Contact & Social
          </h2>

          {!isMatched ? (
            <div style={{
              padding: '20px', background: t.primaryBg, borderRadius: 14, textAlign: 'center',
              border: `1px dashed ${t.primary}50`,
            }}>
              <Lock size={24} color={t.primary} style={{ margin: '0 auto 8px', display: 'block' }} />
              <p style={{ fontSize: 13, color: t.textPrimary, fontWeight: 600, marginBottom: 4 }}>
                Contact info is private
              </p>
              <p style={{ fontSize: 12, color: t.textMuted }}>
                Once you both accept the match, you'll see {profile.full_name?.split(' ')[0]}'s contact info.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[
                { icon: <Phone size={16} />,  label: 'Phone',     value: profile.phone },
                { icon: <AtSign size={16} />, label: 'Instagram', value: profile.instagram_handle ? `@${profile.instagram_handle}` : null },
                { icon: <Music size={16} />,  label: 'TikTok',    value: profile.tiktok_handle ? `@${profile.tiktok_handle}` : null },
              ].map(({ icon, label, value }) => (
                <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{
                    width: 32, height: 32, borderRadius: 10, background: t.primaryBg,
                    display: 'flex', alignItems: 'center', justifyContent: 'center', color: t.primary,
                    flexShrink: 0,
                  }}>{icon}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 11, color: t.textMuted, fontWeight: 600 }}>{label}</div>
                    <div style={{ fontSize: 14, color: value ? t.textPrimary : t.textMuted, fontWeight: 600 }}>
                      {value || 'Not shared'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}