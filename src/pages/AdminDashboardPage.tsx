import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
// @ts-ignore
import { supabase } from '@/db/supabase';
import {
  Users, Bed, Sparkles, TrendingUp, AlertCircle,
  ArrowUpRight, ArrowRight, Activity,
} from 'lucide-react';
interface Stats {
  totalStudents: number;
  females: number;
  males: number;
  matchesTotal: number;
  matchesMutual: number;
  matchesPending: number;
  allocationsCount: number;
  bedsOccupied: number;
  bedsTotal: number;
  questionnairesDone: number;
}
interface HostelStat {
  hostel_id: string;
  rooms: number;
  total_beds: number;
  occupied: number;
}
const HOSTEL_NAMES: Record<string, string> = {
'trinity':'Trinity','pearl':'Pearl','queen-mary':'Queen Mary',
'cooperative-queens':'Coop Queens','redwood':'Redwood','cedar':'Cedar','trezadel':'Trezadel',
'edc-boys':'EDC Boys','emerald':'Emerald','amethyst':'Amethyst',
'faith':'Faith','pod':'Pod','cooperative-kings':'Coop Kings',
};
// Clamp helper - ensures values stay between min/max
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

// ⚡ Module-level cache — survives navigation between sidebar items
let dashCache: { stats: Stats; hostels: HostelStat[]; timestamp: number } | null = null;
const CACHE_TTL = 30_000; // 30 seconds

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<Stats>(dashCache?.stats || {
    totalStudents: 0, females: 0, males: 0,
    matchesTotal: 0, matchesMutual: 0, matchesPending: 0,
    allocationsCount: 0, bedsOccupied: 0, bedsTotal: 0,
    questionnairesDone: 0,
  });
  const [hostels, setHostels] = useState<HostelStat[]>(dashCache?.hostels || []);
  const [loading, setLoading] = useState(!dashCache);
  useEffect(() => {
    // ⚡ If cache is fresh, skip fetching
    if (dashCache && Date.now() - dashCache.timestamp < CACHE_TTL) {
      setStats(dashCache.stats);
      setHostels(dashCache.hostels);
      setLoading(false);
      return;
    }
    (async () => {
      // ⚡ Fire ALL queries in parallel
      const [profilesRes, matchesRes, allocsRes, roomsRes, quizzesRes] = await Promise.all([
        supabase.from('profiles').select('id, gender, role'),
        supabase.from('matches').select('status, mutual_match'),
        supabase.from('allocations').select('id').eq('status', 'allocated'),
        supabase.from('room_inventory').select('hostel_id, total_capacity, occupied'),
        supabase.from('questionnaire_responses').select('user_id'),
      ]);

      const profiles = profilesRes.data;
      const matches = matchesRes.data;
      const allocs = allocsRes.data;
      const rooms = roomsRes.data;
      const quizzes = quizzesRes.data;

// Students breakdown
      const students = (profiles || []).filter((p: any) => p.role !== 'admin');
      const studentIds = new Set(students.map((p: any) => p.id));
      const females = students.filter((p: any) => p.gender === 'female').length;
      const males   = students.filter((p: any) => p.gender === 'male').length;
// Matches
      const matchesTotal   = matches?.length || 0;
      const matchesMutual  = matches?.filter((m: any) => m.mutual_match).length || 0;
      const matchesPending = matches?.filter((m: any) => m.status === 'accepted' && !m.mutual_match).length || 0;
// Rooms
      const bedsTotal    = rooms?.reduce((sum: number, r: any) => sum + r.total_capacity, 0) || 0;
      const bedsOccupied = rooms?.reduce((sum: number, r: any) => sum + (r.occupied || 0), 0) || 0;
// Group rooms by hostel
      const grouped: Record<string, HostelStat> = {};
      rooms?.forEach((r: any) => {
        if (!grouped[r.hostel_id]) grouped[r.hostel_id] = { hostel_id: r.hostel_id, rooms: 0, total_beds: 0, occupied: 0 };
        grouped[r.hostel_id].rooms += 1;
        grouped[r.hostel_id].total_beds += r.total_capacity;
        grouped[r.hostel_id].occupied += r.occupied || 0;
      });
// Questionnaires — only count those belonging to existing students
      const validQuizzes = (quizzes || []).filter((q: any) => studentIds.has(q.user_id)).length;

      const newStats: Stats = {
        totalStudents: students.length, females, males,
        matchesTotal, matchesMutual, matchesPending,
        allocationsCount: allocs?.length || 0,
        bedsOccupied, bedsTotal,
        questionnairesDone: validQuizzes,
      };
      const newHostels = Object.values(grouped).sort((a, b) => (b.occupied / Math.max(1, b.total_beds)) - (a.occupied / Math.max(1, a.total_beds)));

      setStats(newStats);
      setHostels(newHostels);
      // ⚡ Cache the result
      dashCache = { stats: newStats, hostels: newHostels, timestamp: Date.now() };
      setLoading(false);
    })();
  }, []);
  if (loading) return (
<div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '80vh' }}>
<p style={{ color: '#64748b' }}>Loading dashboard...</p>
</div>
  );
