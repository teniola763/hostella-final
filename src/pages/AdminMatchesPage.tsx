import { useEffect, useState } from 'react';
// @ts-ignore
import { supabase } from '@/db/supabase';
import { toast } from 'sonner';
import { Search, Sparkles, Check, X, Trash2, RotateCcw, AlertCircle, MessageCircle, CheckCircle2 } from 'lucide-react';

interface Match {
  id: string;
  user_id: string;
  matched_user_id: string;
  status: string;
  mutual_match: boolean;
  roommate_confirmed: boolean;  // NEW: tracks 2nd-stage confirmation
  score: number;
  created_at?: string;
  user?: any;
  matched_user?: any;
}

// ⚡ Module-level cache — survives navigation
let matchesCache: { data: Match[]; timestamp: number } | null = null;
const CACHE_TTL = 30_000; // 30 seconds

export default function AdminMatchesPage() {
  const [matches, setMatches] = useState<Match[]>(matchesCache?.data || []);
  const [loading, setLoading] = useState(!matchesCache);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [minScore, setMinScore] = useState(0);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchMatches = async (force = false) => {
    // ⚡ Use cache if fresh
    if (!force && matchesCache && Date.now() - matchesCache.timestamp < CACHE_TTL) {
      setMatches(matchesCache.data);
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data } = await supabase
      .from('matches')
      .select(`
        *,
        user:user_id (id, full_name, student_id, gender, avatar_url),
        matched_user:matched_user_id (id, full_name, student_id, gender, avatar_url)
      `)
      .order('score', { ascending: false });
    const result = (data as Match[]) || [];
    setMatches(result);
    matchesCache = { data: result, timestamp: Date.now() };
    setLoading(false);
  };

  useEffect(() => { fetchMatches(); }, []);

  // ── ADMIN ACTIONS ──────────────────────────────────────

  /**
   * APPROVE: Force a match to mutual_match=true AND roommate_confirmed=true.
   * (Admin override skips both consent stages and confirms as roommates)
   * Creates a mirror match record from the other side if missing.
   */
  const handleApprove = async (match: Match) => {
    if (!confirm(`Force confirm ${match.user?.full_name} and ${match.matched_user?.full_name} as roommates?`)) return;
    setActionLoading(match.id);

    // Update this side — both stages
    await supabase.from('matches').update({
      status: 'accepted',
      mutual_match: true,
      roommate_confirmed: true,
      confirmed_at: new Date().toISOString(),
    }).eq('id', match.id);

    // Create / update the mirror
    const { data: mirror } = await supabase
      .from('matches')
      .select('id')
      .eq('user_id', match.matched_user_id)
      .eq('matched_user_id', match.user_id)
      .maybeSingle();

    if (mirror) {
      await supabase.from('matches').update({
        status: 'accepted',
        mutual_match: true,
        roommate_confirmed: true,
        confirmed_at: new Date().toISOString(),
      }).eq('id', mirror.id);
    } else {
      await supabase.from('matches').insert({
        user_id: match.matched_user_id,
        matched_user_id: match.user_id,
        score: match.score,
        status: 'accepted',
        mutual_match: true,
        roommate_confirmed: true,
        confirmed_at: new Date().toISOString(),
      });
    }

    toast.success('Match force-confirmed as roommates ✨');
    setActionLoading(null);
    matchesCache = null;
    fetchMatches(true);
  };

  /**
   * REJECT: Mark match as rejected.
   */
  const handleReject = async (match: Match) => {
    if (!confirm(`Reject this match? ${match.user?.full_name} and ${match.matched_user?.full_name} will be marked as not matched.`)) return;
    setActionLoading(match.id);

    await supabase.from('matches').update({
      status: 'rejected',
      mutual_match: false,
      roommate_confirmed: false,
    }).eq('id', match.id);

    toast.success('Match rejected');
    setActionLoading(null);
    matchesCache = null;
    fetchMatches(true);
  };

  /**
   * RESET: Bring a rejected/accepted match back to pending.
   */
  const handleReset = async (match: Match) => {
    setActionLoading(match.id);
    await supabase.from('matches').update({
      status: 'pending',
      mutual_match: false,
      roommate_confirmed: false,
      confirmed_at: null,
    }).eq('id', match.id);
    toast.success('Match reset to pending');
    setActionLoading(null);
    matchesCache = null;
    fetchMatches(true);
  };

  /**
   * DELETE: Remove match entirely.
   */
  const handleDelete = async (match: Match) => {
    if (!confirm(`Delete this match permanently?`)) return;
    setActionLoading(match.id);
    await supabase.from('matches').delete().eq('id', match.id);
    toast.success('Match deleted');
    setActionLoading(null);
    matchesCache = null;
    fetchMatches(true);
  };

  // ── FILTERING ──────────────────────────────────────────
  const filtered = matches.filter(m => {
    if (filterStatus === 'confirmed' && !m.roommate_confirmed) return false;
    if (filterStatus === 'chatting' && (!m.mutual_match || m.roommate_confirmed)) return false;
    if (filterStatus === 'mutual' && !m.mutual_match) return false;
    if (filterStatus === 'accepted' && (m.status !== 'accepted' || m.mutual_match)) return false;
    if (filterStatus === 'pending' && m.status !== 'pending') return false;
    if (filterStatus === 'rejected' && m.status !== 'rejected') return false;
    if (m.score < minScore) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        m.user?.full_name?.toLowerCase().includes(q) ||
        m.matched_user?.full_name?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  // ── 3-STAGE STATUS BADGE ────────────────────────────
  const statusBadge = (m: Match) => {
    if (m.roommate_confirmed) return { label: 'Roommates ✨', bg: '#d1fae5', color: '#065f46', icon: <CheckCircle2 size={11} /> };
    if (m.mutual_match) return { label: 'Chatting', bg: '#f3e8ff', color: '#6b21a8', icon: <MessageCircle size={11} /> };
    if (m.status === 'accepted') return { label: 'Waiting', bg: '#fef3c7', color: '#92400e', icon: null };
    if (m.status === 'rejected') return { label: 'Rejected', bg: '#fee2e2', color: '#991b1b', icon: null };
    return { label: 'Pending', bg: '#dbeafe', color: '#1e40af', icon: null };
  };

  return (
    <div style={{ padding: '32px 40px', maxWidth: 1400, margin: '0 auto' }}>

      <div style={{ marginBottom: 24 }}>
        <p style={{ fontSize: 13, color: '#64748b', fontWeight: 600, marginBottom: 4 }}>MATCHES</p>
        <h1 style={{ fontFamily: '"Playfair Display",serif', fontSize: 32, fontWeight: 800, color: '#0f172a' }}>
          All Matches
        </h1>
        <p style={{ color: '#64748b', fontSize: 14, marginTop: 4 }}>
          {filtered.length} of {matches.length} match records · 3-stage flow: Pending → Chatting → Roommates
        </p>
      </div>

      {/* Admin actions help */}
      <div style={{
        background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 12, padding: '14px 16px',
        marginBottom: 16, display: 'flex', alignItems: 'flex-start', gap: 12,
      }}>
        <AlertCircle size={18} color="#1e40af" style={{ flexShrink: 0, marginTop: 2 }} />
        <div style={{ fontSize: 12, color: '#1e3a8a', lineHeight: 1.5 }}>
          <strong>Admin actions:</strong> <Check size={11} style={{ display:'inline', marginBottom:-1 }} /> Force-confirm as roommates ·
          <X size={11} style={{ display:'inline', marginBottom:-1, marginLeft: 8 }} /> Reject ·
          <RotateCcw size={11} style={{ display:'inline', marginBottom:-1, marginLeft: 8 }} /> Reset to pending ·
          <Trash2 size={11} style={{ display:'inline', marginBottom:-1, marginLeft: 8 }} /> Delete
        </div>
      </div>

      {/* Filters */}
      <div style={{
        background: 'white', borderRadius: 14, padding: 16,
        border: '1px solid #e2e8f0', marginBottom: 16,
        display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap',
      }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
          <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
          <input
            placeholder="Search by student name..." value={search} onChange={e => setSearch(e.target.value)}
            style={{
              width: '100%', padding: '10px 12px 10px 36px',
              borderRadius: 10, border: '1px solid #e2e8f0', fontSize: 14, background: '#f8fafc',
            }}
          />
        </div>
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} style={{
          padding: '10px 14px', borderRadius: 10, border: '1px solid #e2e8f0',
          fontSize: 13, background: '#f8fafc', cursor: 'pointer',
        }}>
          <option value="all">All statuses</option>
          <option value="confirmed">✨ Roommates (confirmed)</option>
          <option value="chatting">💬 Chatting (mutual, not confirmed)</option>
          <option value="mutual">Mutual matched (any)</option>
          <option value="accepted">Waiting</option>
          <option value="pending">Pending</option>
          <option value="rejected">Rejected</option>
        </select>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#64748b' }}>
          Min score: <strong style={{ color: '#0f172a' }}>{minScore}%</strong>
          <input type="range" min={0} max={100} value={minScore} onChange={e => setMinScore(+e.target.value)} style={{ width: 120 }} />
        </div>
      </div>

      {/* Table */}
      <div style={{ background: 'white', borderRadius: 16, border: '1px solid #e2e8f0', overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: 60, textAlign: 'center', color: '#64748b' }}>Loading matches...</div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: 60, textAlign: 'center', color: '#64748b' }}>
            <Sparkles size={32} style={{ margin: '0 auto 12px', display: 'block', opacity: 0.4 }} />
            No matches match your filters
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                  {['Student A', 'Student B', 'Score', 'Status', 'Admin Actions'].map(h => (
                    <th key={h} style={{
                      padding: '12px 16px', textAlign: 'left',
                      fontSize: 11, fontWeight: 700, color: '#64748b',
                      textTransform: 'uppercase', letterSpacing: 0.5,
                    }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(m => {
                  const badge = statusBadge(m);
                  const color = m.score >= 80 ? '#10b981' : m.score >= 60 ? '#f59e0b' : '#94a3b8';
                  const isLoading = actionLoading === m.id;
                  return (
                    <tr key={m.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '12px 16px' }}>
                        <UserCell user={m.user} />
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <UserCell user={m.matched_user} />
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div style={{ width: 50, height: 8, background: '#f1f5f9', borderRadius: 100, overflow: 'hidden' }}>
                            <div style={{ width: `${m.score}%`, height: '100%', background: color }} />
                          </div>
                          <span style={{ fontSize: 13, fontWeight: 700, color }}>{m.score}%</span>
                        </div>
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <span style={{
                          fontSize: 11, fontWeight: 700, padding: '4px 10px', borderRadius: 100,
                          background: badge.bg, color: badge.color,
                          display: 'inline-flex', alignItems: 'center', gap: 4,
                        }}>{badge.icon}{badge.label}</span>
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <div style={{ display: 'flex', gap: 4, opacity: isLoading ? 0.5 : 1, pointerEvents: isLoading ? 'none' : 'auto' }}>
                          {!m.roommate_confirmed && m.status !== 'rejected' && (
                            <ActionBtn icon={<Check size={13} />} title="Force confirm as roommates" color="#10b981" onClick={() => handleApprove(m)} />
                          )}
                          {m.status !== 'rejected' && (
                            <ActionBtn icon={<X size={13} />} title="Reject" color="#ef4444" onClick={() => handleReject(m)} />
                          )}
                          {(m.status === 'rejected' || m.status === 'accepted') && (
                            <ActionBtn icon={<RotateCcw size={13} />} title="Reset to pending" color="#0ea5e9" onClick={() => handleReset(m)} />
                          )}
                          <ActionBtn icon={<Trash2 size={13} />} title="Delete match" color="#64748b" onClick={() => handleDelete(m)} />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function UserCell({ user }: any) {
  if (!user) return <span style={{ color: '#94a3b8', fontSize: 13 }}>Unknown</span>;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <div style={{
        width: 28, height: 28, borderRadius: '50%',
        background: user.avatar_url ? `url(${user.avatar_url}) center/cover` :
          user.gender === 'male' ? 'linear-gradient(135deg,#3b82f6,#60a5fa)' : 'linear-gradient(135deg,#ec4899,#f472b6)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        color: 'white', fontSize: 11, fontWeight: 700, flexShrink: 0,
      }}>
        {!user.avatar_url && (user.full_name?.[0] || '?')}
      </div>
      <div>
        <div style={{ fontSize: 13, fontWeight: 600, color: '#0f172a' }}>{user.full_name}</div>
        <div style={{ fontSize: 11, color: '#64748b' }}>{user.student_id}</div>
      </div>
    </div>
  );
}

function ActionBtn({ icon, title, color, onClick }: any) {
  return (
    <button onClick={onClick} title={title} style={{
      width: 28, height: 28, borderRadius: 8, border: 'none',
      background: `${color}15`, color, cursor: 'pointer',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      transition: 'all 0.15s',
    }}
      onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = `${color}30`}
      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = `${color}15`}
    >
      {icon}
    </button>
  );
}