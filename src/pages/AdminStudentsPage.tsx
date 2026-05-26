import { useEffect, useState } from 'react';
// @ts-ignore
import { supabase } from '@/db/supabase';
import { toast } from 'sonner';
import { Search, Filter, Users, Mail, Trash2, X, Sparkles } from 'lucide-react';

interface Student {
  id: string;
  full_name: string;
  student_id: string;
  department: string;
  year: string;
  gender: string;
  avatar_url?: string;
  email?: string;
  has_quiz?: boolean;
  has_prefs?: boolean;
  is_allocated?: boolean;
}

// ⚡ Module-level cache — survives navigation
let studentsCache: { data: Student[]; timestamp: number } | null = null;
const CACHE_TTL = 30_000; // 30 seconds

export default function AdminStudentsPage() {
  const [students, setStudents] = useState<Student[]>(studentsCache?.data || []);
  const [loading, setLoading] = useState(!studentsCache);
  const [search, setSearch] = useState('');
  const [filterGender, setFilterGender] = useState<string>('all');
  const [filterYear, setFilterYear] = useState<string>('all');
  const [selected, setSelected] = useState<Student | null>(null);

  const fetchStudents = async (force = false) => {
    // ⚡ Use cache if fresh
    if (!force && studentsCache && Date.now() - studentsCache.timestamp < CACHE_TTL) {
      setStudents(studentsCache.data);
      setLoading(false);
      return;
    }
    setLoading(true);

    // ⚡ Fire all 4 queries in parallel
    const [profilesRes, quizzesRes, prefsRes, allocsRes] = await Promise.all([
      supabase.from('profiles').select('*').neq('role', 'admin').order('full_name'),
      supabase.from('questionnaire_responses').select('user_id'),
      supabase.from('hostel_preferences').select('user_id'),
      supabase.from('allocations').select('student1_id, student2_id').eq('status', 'allocated'),
    ]);

    const profiles = profilesRes.data;
    const quizzes = quizzesRes.data;
    const prefs = prefsRes.data;
    const allocs = allocsRes.data;

    const quizSet = new Set(quizzes?.map((q: any) => q.user_id) || []);
    const prefSet = new Set(prefs?.map((p: any) => p.user_id) || []);
    const allocSet = new Set([
      ...(allocs?.map((a: any) => a.student1_id) || []),
      ...(allocs?.map((a: any) => a.student2_id) || []),
    ]);

    const enriched = (profiles || []).map((p: any) => ({
      ...p,
      has_quiz: quizSet.has(p.id),
      has_prefs: prefSet.has(p.id),
      is_allocated: allocSet.has(p.id),
    }));

    setStudents(enriched);
    studentsCache = { data: enriched, timestamp: Date.now() };
    setLoading(false);
  };

  useEffect(() => { fetchStudents(); }, []);

  const filtered = students.filter(s => {
    if (filterGender !== 'all' && s.gender !== filterGender) return false;
    if (filterYear !== 'all' && s.year !== filterYear) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        s.full_name?.toLowerCase().includes(q) ||
        s.student_id?.toLowerCase().includes(q) ||
        s.department?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleDelete = async (student: Student) => {
    if (!confirm(`Delete profile for ${student.full_name}? This won't remove their auth account.`)) return;
    const { error } = await supabase.from('profiles').delete().eq('id', student.id);
    if (error) { toast.error('Failed to delete'); return; }
    toast.success('Profile deleted');
    setSelected(null);
    studentsCache = null; // Invalidate cache
    fetchStudents(true);
  };

  return (
    <div style={{ padding: '32px 40px', maxWidth: 1280, margin: '0 auto' }}>

      <div style={{ marginBottom: 24 }}>
        <p style={{ fontSize: 13, color: '#64748b', fontWeight: 600, marginBottom: 4 }}>STUDENTS</p>
        <h1 style={{ fontFamily: '"Playfair Display",serif', fontSize: 32, fontWeight: 800, color: '#0f172a' }}>
          All Students
        </h1>
        <p style={{ color: '#64748b', fontSize: 14, marginTop: 4 }}>
          {filtered.length} of {students.length} students
        </p>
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
            placeholder="Search by name, ID, or department..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{
              width: '100%', padding: '10px 12px 10px 36px',
              borderRadius: 10, border: '1px solid #e2e8f0',
              fontSize: 14, background: '#f8fafc',
            }}
          />
        </div>
        <select value={filterGender} onChange={e => setFilterGender(e.target.value)} style={{
          padding: '10px 14px', borderRadius: 10, border: '1px solid #e2e8f0',
          fontSize: 13, background: '#f8fafc', cursor: 'pointer',
        }}>
          <option value="all">All genders</option>
          <option value="female">Female</option>
          <option value="male">Male</option>
        </select>
        <select value={filterYear} onChange={e => setFilterYear(e.target.value)} style={{
          padding: '10px 14px', borderRadius: 10, border: '1px solid #e2e8f0',
          fontSize: 13, background: '#f8fafc', cursor: 'pointer',
        }}>
          <option value="all">All years</option>
          {['1','2','3','4','5'].map(y => <option key={y} value={y}>{y}00 Level</option>)}
        </select>
      </div>

      {/* Table */}
      <div style={{
        background: 'white', borderRadius: 16, border: '1px solid #e2e8f0',
        overflow: 'hidden',
      }}>
        {loading ? (
          <div style={{ padding: 60, textAlign: 'center', color: '#64748b' }}>Loading students...</div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: 60, textAlign: 'center', color: '#64748b' }}>
            <Users size={32} style={{ margin: '0 auto 12px', display: 'block', opacity: 0.4 }} />
            No students match your filters
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                  {['Student', 'ID', 'Department', 'Year', 'Gender', 'Status'].map(h => (
                    <th key={h} style={{
                      padding: '12px 16px', textAlign: 'left',
                      fontSize: 11, fontWeight: 700, color: '#64748b',
                      textTransform: 'uppercase', letterSpacing: 0.5,
                    }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((s) => (
                  <tr key={s.id} onClick={() => setSelected(s)} style={{
                    borderBottom: '1px solid #f1f5f9', cursor: 'pointer',
                    transition: 'background 0.1s',
                  }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = '#f8fafc'}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
                  >
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{
                          width: 32, height: 32, borderRadius: '50%',
                          background: s.avatar_url ? `url(${s.avatar_url}) center/cover` :
                            s.gender === 'male' ? 'linear-gradient(135deg,#3b82f6,#60a5fa)' : 'linear-gradient(135deg,#ec4899,#f472b6)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          color: 'white', fontSize: 11, fontWeight: 700,
                        }}>
                          {!s.avatar_url && (s.full_name?.[0] || '?')}
                        </div>
                        <span style={{ fontSize: 13, fontWeight: 600, color: '#0f172a' }}>{s.full_name}</span>
                      </div>
                    </td>
                    <td style={{ padding: '12px 16px', fontSize: 13, color: '#475569', fontFamily: 'monospace' }}>
                      {s.student_id}
                    </td>
                    <td style={{ padding: '12px 16px', fontSize: 13, color: '#475569' }}>
                      {s.department}
                    </td>
                    <td style={{ padding: '12px 16px', fontSize: 13, color: '#475569' }}>
                      {s.year}00L
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <span style={{
                        fontSize: 11, fontWeight: 700, padding: '3px 9px', borderRadius: 100,
                        background: s.gender === 'male' ? '#dbeafe' : '#fce7f3',
                        color: s.gender === 'male' ? '#1e40af' : '#9d174d',
                      }}>{s.gender}</span>
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <Badge active={s.has_quiz} label="Q" tip="Questionnaire done" />
                        <Badge active={s.has_prefs} label="P" tip="Has preferences" />
                        <Badge active={s.is_allocated} label="A" tip="Allocated" color="#10b981" />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Detail modal */}
      {selected && (
        <div onClick={() => setSelected(null)} style={{
          position: 'fixed', inset: 0, zIndex: 100,
          background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(8px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16,
        }}>
          <div onClick={e => e.stopPropagation()} style={{
            background: 'white', borderRadius: 20, maxWidth: 500, width: '100%',
            maxHeight: '90vh', overflowY: 'auto',
          }}>
            <div style={{ padding: 24, borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h2 style={{ fontFamily: '"Playfair Display",serif', fontSize: 20, fontWeight: 700, color: '#0f172a' }}>Student Details</h2>
              <button onClick={() => setSelected(null)} style={{
                width: 32, height: 32, borderRadius: '50%', border: 'none',
                background: '#f1f5f9', cursor: 'pointer',
              }}><X size={16} /></button>
            </div>
            <div style={{ padding: 24, display: 'flex', alignItems: 'center', gap: 16, marginBottom: 8 }}>
              <div style={{
                width: 64, height: 64, borderRadius: '50%',
                background: selected.avatar_url ? `url(${selected.avatar_url}) center/cover` :
                  selected.gender === 'male' ? 'linear-gradient(135deg,#3b82f6,#60a5fa)' : 'linear-gradient(135deg,#ec4899,#f472b6)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: 'white', fontSize: 22, fontWeight: 700,
              }}>
                {!selected.avatar_url && (selected.full_name?.[0] || '?')}
              </div>
              <div>
                <div style={{ fontSize: 18, fontWeight: 700, color: '#0f172a' }}>{selected.full_name}</div>
                <div style={{ fontSize: 13, color: '#64748b' }}>{selected.student_id}</div>
              </div>
            </div>
            <div style={{ padding: '0 24px 24px' }}>
              <Field label="Department" value={selected.department} />
              <Field label="Year" value={`${selected.year}00 Level`} />
              <Field label="Gender" value={selected.gender} />
              <div style={{ marginTop: 16, padding: 14, background: '#f8fafc', borderRadius: 12 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', marginBottom: 8, letterSpacing: 0.5 }}>STATUS</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13 }}>
                  <div>📝 Quiz: {selected.has_quiz ? <span style={{ color: '#10b981' }}>Completed</span> : <span style={{ color: '#ef4444' }}>Not done</span>}</div>
                  <div>🏠 Preferences: {selected.has_prefs ? <span style={{ color: '#10b981' }}>Set</span> : <span style={{ color: '#ef4444' }}>Not set</span>}</div>
                  <div>🛏 Allocated: {selected.is_allocated ? <span style={{ color: '#10b981' }}>Yes</span> : <span style={{ color: '#64748b' }}>No</span>}</div>
                </div>
              </div>

              <button onClick={() => handleDelete(selected)} style={{
                width: '100%', marginTop: 16, padding: 12, borderRadius: 10, border: '1px solid #fecaca',
                background: '#fef2f2', color: '#dc2626', cursor: 'pointer',
                fontSize: 13, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
              }}>
                <Trash2 size={14} /> Delete Profile
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Badge({ active, label, tip, color = '#7c3aed' }: any) {
  return (
    <span title={tip} style={{
      width: 22, height: 22, borderRadius: 6, display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
      fontSize: 10, fontWeight: 700,
      background: active ? color : '#f1f5f9',
      color: active ? 'white' : '#cbd5e1',
    }}>{label}</span>
  );
}

function Field({ label, value }: any) {
  return (
    <div style={{ padding: '8px 0', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between' }}>
      <span style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>{label}</span>
      <span style={{ fontSize: 13, color: '#0f172a', fontWeight: 600, textTransform: 'capitalize' }}>{value || '—'}</span>
    </div>
  );
}