// Clamped percentages — never goes below 0% or above 100%
  const occupancyPct  = stats.bedsTotal > 0 ? clamp(Math.round((stats.bedsOccupied / stats.bedsTotal) * 100), 0, 100) : 0;
  const completionPct = stats.totalStudents > 0 ? clamp(Math.round((stats.questionnairesDone / stats.totalStudents) * 100), 0, 100) : 0;
  const pendingQuiz   = Math.max(0, stats.totalStudents - stats.questionnairesDone);
  const needsAttention = stats.matchesPending + pendingQuiz;
  return (
<div style={{ padding: '32px 40px', maxWidth: 1280, margin: '0 auto' }}>
      {/* Header */}
<div style={{ marginBottom: 32 }}>
<p style={{ fontSize: 13, color: '#64748b', fontWeight: 600, marginBottom: 4 }}>OVERVIEW</p>
<h1 style={{ fontFamily: '"Playfair Display",serif', fontSize: 32, fontWeight: 800, color: '#0f172a' }}>
          Dashboard
</h1>
<p style={{ color: '#64748b', fontSize: 14, marginTop: 4 }}>
          System-wide stats and activity at a glance
</p>
</div>
      {/* Top stat cards */}
<div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 16, marginBottom: 28 }}>
<StatCard
          icon={<Users size={20} />}
          label="Total Students"
          value={stats.totalStudents}
          sub={`${stats.females} ♀ · ${stats.males} ♂`}
          color="#7c3aed" bg="#f3e8ff"
/>
<StatCard
          icon={<Sparkles size={20} />}
          label="Mutual Matches"
          value={stats.matchesMutual}
          sub={`${stats.matchesPending} pending acceptance`}
          color="#ec4899" bg="#fce7f3"
/>
<StatCard
          icon={<Bed size={20} />}
          label="Allocations"
          value={stats.allocationsCount}
          sub={`Rooms assigned`}
          color="#0ea5e9" bg="#e0f2fe"
/>
<StatCard
          icon={<Activity size={20} />}
          label="Bed Occupancy"
          value={`${occupancyPct}%`}
          sub={`${stats.bedsOccupied} / ${stats.bedsTotal} beds`}
          color="#10b981" bg="#d1fae5"
/>
</div>
      {/* Second row */}
<div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 28 }}>
        {/* Questionnaire completion */}
<div style={{
          background: 'white', borderRadius: 16, padding: 24,
          border: '1px solid #e2e8f0', boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
        }}>
<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 18 }}>
<div>
<p style={{ fontSize: 12, color: '#64748b', fontWeight: 600, marginBottom: 4 }}>QUESTIONNAIRE COMPLETION</p>
<h3 style={{ fontFamily: '"Playfair Display",serif', fontSize: 24, fontWeight: 700, color: '#0f172a' }}>
                {completionPct}%
</h3>
<p style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                {stats.questionnairesDone} of {stats.totalStudents} students
</p>
</div>
<div style={{
              width: 40, height: 40, borderRadius: 10, background: '#fef3c7',
              display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#f59e0b',
            }}>
<TrendingUp size={20} />
</div>
</div>
<div style={{ height: 8, background: '#f1f5f9', borderRadius: 100, overflow: 'hidden' }}>
<div style={{
              height: '100%', borderRadius: 100,
              width: `${completionPct}%`,
              background: 'linear-gradient(90deg,#f59e0b,#fbbf24)',
              transition: 'width 1s ease',
            }} />
</div>
</div>
        {/* Pending issues */}
<div style={{
          background: 'white', borderRadius: 16, padding: 24,
          border: '1px solid #e2e8f0', boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
        }}>
<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 18 }}>
<div>
<p style={{ fontSize: 12, color: '#64748b', fontWeight: 600, marginBottom: 4 }}>NEEDS ATTENTION</p>
<h3 style={{ fontFamily: '"Playfair Display",serif', fontSize: 24, fontWeight: 700, color: '#0f172a' }}>
                {needsAttention}
</h3>
<p style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>Items requiring action</p>
</div>
<div style={{
              width: 40, height: 40, borderRadius: 10, background: '#fee2e2',
              display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ef4444',
            }}>
