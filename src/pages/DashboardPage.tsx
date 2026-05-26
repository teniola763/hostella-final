import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
// @ts-ignore
import { supabase } from '@/db/supabase';
import { Button } from '@/components/ui/button';
import { RoomLayout } from '@/components/RoomLayout';
import { Users, Heart, MessageCircle, Sparkles, ArrowRight, ClipboardList, TrendingUp, Home } from 'lucide-react';
import type { Match, QuestionnaireResponse } from '@/types/types';

function getInitials(name: string) {
  return name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '?';
}

function CompatibilityRing({ score }: { score: number }) {
  const r = 22, c = 2 * Math.PI * r;
  const dash = (score / 100) * c;
  return (
    <svg width={56} height={56} viewBox="0 0 56 56">
      <circle cx={28} cy={28} r={r} fill="none" stroke="currentColor" strokeWidth={4} opacity={0.1} />
      <circle cx={28} cy={28} r={r} fill="none" stroke="currentColor" strokeWidth={4}
        strokeDasharray={`${dash} ${c}`} strokeLinecap="round"
        transform="rotate(-90 28 28)" style={{ transition: 'stroke-dasharray 1s ease' }} />
      <text x={28} y={32} textAnchor="middle" fontSize={11} fontWeight={700} fill="currentColor">{score}%</text>
    </svg>
  );
}

const HOSTEL_NAMES: Record<string, string> = {
  'trinity':'Trinity','pearl':'Pearl','queen-mary':'Queen Mary',
  'cooperative-queens':'Cooperative Queens','redwood':'Redwood',
  'cedar':'Cedar','trezadel':'Trezadel',
  'edc-boys':'EDC Boys','emerald':'Emerald','amethyst':'Amethyst',
  'faith':'Faith','pod':'Pod','cooperative-kings':'Cooperative Kings',
};

interface AllocationInfo {
  hostel_id: string;
  room_id: string;
  room_type: string;
  partner_name: string;
}

