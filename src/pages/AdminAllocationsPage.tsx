import { useEffect, useState } from 'react';
// @ts-ignore
import { supabase } from '@/db/supabase';
import { toast } from 'sonner';
import { Search, Bed, X, Download, Trash2, Home } from 'lucide-react';

interface Allocation {
  id: string;
  student1_id: string;
  student2_id: string;
  hostel_id: string;
  room_id: string;
  status: string;
  allocated_at?: string;
  student1?: any;
  student2?: any;
}

const HOSTEL_NAMES: Record<string, string> = {
  'trinity':'Trinity','pearl':'Pearl','queen-mary':'Queen Mary',
  'cooperative-queens':'Coop Queens','redwood':'Redwood','cedar':'Cedar','trezadel':'Trezadel',
  'edc-boys':'EDC Boys','emerald':'Emerald','amethyst':'Amethyst',
  'faith':'Faith','pod':'Pod','cooperative-kings':'Coop Kings',
};

// ⚡ Module-level cache — survives navigation
let allocsCache: { data: Allocation[]; timestamp: number } | null = null;
const CACHE_TTL = 30_000; // 30 seconds

export default function AdminAllocationsPage() {
  const [allocations, setAllocations] = useState<Allocation[]>(allocsCache?.data || []);
  const [loading, setLoading] = useState(!allocsCache);
  const [search, setSearch] = useState('');
  const [filterHostel, setFilterHostel] = useState('all');

  const fetchData = async (force = false) => {
    // ⚡ Use cache if fresh
    if (!force && allocsCache && Date.now() - allocsCache.timestamp < CACHE_TTL) {
      setAllocations(allocsCache.data);
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data } = await supabase
      .from('allocations')
      .select(`
        *,
        student1:student1_id (id, full_name, student_id, department, gender, avatar_url),
        student2:student2_id (id, full_name, student_id, department, gender, avatar_url)
      `)
      .eq('status', 'allocated')
      .order('allocated_at', { ascending: false });
    const result = (data as Allocation[]) || [];
    setAllocations(result);
    allocsCache = { data: result, timestamp: Date.now() };
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const handleBreak = async (alloc: Allocation) => {
    if (!confirm(`Break allocation? ${alloc.student1?.full_name} and ${alloc.student2?.full_name} will no longer be paired.`)) return;
    await supabase.from('allocations').delete().eq('id', alloc.id);
    if (alloc.room_id) {
      const { data: room } = await supabase
        .from('room_inventory')
        .select('occupied')
        .eq('hostel_id', alloc.hostel_id).eq('room_id', alloc.room_id)
        .maybeSingle();
      if (room) {
        await supabase.from('room_inventory')
          .update({ occupied: Math.max(0, room.occupied - 2) })
          .eq('hostel_id', alloc.hostel_id).eq('room_id', alloc.room_id);
      }
    }
    toast.success('Allocation removed');
    allocsCache = null;
    fetchData(true);
  };

  const exportCSV = () => {
    const rows = filtered.map(a => [
      a.student1?.full_name, a.student1?.student_id,
      a.student2?.full_name, a.student2?.student_id,
      HOSTEL_NAMES[a.hostel_id] || a.hostel_id, a.room_id,
      a.allocated_at ? new Date(a.allocated_at).toLocaleDateString() : '',
    ]);
    const csv = [
      ['Student 1', 'ID 1', 'Student 2', 'ID 2', 'Hostel', 'Room', 'Allocated On'],
      ...rows,
    ].map(r => r.map(c => `"${c || ''}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `allocations-${new Date().toISOString().split('T')[0]}.csv`; a.click();
    URL.revokeObjectURL(url);
    toast.success('CSV downloaded');
  };

  const filtered = allocations.filter(a => {
    if (filterHostel !== 'all' && a.hostel_id !== filterHostel) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        a.student1?.full_name?.toLowerCase().includes(q) ||
        a.student2?.full_name?.toLowerCase().includes(q) ||
        a.room_id?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div style={{ padding: '32px 40px', maxWidth: 1280, margin: '0 auto' }}>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
        <div>
          <p style={{ fontSize: 13, color: '#64748b', fontWeight: 600, marginBottom: 4 }}>ALLOCATIONS</p>
          <h1 style={{ fontFamily: '"Playfair Display",serif', fontSize: 32, fontWeight: 800, color: '#0f172a' }}>
            Room Allocations
          </h1>
          <p style={{ color: '#64748b', fontSize: 14, marginTop: 4 }}>
            {filtered.length} active allocations
          </p>
        </div>
        <button onClick={exportCSV} style={{
          padding: '10px 16px', borderRadius: 10, border: 'none',
          background: '#0f172a', color: 'white', cursor: 'pointer',
          fontSize: 13, fontWeight: 600,
          display: 'flex', alignItems: 'center', gap: 6,
        }}>
          <Download size={14} /> Export CSV
        </button>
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
            placeholder="Search by name or room ID..."
            value={search} onChange={e => setSearch(e.target.value)}
            style={{
              width: '100%', padding: '10px 12px 10px 36px',
              borderRadius: 10, border: '1px solid #e2e8f0', fontSize: 14, background: '#f8fafc',
            }}
          />
        </div>
        <select value={filterHostel} onChange={e => setFilterHostel(e.target.value)} style={{
          padding: '10px 14px', borderRadius: 10, border: '1px solid #e2e8f0',
          fontSize: 13, background: '#f8fafc', cursor: 'pointer',
        }}>
          <option value="all">All hostels</option>
          {Object.entries(HOSTEL_NAMES).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
      </div>

      {/* Allocations grid */}
      {loading ? (
        <div style={{ padding: 60, textAlign: 'center', color: '#64748b' }}>Loading...</div>
      ) : filtered.length === 0 ? (
        <div style={{
          background: 'white', borderRadius: 16, padding: 60, textAlign: 'center',
          border: '1px solid #e2e8f0', color: '#64748b',
        }}>
          <Bed size={32} style={{ margin: '0 auto 12px', display: 'block', opacity: 0.4 }} />
          No allocations yet
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(360px,1fr))', gap: 14 }}>
          {filtered.map(a => (
            <div key={a.id} style={{
              background: 'white', borderRadius: 16, padding: 18,
              border: '1px solid #e2e8f0',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                <div style={{
                  display: 'inline-flex', alignItems: 'center', gap: 6,
                  padding: '4px 10px', borderRadius: 100,
                  background: '#f3e8ff', color: '#7c3aed',
                  fontSize: 11, fontWeight: 700,
                }}>
                  <Home size={11} /> {HOSTEL_NAMES[a.hostel_id] || a.hostel_id} · {a.room_id}
                </div>
                <button onClick={() => handleBreak(a)} title="Break allocation" style={{
                  width: 26, height: 26, borderRadius: 8, border: 'none',
                  background: '#fef2f2', color: '#dc2626', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <Trash2 size={12} />
                </button>
              </div>

              {[a.student1, a.student2].map((s, i) => (
                <div key={s?.id || i} style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  padding: '8px 0',
                  borderBottom: i === 0 ? '1px solid #f1f5f9' : 'none',
                }}>
                  <div style={{
                    width: 38, height: 38, borderRadius: '50%',
                    background: s?.avatar_url ? `url(${s.avatar_url}) center/cover` :
                      s?.gender === 'male' ? 'linear-gradient(135deg,#3b82f6,#60a5fa)' : 'linear-gradient(135deg,#ec4899,#f472b6)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: 'white', fontSize: 13, fontWeight: 700, flexShrink: 0,
                  }}>
                    {!s?.avatar_url && (s?.full_name?.[0] || '?')}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: '#0f172a' }}>{s?.full_name || 'Unknown'}</div>
                    <div style={{ fontSize: 11, color: '#64748b' }}>{s?.student_id} · {s?.department}</div>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}