<AlertCircle size={20} />
</div>
</div>
<div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12, color: '#475569' }}>
<div>• {stats.matchesPending} mutual matches pending acceptance</div>
<div>• {pendingQuiz} students haven't completed quiz</div>
</div>
</div>
</div>
      {/* Hostel occupancy grid */}
<div style={{
        background: 'white', borderRadius: 16, padding: 24,
        border: '1px solid #e2e8f0', boxShadow: '0 1px 2px rgba(0,0,0,0.04)', marginBottom: 28,
      }}>
<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
<div>
<h2 style={{ fontFamily: '"Playfair Display",serif', fontSize: 18, fontWeight: 700, color: '#0f172a' }}>
              Hostel Occupancy
</h2>
<p style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>Real-time bed availability across all hostels</p>
</div>
<Link to="/admin/hostels" style={{
            display: 'flex', alignItems: 'center', gap: 6,
            fontSize: 12, fontWeight: 600, color: '#7c3aed', textDecoration: 'none',
            padding: '8px 14px', borderRadius: 10, background: '#f3e8ff',
          }}>
            Manage <ArrowRight size={14} />
</Link>
</div>
<div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(280px,1fr))', gap: 12 }}>
          {hostels.map(h => {
            const pct = h.total_beds > 0 ? clamp(Math.round((h.occupied / h.total_beds) * 100), 0, 100) : 0;
            const color = pct >= 90 ? '#ef4444' : pct >= 70 ? '#f59e0b' : pct >= 30 ? '#10b981' : '#0ea5e9';
            return (
<div key={h.hostel_id} style={{
                padding: 14, borderRadius: 12, background: '#f8fafc',
                border: '1px solid #e2e8f0',
              }}>
<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
<div style={{ fontWeight: 700, fontSize: 13, color: '#0f172a' }}>
                    {HOSTEL_NAMES[h.hostel_id] || h.hostel_id}
</div>
<div style={{ fontSize: 13, fontWeight: 700, color }}>
                    {pct}%
</div>
</div>
<div style={{ height: 6, background: '#e2e8f0', borderRadius: 100, overflow: 'hidden', marginBottom: 8 }}>
<div style={{ height: '100%', width: `${pct}%`, background: color, transition: 'width 0.8s ease' }} />
</div>
<div style={{ fontSize: 11, color: '#64748b' }}>
                  {h.occupied} / {h.total_beds} beds · {h.rooms} rooms
</div>
</div>
            );
          })}
</div>
</div>
      {/* Quick links */}
<div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 14 }}>
        {[
          { to: '/admin/students',    icon: <Users size={18} />,    label: 'Students',    desc: 'Manage all student profiles' },
          { to: '/admin/allocations', icon: <Bed size={18} />,      label: 'Allocations', desc: 'View & override room assignments' },
          { to: '/admin/matches',     icon: <Sparkles size={18} />, label: 'Matches',     desc: 'All matches & TOPSIS scores' },
        ].map(({ to, icon, label, desc }) => (
<Link key={to} to={to} style={{
            background: 'white', borderRadius: 14, padding: 18,
            border: '1px solid #e2e8f0', boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
            textDecoration: 'none', transition: 'all 0.15s',
            display: 'flex', alignItems: 'center', gap: 14,
          }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = '#7c3aed'; (e.currentTarget as HTMLElement).style.boxShadow = '0 4px 12px rgba(124,58,237,0.1)'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = '#e2e8f0'; (e.currentTarget as HTMLElement).style.boxShadow = '0 1px 2px rgba(0,0,0,0.04)'; }}
>
<div style={{
              width: 40, height: 40, borderRadius: 10, background: '#f3e8ff',
              display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#7c3aed',
            }}>{icon}</div>
<div style={{ flex: 1 }}>
<div style={{ fontWeight: 700, fontSize: 14, color: '#0f172a' }}>{label}</div>
<div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>{desc}</div>
</div>
<ArrowUpRight size={16} color="#64748b" />
</Link>
        ))}
</div>
</div>
  );
}
function StatCard({ icon, label, value, sub, color, bg }: any) {
  return (
<div style={{
      background: 'white', borderRadius: 16, padding: 20,
      border: '1px solid #e2e8f0', boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
    }}>
<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
<div style={{
          width: 40, height: 40, borderRadius: 10, background: bg,
          display: 'flex', alignItems: 'center', justifyContent: 'center', color,
        }}>
          {icon}
</div>
</div>
<div style={{ fontFamily: '"Playfair Display",serif', fontSize: 28, fontWeight: 800, color: '#0f172a', lineHeight: 1 }}>
        {value}
</div>
<div style={{ fontSize: 12, color: '#64748b', marginTop: 6, fontWeight: 600 }}>{label}</div>
<div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>{sub}</div>
</div>
  );
}