export default function DashboardPage() {
  const { user, profile, loading } = useAuth();
  const { theme } = useTheme();
  const isGirls = theme === 'girls';
  const isBoys  = theme === 'boys';

  const primary   = isGirls ? '#f472b6' : isBoys ? '#3b82f6' : '#a855f7';
  const primary2  = isGirls ? '#fb7185' : isBoys ? '#38bdf8' : '#c084fc';
  const primaryBg = isGirls ? 'rgba(244,114,182,0.10)' : isBoys ? 'rgba(59,130,246,0.10)' : 'rgba(168,85,247,0.10)';
  const tagColors = isGirls
    ? ['#fce7f3','#fbcfe8','#f9a8d4','#fde8f3']
    : isBoys
    ? ['#dbeafe','#bfdbfe','#93c5fd','#e0f2fe']
    : ['#ede9fe','#ddd6fe','#c4b5fd','#f5f3ff'];

  const [matches, setMatches]         = useState<Match[]>([]);
  const [questionnaire, setQ]         = useState<QuestionnaireResponse | null>(null);
  const [quizLoaded, setQuizLoaded]   = useState(false);
  const [stats, setStats]             = useState({ totalMatches: 0, chatting: 0, topScore: 0 });
  const [allocation, setAllocation]   = useState<AllocationInfo | null>(null);
  const [mounted, setMounted]         = useState(false);

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    if (!user) return;
    (async () => {
      // ⚡ Fire ALL queries in parallel for speed
      const [qRes, top30Res, chattingRes, topRes, allocRes] = await Promise.all([
        supabase.from('questionnaire_responses').select('*').eq('user_id', user.id).maybeSingle(),
        supabase.from('matches')
          .select('status,mutual_match,roommate_confirmed,score')
          .eq('user_id', user.id).order('score', { ascending: false }).limit(30),
        supabase.from('matches')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', user.id).eq('mutual_match', true).eq('roommate_confirmed', false),
        supabase.from('matches')
          .select(`*, matched_user:matched_user_id(id,full_name,department,year,gender)`)
          .eq('user_id', user.id).order('score', { ascending: false }).limit(3),
        supabase.from('allocations')
          .select('hostel_id, room_id, student1_id, student2_id, status')
          .or(`student1_id.eq.${user.id},student2_id.eq.${user.id}`)
          .eq('status', 'allocated').limit(1),
      ]);

      // Questionnaire
      setQ(qRes.data);
      setQuizLoaded(true);

      // Top 30 + chatting stats
      if (top30Res.data) {
        const scores = top30Res.data.map((m: any) => m.score || 0);
        setStats({
          totalMatches: top30Res.data.length,
          chatting: chattingRes.count || 0,
          topScore: scores.length > 0 ? Math.max(...scores) : 0,
        });
      }

      // Top 3 matches preview
      if (topRes.data) setMatches(topRes.data as Match[]);

      // 🏠 ALLOCATION INFO
      const allocList = allocRes.data;
      if (allocList && allocList.length > 0) {
        const alloc = allocList[0];
        const partnerId = alloc.student1_id === user.id ? alloc.student2_id : alloc.student1_id;

        // Fetch partner and room in parallel
        const [partnerRes, roomRes] = await Promise.all([
          supabase.from('profiles').select('full_name').eq('id', partnerId).maybeSingle(),
          supabase.from('room_inventory').select('room_type')
            .eq('hostel_id', alloc.hostel_id).eq('room_id', alloc.room_id).limit(1),
        ]);

        const roomType = roomRes.data && roomRes.data.length > 0 ? roomRes.data[0].room_type : '2-man';

        setAllocation({
          hostel_id: alloc.hostel_id,
          room_id: alloc.room_id,
          room_type: roomType || '2-man',
          partner_name: partnerRes.data?.full_name || 'Your roommate',
        });
      }
    })();
  }, [user]);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const firstName = profile?.full_name?.split(' ')[0] || '';
  const userGender = (profile as any)?.gender;


  // 🛡️ Wait for profile to load before rendering — prevents "Welcome back, Hostella" flash
  if (loading || !profile) {
    return (
      <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            width: 36, height: 36,
            border: `3px solid ${primary}`,
            borderTopColor: 'transparent',
            borderRadius: '50%',
            animation: 'spin 0.8s linear infinite',
            margin: '0 auto 12px',
          }} />
          <p style={{ color: '#9ca3af', fontSize: 13 }}>Loading your dashboard...</p>
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: '32px 32px 100px', maxWidth: 900, margin: '0 auto' }}>

      {/* ── HERO ──────────────────────────────── */}
      <div style={{
        background: `linear-gradient(135deg, ${primary} 0%, ${primary2} 100%)`,
        borderRadius: 24, padding: '36px 40px', marginBottom: 28, color: 'white', position: 'relative', overflow: 'hidden',
        opacity: mounted ? 1 : 0, transform: mounted ? 'none' : 'translateY(16px)',
        transition: 'all 0.5s ease',
      }}>
        <div style={{ position: 'absolute', right: -40, top: -40, width: 180, height: 180, borderRadius: '50%', background: 'rgba(255,255,255,0.1)' }} />
        <div style={{ position: 'absolute', right: 60, bottom: -60, width: 140, height: 140, borderRadius: '50%', background: 'rgba(255,255,255,0.08)' }} />

        <div style={{ position: 'relative', zIndex: 1 }}>
          <p style={{ fontSize: 14, opacity: 0.85, marginBottom: 4 }}>{greeting} ✨</p>
          <h1 style={{ fontFamily: '"Playfair Display",serif', fontSize: 'clamp(24px,4vw,36px)', fontWeight: 800, marginBottom: 8 }}>
            {firstName ? `Welcome back, ${firstName}!` : 'Welcome to Hostella'}
          </h1>
          <p style={{ opacity: 0.8, fontSize: 14, marginBottom: 20 }}>
            Your roommate matching journey at Pan-Atlantic University
          </p>
          {quizLoaded && !questionnaire && (
            <Link to="/questionnaire" style={{
              display: 'inline-flex', alignItems: 'center', gap: 8,
              background: 'rgba(255,255,255,0.2)', backdropFilter: 'blur(10px)',
              color: 'white', padding: '10px 20px', borderRadius: 100, textDecoration: 'none',
              fontSize: 14, fontWeight: 600, border: '1px solid rgba(255,255,255,0.3)',
            }}>
              <ClipboardList size={16} /> Take Personality Quiz <ArrowRight size={14} />
            </Link>
          )}
        </div>
      </div>

      {/* ── STATS ─────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16, marginBottom: 28 }}>
        {[
          { label: 'Total Matches', value: stats.totalMatches,        icon: <TrendingUp size={20} />, delay: '0.1s' },
          { label: 'Chatting',      value: stats.chatting,            icon: <MessageCircle size={20} />, delay: '0.2s' },
          { label: 'Top Match %',   value: stats.topScore + '%',      icon: <Sparkles size={20} />, delay: '0.3s' },
        ].map(({ label, value, icon, delay }) => (
          <div key={label} style={{
            background: 'rgba(255,255,255,0.8)', backdropFilter: 'blur(20px)',
            borderRadius: 20, padding: '24px 20px', border: '1px solid rgba(0,0,0,0.06)',
            boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
            opacity: mounted ? 1 : 0, transform: mounted ? 'none' : 'translateY(12px)',
            transition: `all 0.5s ease ${delay}`,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <div style={{ width: 40, height: 40, borderRadius: 12, background: primaryBg, display: 'flex', alignItems: 'center', justifyContent: 'center', color: primary }}>
                {icon}
              </div>
            </div>
            <div style={{ fontFamily: '"Playfair Display",serif', fontSize: 32, fontWeight: 800, color: '#1a1a2e', lineHeight: 1 }}>{value}</div>
            <div style={{ fontSize: 13, color: '#9ca3af', marginTop: 4 }}>{label}</div>
          </div>
        ))}
      </div>

      {/* ── 🏠 YOUR ROOM CARD ── */}
      {allocation && (
        <div style={{
          marginBottom: 28,
          opacity: mounted ? 1 : 0, transform: mounted ? 'none' : 'translateY(12px)',
          transition: 'all 0.5s ease 0.4s',
        }}>
          <div style={{
            background: 'rgba(255,255,255,0.85)', backdropFilter: 'blur(20px)',
            borderRadius: 20, padding: '20px 24px 16px',
            border: `2px solid ${primary}30`,
            boxShadow: `0 8px 24px ${primary}15`,
            marginBottom: 12,
          }}>
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              marginBottom: 4,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{
                  width: 38, height: 38, borderRadius: 12,
                  background: `linear-gradient(135deg,${primary},${primary2})`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white',
                  boxShadow: `0 4px 12px ${primary}40`,
                }}>
                  <Home size={18} />
                </div>
                <div>
                  <h3 style={{
                    fontFamily: '"Playfair Display",serif', fontSize: 18, fontWeight: 700, color: '#1a1a2e',
                  }}>Your Room</h3>
                  <p style={{ fontSize: 12, color: '#9ca3af', marginTop: 2 }}>
                    Roommate: <strong style={{ color: primary }}>{allocation.partner_name}</strong>
                  </p>
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 11, color: '#9ca3af', fontWeight: 600 }}>HOSTEL</div>
                <div style={{ fontSize: 14, fontWeight: 700, color: '#1a1a2e' }}>
                  {HOSTEL_NAMES[allocation.hostel_id] || allocation.hostel_id}
                </div>
                <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 2 }}>
                  Room <strong style={{ color: primary }}>{allocation.room_id}</strong>
                </div>
              </div>
            </div>
          </div>

          <RoomLayout
            roomType={allocation.room_type as any}
            yourBed={1}
            partnerBed={2}
            occupiedBeds={[]}
            gender={userGender as 'female' | 'male'}
            partnerName={allocation.partner_name?.split(' ')[0] || 'Roommate'}
          />
        </div>
      )}

      {/* ── PERSONALITY TAGS ──────────────────── */}
      {questionnaire?.personality_tags && questionnaire.personality_tags.length > 0 && (
        <div style={{
          background: 'rgba(255,255,255,0.8)', backdropFilter: 'blur(20px)',
          borderRadius: 20, padding: '24px', border: '1px solid rgba(0,0,0,0.06)',
          boxShadow: '0 2px 12px rgba(0,0,0,0.04)', marginBottom: 28,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <Sparkles size={18} color={primary} />
            <span style={{ fontWeight: 700, fontSize: 15, color: '#1a1a2e' }}>Your Personality Profile</span>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {questionnaire.personality_tags.map((tag, i) => (
              <span key={i} style={{
                background: tagColors[i % tagColors.length], color: primary,
                padding: '6px 14px', borderRadius: 100, fontSize: 13, fontWeight: 600,
              }}>{tag}</span>
            ))}
          </div>
        </div>
      )}

      {/* ── TOP MATCHES ───────────────────────── */}
      <div style={{
        background: 'rgba(255,255,255,0.8)', backdropFilter: 'blur(20px)',
        borderRadius: 20, padding: '24px', border: '1px solid rgba(0,0,0,0.06)',
        boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <div>
            <h2 style={{ fontFamily: '"Playfair Display",serif', fontSize: 20, fontWeight: 700, color: '#1a1a2e', marginBottom: 2 }}>Top Matches</h2>
            <p style={{ fontSize: 13, color: '#9ca3af' }}>Your most compatible roommates</p>
          </div>
          <Link to="/matches" style={{
            display: 'inline-flex', alignItems: 'center', gap: 6,
            color: primary, fontSize: 13, fontWeight: 600, textDecoration: 'none',
            padding: '8px 16px', borderRadius: 10, background: primaryBg,
          }}>
            View All <ArrowRight size={14} />
          </Link>
        </div>

        {matches.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 20px' }}>
            <div style={{ width: 64, height: 64, borderRadius: '50%', background: primaryBg, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', color: primary }}>
              <Users size={28} />
            </div>
            <p style={{ fontSize: 15, fontWeight: 600, color: '#1a1a2e', marginBottom: 4 }}>No matches yet</p>
            <p style={{ fontSize: 13, color: '#9ca3af', marginBottom: 20 }}>
              {!questionnaire ? 'Complete the personality quiz to get matched.' : 'Check back soon — matches are being calculated.'}
            </p>
            {quizLoaded && !questionnaire && (
              <Link to="/questionnaire">
                <Button style={{ background: `linear-gradient(135deg,${primary},${primary2})`, border: 'none', color: 'white', borderRadius: 12 }}>
                  Take Quiz Now
                </Button>
              </Link>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {matches.map((match, i) => (
              <div key={match.id} style={{
                display: 'flex', alignItems: 'center', gap: 16, padding: '14px 16px',
                borderRadius: 16, background: i === 0 ? primaryBg : 'rgba(0,0,0,0.02)',
                border: `1px solid ${i === 0 ? `${primary}20` : 'rgba(0,0,0,0.04)'}`,
                transition: 'all 0.2s',
              }}>
                <div style={{
                  width: 44, height: 44, borderRadius: '50%', flexShrink: 0,
                  background: `linear-gradient(135deg,${primary},${primary2})`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 14, fontWeight: 700, color: 'white',
                }}>
                  {getInitials(match.matched_user?.full_name || '')}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, color: '#1a1a2e', fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {match.matched_user?.full_name}
                  </div>
                  <div style={{ fontSize: 12, color: '#9ca3af' }}>
                    {match.matched_user?.department} · Year {match.matched_user?.year}
                  </div>
                </div>
                <div style={{ color: primary, flexShrink: 0 }}>
                  <CompatibilityRing score={match.score} />
                </div>
                <Link to="/messages" style={{
                  flexShrink: 0, width: 36, height: 36, borderRadius: 10,
                  background: primaryBg, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: primary, textDecoration: 'none',
                }}>
                  <MessageCircle size={16} />
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}