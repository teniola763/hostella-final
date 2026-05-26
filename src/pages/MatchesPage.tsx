import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
// @ts-ignore
import { supabase } from '@/db/supabase';
import { toast } from 'sonner';
import { Heart, X, MessageCircle, Users, Sparkles, Clock, CheckCircle2 } from 'lucide-react';
import { confirmMutualMatch } from '@/lib/allocation';
import { MatchedRingsBadge } from '@/components/MatchedRingsBadge';
function getInitials(name: string) {
  return name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '?';
}
function CompatibilityArc({ score, primary }: { score: number; primary: string }) {
  const r = 34, c = 2 * Math.PI * r;
  const dash = (score / 100) * c;
  const color = score >= 80 ? '#22c55e' : score >= 60 ? primary : '#f59e0b';
  return (
<svg width={80} height={80} viewBox="0 0 80 80">
<circle cx={40} cy={40} r={r} fill="none" stroke={color} strokeWidth={5} opacity={0.12} />
<circle cx={40} cy={40} r={r} fill="none" stroke={color} strokeWidth={5}
        strokeDasharray={`${dash} ${c}`} strokeLinecap="round"
        transform="rotate(-90 40 40)" style={{ transition: 'stroke-dasharray 1.2s ease' }} />
<text x={40} y={36} textAnchor="middle" fontSize={16} fontWeight={800} fill={color}>{score}</text>
<text x={40} y={50} textAnchor="middle" fontSize={9} fill="#9ca3af">MATCH %</text>
</svg>
  );
}
const HOSTEL_NAMES: Record<string, string> = {
'trinity': 'Trinity', 'pearl': 'Pearl', 'queen-mary': 'Queen Mary',
'cooperative-queens': 'Cooperative Queens', 'redwood': 'Redwood', 'cedar': 'Cedar', 'trezadel': 'Trezadel',
'edc-boys': 'EDC Boys', 'emerald': 'Emerald', 'amethyst': 'Amethyst',
'faith': 'Faith', 'pod': 'Pod', 'cooperative-kings': 'Cooperative Kings',
};
export default function MatchesPage() {
  const { user, profile } = useAuth();
  const { theme } = useTheme();
  const navigate = useNavigate();
  const [pending, setPending]   = useState<any[]>([]);
  const [waiting, setWaiting]   = useState<any[]>([]);
  const [chatting, setChatting] = useState<any[]>([]);
  const [confirmedPending, setConfirmedPending] = useState<any[]>([]);
  const [loading, setLoading]   = useState(true);
  const userProfile = profile as any;
// STAGE 1 celebration: chat unlocked
  const [chatUnlockedInfo, setChatUnlockedInfo] = useState<{
    partnerName: string; partnerId: string;
  } | null>(null);
// STAGE 2 celebration: roommates (with room allocation)
  const [matchedInfo, setMatchedInfo] = useState<{
    partnerName: string; hostelId: string; roomId: string;
  } | null>(null);
  const isGirls = theme === 'girls';
  const isBoys  = theme === 'boys';
  const primary   = isGirls ? '#f472b6' : isBoys ? '#3b82f6' : '#a855f7';
  const primary2  = isGirls ? '#fb7185' : isBoys ? '#38bdf8' : '#c084fc';
  const primaryBg = isGirls ? 'rgba(244,114,182,0.10)' : isBoys ? 'rgba(59,130,246,0.10)' : 'rgba(168,85,247,0.10)';
  const fetchMatches = async () => {
    if (!user) return;
    const { data: myMatches } = await supabase
      .from('matches')
      .select(`*, matched_user:matched_user_id(id,full_name,department,year,gender,avatar_url)`)
      .eq('user_id', user.id)
      .order('score', { ascending: false })
      .limit(30);
    if (!myMatches) { setLoading(false); return; }
    const partnerIds = myMatches.map((m: any) => m.matched_user_id);
    const { data: theirSide } = await supabase
      .from('matches')
      .select('user_id, matched_user_id, status, mutual_match, roommate_confirmed')
      .in('user_id', partnerIds)
      .eq('matched_user_id', user.id);
    const theirMap = new Map<string, any>();
    (theirSide || []).forEach((t: any) => theirMap.set(t.user_id, t));
    const enriched = myMatches.map((m: any) => ({
      ...m,
      theirStatus: theirMap.get(m.matched_user_id)?.status || null,
      theirRoommateConfirmed: theirMap.get(m.matched_user_id)?.roommate_confirmed || false,
    }));
    setPending(enriched.filter((m: any) => m.status === 'pending'));
    setWaiting(enriched.filter((m: any) => m.status === 'accepted' && !m.mutual_match));
    setChatting(enriched.filter((m: any) => m.mutual_match && !m.roommate_confirmed));
    setConfirmedPending(enriched.filter((m: any) => m.roommate_confirmed && !m.theirRoommateConfirmed));
    setLoading(false);
  };
  useEffect(() => { fetchMatches(); }, [user]);
// ─── STAGE 1: Accept to chat ────────────────────
  const handleAccept = async (match: any) => {
    if (!user) return;
    // ⚡ Update my side + check other side IN PARALLEL
    const [_, otherSideRes] = await Promise.all([
      supabase.from('matches').update({ status: 'accepted' }).eq('id', match.id),
      supabase.from('matches').select('*')
        .eq('user_id', match.matched_user_id)
        .eq('matched_user_id', user.id)
        .maybeSingle(),
    ]);
    const otherSide = otherSideRes.data;
    if (otherSide && otherSide.status === 'accepted') {
// Both accepted — UNLOCKS CHATTING (parallel updates)
      await Promise.all([
        supabase.from('matches').update({ mutual_match: true }).eq('id', match.id),
        supabase.from('matches').update({ mutual_match: true }).eq('id', otherSide.id),
      ]);
// 🎉 SHOW STAGE 1 CELEBRATION
      setChatUnlockedInfo({
        partnerName: match.matched_user?.full_name || 'them',
        partnerId: match.matched_user_id,
      });
    } else {
      toast.success('Accepted! Waiting for them to accept too 💌');
    }
    fetchMatches();
  };
  const handleSkip = async (matchId: string) => {
    // ⚡ Optimistic UI update first, DB update in background
    setPending(p => p.filter(x => x.id !== matchId));
    toast.success('Skipped');
    supabase.from('matches').update({ status: 'rejected' }).eq('id', matchId).then(() => {});
  };
// ─── STAGE 2: Confirm roommate ────
  const handleConfirmRoommate = async (match: any) => {
    if (!user) return;
    // ⚡ Update my side + check other side IN PARALLEL
    const [_, otherSideRes] = await Promise.all([
      supabase.from('matches')
        .update({ roommate_confirmed: true, confirmed_at: new Date().toISOString() })
        .eq('id', match.id),
      supabase.from('matches').select('*')
        .eq('user_id', match.matched_user_id)
        .eq('matched_user_id', user.id)
        .maybeSingle(),
    ]);
    const otherSide = otherSideRes.data;
    if (otherSide && otherSide.roommate_confirmed) {
      const result = await confirmMutualMatch(user.id, match.matched_user_id);
      setMatchedInfo({
        partnerName: match.matched_user?.full_name || 'Your roommate',
        hostelId: (result?.hostel_id || 'pending') as string,
        roomId: (result?.room_id || 'TBD') as string,
      });
      toast.success("🎉 You're roommates! Room allocated.");
    } else {
      toast.success(`You confirmed! Waiting for ${match.matched_user?.full_name} to confirm too. 💕`);
    }
    fetchMatches();
  };
  if (loading) return (
<div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
<p style={{ color: '#9ca3af' }}>Loading matches...</p>
</div>
  );
  return (
<div style={{ padding: '32px 32px 100px', maxWidth: 960, margin: '0 auto' }}>
      {/* ── STAGE 1 CELEBRATION: CHAT UNLOCKED ── */}
      {chatUnlockedInfo && (
<div onClick={() => setChatUnlockedInfo(null)} style={{
          position: 'fixed', inset: 0, zIndex: 100,
          background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(10px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16,
          animation: 'fadeIn 0.3s ease',
        }}>
<div style={{ maxWidth: 420, width: '100%' }} onClick={e => e.stopPropagation()}>
<div style={{
              background: `linear-gradient(135deg,${primary},${primary2})`,
              borderRadius: 28, padding: '40px 32px',
              textAlign: 'center', color: 'white',
              boxShadow: `0 24px 60px ${primary}50`,
            }}>
              {/* Animated chat icon */}
<div style={{
                width: 90, height: 90, borderRadius: '50%',
                background: 'rgba(255,255,255,0.18)', backdropFilter: 'blur(10px)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                margin: '0 auto 20px',
                animation: 'pulse 1.5s ease infinite',
              }}>
<MessageCircle size={44} color="white" />
</div>
<div style={{ fontSize: 12, fontWeight: 700, letterSpacing: 2, opacity: 0.9, marginBottom: 8 }}>
                ✨ MUTUAL MATCH ✨
</div>
<h2 style={{
                fontFamily: '"Playfair Display",serif', fontSize: 28, fontWeight: 800,
                marginBottom: 8, lineHeight: 1.2,
              }}>
                It's a match!
</h2>
<p style={{ fontSize: 15, opacity: 0.95, marginBottom: 24, lineHeight: 1.5 }}>
                You and <strong>{chatUnlockedInfo.partnerName}</strong> both accepted.<br/>
                Chat to see if you'd make great roommates 💬
</p>
<div style={{ display: 'flex', gap: 8 }}>
<button onClick={() => setChatUnlockedInfo(null)} style={{
                  flex: 1, padding: '12px', borderRadius: 12, border: '1.5px solid rgba(255,255,255,0.3)',
                  background: 'rgba(255,255,255,0.1)', color: 'white',
                  fontSize: 14, fontWeight: 600, cursor: 'pointer',
                }}>
                  Maybe Later
</button>
<button onClick={() => {
                  setChatUnlockedInfo(null);
                  navigate(`/messages?user=${chatUnlockedInfo.partnerId}`);
                }} style={{
                  flex: 1, padding: '12px', borderRadius: 12, border: 'none',
                  background: 'white', color: primary,
                  fontSize: 14, fontWeight: 700, cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                }}>
<MessageCircle size={15} /> Start Chatting
</button>
</div>
</div>
</div>
<style>{`
            @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
            @keyframes pulse {
              0%, 100% { transform: scale(1); }
              50% { transform: scale(1.08); }
            }
          `}</style>
</div>
      )}
      {/* ── STAGE 2 CELEBRATION: ROOMMATES + ROOM ── */}
      {matchedInfo && (
<div onClick={() => { setMatchedInfo(null); navigate('/dashboard'); }} style={{
          position: 'fixed', inset: 0, zIndex: 100,
          background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(10px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16,
        }}>
<div style={{ maxWidth: 440, width: '100%' }} onClick={e => e.stopPropagation()}>
<MatchedRingsBadge
              yourName={userProfile?.full_name || 'You'}
              partnerName={matchedInfo.partnerName}
              hostelName={HOSTEL_NAMES[matchedInfo.hostelId] || matchedInfo.hostelId}
              roomId={matchedInfo.roomId}
              gender={userProfile?.gender as 'male' | 'female'}
/>
<button onClick={() => { setMatchedInfo(null); navigate('/dashboard'); }} style={{
              width: '100%', marginTop: 16, padding: '14px', borderRadius: 14,
              border: 'none', background: 'rgba(255,255,255,0.95)', color: '#1a1a2e',
              fontSize: 14, fontWeight: 600, cursor: 'pointer',
            }}>View Dashboard</button>
</div>
</div>
      )}
<div style={{ marginBottom: 32 }}>
<h1 style={{ fontFamily: '"Playfair Display",serif', fontSize: 32, fontWeight: 800, color: '#1a1a2e', marginBottom: 6 }}>
          Your Matches
</h1>
<p style={{ color: '#9ca3af', fontSize: 14 }}>
          Accept to chat first, then confirm if you want to be roommates.
</p>
</div>
      {/* ── CHATTING SECTION ── */}
      {chatting.length > 0 && (
<div style={{ marginBottom: 32 }}>
<h2 style={{ fontSize: 14, fontWeight: 700, color: '#6b7280', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
<MessageCircle size={14} /> Chat & Decide ({chatting.length})
</h2>
<div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(280px,1fr))', gap: 16 }}>
            {chatting.map((m: any) => (
<div key={m.id} style={{
                background: 'rgba(255,255,255,0.85)', borderRadius: 20, padding: '20px',
                border: `2px solid ${primary}30`,
                boxShadow: `0 8px 24px ${primary}15`,
              }}>
<div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
<div style={{
                    width: 52, height: 52, borderRadius: '50%',
                    background: `linear-gradient(135deg,${primary},${primary2})`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 16, fontWeight: 800, color: 'white',
                  }}>{getInitials(m.matched_user?.full_name || '')}</div>
<div style={{ flex: 1 }}>
<div style={{ fontWeight: 700, fontSize: 14, color: '#1a1a2e' }}>{m.matched_user?.full_name}</div>
<div style={{ fontSize: 12, color: '#9ca3af' }}>{m.matched_user?.department}</div>
</div>
</div>
<p style={{ fontSize: 12, color: '#6b7280', marginBottom: 12, lineHeight: 1.4 }}>
                  💬 Chat to get to know them, then confirm if you want to be roommates.
</p>
<div style={{ display: 'flex', gap: 6 }}>
<button onClick={() => navigate(`/messages?user=${m.matched_user_id}`)} style={{
                    flex: 1, padding: '10px', borderRadius: 10, border: `1.5px solid ${primary}40`,
                    background: primaryBg, color: primary, fontSize: 12, fontWeight: 700, cursor: 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4,
                  }}>
<MessageCircle size={13} /> Chat
</button>
<button onClick={() => handleConfirmRoommate(m)} style={{
                    flex: 1, padding: '10px', borderRadius: 10, border: 'none',
                    background: `linear-gradient(135deg,${primary},${primary2})`,
                    color: 'white', fontSize: 12, fontWeight: 700, cursor: 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4,
                    boxShadow: `0 4px 12px ${primary}40`,
                  }}>
<CheckCircle2 size={13} /> Be Roommates
</button>
</div>
</div>
            ))}
</div>
</div>
      )}
      {/* ── CONFIRMED PENDING ── */}
      {confirmedPending.length > 0 && (
<div style={{ marginBottom: 32 }}>
<h2 style={{ fontSize: 14, fontWeight: 700, color: '#6b7280', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
<CheckCircle2 size={14} /> You confirmed — waiting on them ({confirmedPending.length})
</h2>
<div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {confirmedPending.map((m: any) => (
<div key={m.id} style={{
                background: 'rgba(255,255,255,0.7)', borderRadius: 14, padding: '12px 16px',
                display: 'flex', alignItems: 'center', gap: 12,
                border: `1.5px solid ${primary}40`,
              }}>
<div style={{
                  width: 38, height: 38, borderRadius: '50%',
                  background: `linear-gradient(135deg,${primary},${primary2})`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 13, fontWeight: 700, color: 'white',
                }}>{getInitials(m.matched_user?.full_name || '')}</div>
<div style={{ flex: 1 }}>
<div style={{ fontWeight: 600, fontSize: 13, color: '#1a1a2e' }}>{m.matched_user?.full_name}</div>
<div style={{ fontSize: 11, color: '#9ca3af' }}>Waiting for them to confirm...</div>
</div>
<button onClick={() => navigate(`/messages?user=${m.matched_user_id}`)} style={{
                  padding: '6px 12px', borderRadius: 10, border: `1px solid ${primary}40`,
                  background: 'transparent', color: primary, fontSize: 11, fontWeight: 600, cursor: 'pointer',
                }}>Nudge them 💌</button>
</div>
            ))}
</div>
</div>
      )}
      {/* ── WAITING ── */}
      {waiting.length > 0 && (
<div style={{ marginBottom: 32 }}>
<h2 style={{ fontSize: 14, fontWeight: 700, color: '#6b7280', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
<Clock size={14} /> Waiting on them to accept ({waiting.length})
</h2>
<div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {waiting.map((m: any) => (
<div key={m.id} style={{
                background: 'rgba(255,255,255,0.7)', borderRadius: 14, padding: '12px 16px',
                display: 'flex', alignItems: 'center', gap: 12,
                border: `1px dashed ${primary}40`,
              }}>
<div style={{
                  width: 38, height: 38, borderRadius: '50%',
                  background: `linear-gradient(135deg,${primary},${primary2})`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 13, fontWeight: 700, color: 'white',
                }}>{getInitials(m.matched_user?.full_name || '')}</div>
<div style={{ flex: 1 }}>
<div style={{ fontWeight: 600, fontSize: 13, color: '#1a1a2e' }}>{m.matched_user?.full_name}</div>
<div style={{ fontSize: 11, color: '#9ca3af' }}>Awaiting their response...</div>
</div>
<div style={{ fontSize: 12, color: primary, fontWeight: 600 }}>{m.score}%</div>
</div>
            ))}
</div>
</div>
      )}
      {/* ── PENDING MATCHES ── */}
      {pending.length === 0 && waiting.length === 0 && chatting.length === 0 && confirmedPending.length === 0 ? (
<div style={{
          background: 'rgba(255,255,255,0.8)', borderRadius: 24, padding: '60px 40px', textAlign: 'center',
          border: '1px solid rgba(0,0,0,0.06)',
        }}>
<div style={{ width: 80, height: 80, borderRadius: '50%', background: primaryBg, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px', color: primary }}>
<Users size={36} />
</div>
<h3 style={{ fontFamily: '"Playfair Display",serif', fontSize: 22, fontWeight: 700, color: '#1a1a2e', marginBottom: 8 }}>No matches yet</h3>
<p style={{ color: '#9ca3af', fontSize: 14 }}>Check back soon — new matches are calculated regularly.</p>
</div>
      ) : (
<>
          {pending.length > 0 && (
<h2 style={{ fontSize: 14, fontWeight: 700, color: '#6b7280', marginBottom: 12 }}>
              Compatible roommates ({pending.length})
</h2>
          )}
<div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(280px,1fr))', gap: 20 }}>
            {pending.map((match: any, idx: number) => {
              const score = match.score || 0;
              const isTop = idx === 0;
              return (
<div key={match.id} style={{
                  background: 'rgba(255,255,255,0.85)', borderRadius: 24, overflow: 'hidden',
                  border: `1px solid ${isTop ? `${primary}30` : 'rgba(0,0,0,0.06)'}`,
                  boxShadow: isTop ? `0 8px 32px ${primary}20` : '0 2px 12px rgba(0,0,0,0.04)',
                }}>
                  {isTop && (
<div style={{ background: `linear-gradient(135deg,${primary},${primary2})`, padding: '4px 12px', display: 'flex', alignItems: 'center', gap: 4 }}>
<Sparkles size={12} color="white" />
<span style={{ fontSize: 11, fontWeight: 700, color: 'white' }}>Best Match</span>
</div>
                  )}
<div style={{ padding: '24px' }}>
<div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20 }}>
<div style={{
                        width: 56, height: 56, borderRadius: '50%', flexShrink: 0,
                        background: `linear-gradient(135deg,${primary},${primary2})`,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 18, fontWeight: 800, color: 'white',
                      }}>{getInitials(match.matched_user?.full_name || '')}</div>
<CompatibilityArc score={score} primary={primary} />
</div>
<h3 style={{ fontFamily: '"Playfair Display",serif', fontSize: 18, fontWeight: 700, color: '#1a1a2e', marginBottom: 4 }}>
                      {match.matched_user?.full_name}
</h3>
<p style={{ fontSize: 13, color: '#9ca3af', marginBottom: 16 }}>{match.matched_user?.department}</p>
<div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 20 }}>
                      {[
                        ['Year of Study', `${match.matched_user?.year}00 Level`],
                        ['Gender', match.matched_user?.gender],
                      ].map(([k, v]) => (
<div key={k} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
<span style={{ color: '#9ca3af' }}>{k}</span>
<span style={{ fontWeight: 600, color: '#374151', textTransform: 'capitalize' }}>{v}</span>
</div>
                      ))}
</div>
<div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
<button onClick={() => handleSkip(match.id)} style={{
                        flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                        padding: '10px', borderRadius: 12, border: '1.5px solid rgba(0,0,0,0.08)',
                        background: 'white', cursor: 'pointer', fontSize: 13, fontWeight: 600, color: '#6b7280',
                      }}>
<X size={15} /> Skip
</button>
<button onClick={() => handleAccept(match)} style={{
                        flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                        padding: '10px', borderRadius: 12, border: 'none',
                        background: `linear-gradient(135deg,${primary},${primary2})`,
                        cursor: 'pointer', fontSize: 13, fontWeight: 600, color: 'white',
                        boxShadow: `0 4px 12px ${primary}35`,
                      }}>
<Heart size={15} /> Accept to Chat
</button>
</div>
<button onClick={() => navigate(`/profile/${match.matched_user_id}`)} style={{
                      width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                      padding: '9px', borderRadius: 12, border: `1.5px solid ${primary}30`,
                      background: primaryBg, cursor: 'pointer', fontSize: 13, fontWeight: 600, color: primary,
                    }}>
<Users size={15} /> View Profile
</button>
</div>
</div>
              );
            })}
</div>
</>
      )}
</div>
  );
}