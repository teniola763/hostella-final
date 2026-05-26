import { useEffect, useState } from 'react';
// @ts-ignore
import { supabase } from '@/db/supabase';
import { toast } from 'sonner';
import { Building2, Bed, ArrowLeft, X, RefreshCw } from 'lucide-react';

interface Room {
  id: string;
  hostel_id: string;
  room_id: string;
  room_type: string;
  total_capacity: number;
  occupied: number;
  available: boolean;
}

interface HostelGroup {
  hostel_id: string;
  rooms: Room[];
  total_beds: number;
  occupied: number;
  available: number;
}

const HOSTEL_NAMES: Record<string, string> = {
  'trinity':'Trinity Hostel','pearl':'Pearl Hostel','queen-mary':'Queen Mary Hostel',
  'cooperative-queens':'Cooperative Queens','redwood':'Redwood Hostel','cedar':'Cedar Hostel','trezadel':'Trezadel Hostel',
  'edc-boys':'EDC Boys Hostel','emerald':'Emerald Hostel','amethyst':'Amethyst Hostel',
  'faith':'Faith Hostel','pod':'Pod Hostel','cooperative-kings':'Cooperative Kings',
};

const HOSTEL_GENDER: Record<string, 'female' | 'male'> = {
  'trinity': 'female', 'pearl': 'female', 'queen-mary': 'female',
  'cooperative-queens': 'female', 'redwood': 'female', 'cedar': 'female', 'trezadel': 'female',
  'edc-boys': 'male', 'emerald': 'male', 'amethyst': 'male',
  'faith': 'male', 'pod': 'male', 'cooperative-kings': 'male',
};

// ⚡ Module-level cache — survives navigation
let hostelsCache: { data: HostelGroup[]; timestamp: number } | null = null;
const CACHE_TTL = 30_000; // 30 seconds

export default function AdminHostelsPage() {
  const [hostels, setHostels] = useState<HostelGroup[]>(hostelsCache?.data || []);
  const [loading, setLoading] = useState(!hostelsCache);
  const [selectedHostel, setSelectedHostel] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'female' | 'male'>('all');

  const fetchData = async (force = false) => {
    // ⚡ Use cache if fresh
    if (!force && hostelsCache && Date.now() - hostelsCache.timestamp < CACHE_TTL) {
      setHostels(hostelsCache.data);
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data } = await supabase.from('room_inventory').select('*').order('hostel_id').order('room_id');
    const grouped: Record<string, HostelGroup> = {};
    (data || []).forEach((r: any) => {
      if (!grouped[r.hostel_id]) {
        grouped[r.hostel_id] = { hostel_id: r.hostel_id, rooms: [], total_beds: 0, occupied: 0, available: 0 };
      }
      grouped[r.hostel_id].rooms.push(r);
      grouped[r.hostel_id].total_beds += r.total_capacity;
      grouped[r.hostel_id].occupied += r.occupied || 0;
      grouped[r.hostel_id].available += r.total_capacity - (r.occupied || 0);
    });
    const result = Object.values(grouped);
    setHostels(result);
    hostelsCache = { data: result, timestamp: Date.now() };
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const handleToggleRoom = async (room: Room) => {
    const { error } = await supabase
      .from('room_inventory')
      .update({ available: !room.available })
      .eq('id', room.id);
    if (error) { toast.error('Failed'); return; }
    toast.success(`Room ${room.available ? 'taken offline' : 'made available'}`);
    hostelsCache = null;
    fetchData(true);
  };

  const handleResetOccupancy = async (room: Room) => {
    if (!confirm(`Reset occupancy for ${room.room_id}? This removes all current occupants from this room record.`)) return;
    const { error } = await supabase
      .from('room_inventory')
      .update({ occupied: 0 })
      .eq('id', room.id);
    if (error) { toast.error('Failed'); return; }
    toast.success('Room reset to empty');
    hostelsCache = null;
    fetchData(true);
  };

  const filteredHostels = hostels.filter(h => filter === 'all' || HOSTEL_GENDER[h.hostel_id] === filter);
  const selected = selectedHostel ? hostels.find(h => h.hostel_id === selectedHostel) : null;

  if (loading) return (
    <div style={{ padding: 40, textAlign: 'center', color: '#64748b' }}>Loading hostels...</div>
  );

  // Room detail view
  if (selected) {
    return (
      <div style={{ padding: '32px 40px', maxWidth: 1280, margin: '0 auto' }}>
        <button onClick={() => setSelectedHostel(null)} style={{
          display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13,
          color: '#64748b', background: 'transparent', border: 'none', cursor: 'pointer', marginBottom: 16,
        }}>
          <ArrowLeft size={14} /> All hostels
        </button>

        <div style={{ marginBottom: 24 }}>
          <p style={{ fontSize: 13, color: '#64748b', fontWeight: 600, marginBottom: 4, textTransform: 'capitalize' }}>
            {HOSTEL_GENDER[selected.hostel_id]} HOSTEL
          </p>
          <h1 style={{ fontFamily: '"Playfair Display",serif', fontSize: 28, fontWeight: 800, color: '#0f172a' }}>
            {HOSTEL_NAMES[selected.hostel_id] || selected.hostel_id}
          </h1>
          <p style={{ color: '#64748b', fontSize: 14, marginTop: 4 }}>
            {selected.rooms.length} rooms · {selected.occupied}/{selected.total_beds} beds occupied
          </p>
        </div>

        {/* Occupancy bar */}
        <div style={{
          background: 'white', borderRadius: 14, padding: 20, marginBottom: 20,
          border: '1px solid #e2e8f0',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10, fontSize: 13, fontWeight: 600 }}>
            <span style={{ color: '#0f172a' }}>Occupancy</span>
            <span style={{ color: '#7c3aed' }}>{Math.round((selected.occupied/selected.total_beds)*100)}%</span>
          </div>
          <div style={{ height: 10, background: '#f1f5f9', borderRadius: 100, overflow: 'hidden' }}>
            <div style={{
              height: '100%', width: `${(selected.occupied/selected.total_beds)*100}%`,
              background: 'linear-gradient(90deg,#7c3aed,#c084fc)', transition: 'width 1s',
            }} />
          </div>
        </div>

        {/* Room grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(180px,1fr))', gap: 10 }}>
          {selected.rooms.map(room => {
            const free = room.total_capacity - (room.occupied || 0);
            const pct = (room.occupied / room.total_capacity) * 100;
            const color = !room.available ? '#94a3b8' : pct === 100 ? '#ef4444' : pct >= 50 ? '#f59e0b' : '#10b981';
            return (
              <div key={room.id} style={{
                background: 'white', borderRadius: 12, padding: 12,
                border: `1px solid ${room.available ? '#e2e8f0' : '#cbd5e1'}`,
                opacity: room.available ? 1 : 0.6,
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>{room.room_id}</div>
                  <div style={{
                    width: 8, height: 8, borderRadius: '50%', background: color,
                  }} />
                </div>
                <div style={{ fontSize: 10, color: '#64748b', marginBottom: 8, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  {room.room_type}
                </div>
                <div style={{ fontSize: 12, fontWeight: 600, color: '#0f172a' }}>
                  {room.occupied}/{room.total_capacity}
                  <span style={{ color: '#64748b', fontWeight: 400, fontSize: 11 }}> beds</span>
                </div>
                <div style={{ marginTop: 8, display: 'flex', gap: 4 }}>
                  <button onClick={() => handleToggleRoom(room)} style={{
                    flex: 1, padding: '4px 6px', borderRadius: 6, border: 'none',
                    background: room.available ? '#fef3c7' : '#d1fae5',
                    color: room.available ? '#92400e' : '#065f46',
                    fontSize: 10, fontWeight: 600, cursor: 'pointer',
                  }}>
                    {room.available ? 'Offline' : 'Online'}
                  </button>
                  {room.occupied > 0 && (
                    <button onClick={() => handleResetOccupancy(room)} title="Reset" style={{
                      padding: '4px 6px', borderRadius: 6, border: 'none',
                      background: '#fee2e2', color: '#dc2626', cursor: 'pointer',
                    }}><RefreshCw size={11} /></button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Hostel grid view
  return (
    <div style={{ padding: '32px 40px', maxWidth: 1280, margin: '0 auto' }}>

      <div style={{ marginBottom: 24 }}>
        <p style={{ fontSize: 13, color: '#64748b', fontWeight: 600, marginBottom: 4 }}>HOSTELS</p>
        <h1 style={{ fontFamily: '"Playfair Display",serif', fontSize: 32, fontWeight: 800, color: '#0f172a' }}>
          Hostels & Rooms
        </h1>
        <p style={{ color: '#64748b', fontSize: 14, marginTop: 4 }}>
          {hostels.length} hostels · click any to view rooms
        </p>
      </div>

      {/* Filter */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        {[
          { val: 'all', label: 'All Hostels' },
          { val: 'female', label: '♀ Girls' },
          { val: 'male', label: '♂ Boys' },
        ].map(f => (
          <button key={f.val} onClick={() => setFilter(f.val as any)} style={{
            padding: '8px 16px', borderRadius: 10, border: 'none',
            background: filter === f.val ? '#0f172a' : 'white',
            color: filter === f.val ? 'white' : '#475569',
            fontSize: 13, fontWeight: 600, cursor: 'pointer',
            boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
          }}>{f.label}</button>
        ))}
      </div>

      {/* Hostel grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(280px,1fr))', gap: 14 }}>
        {filteredHostels.map(h => {
          const pct = h.total_beds > 0 ? (h.occupied / h.total_beds) * 100 : 0;
          const isFemale = HOSTEL_GENDER[h.hostel_id] === 'female';
          return (
            <button key={h.hostel_id} onClick={() => setSelectedHostel(h.hostel_id)} style={{
              background: 'white', borderRadius: 16, padding: 20, textAlign: 'left',
              border: '1px solid #e2e8f0', cursor: 'pointer',
              transition: 'all 0.15s', boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
            }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = isFemale ? '#ec4899' : '#3b82f6'; (e.currentTarget as HTMLElement).style.transform = 'translateY(-2px)'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = '#e2e8f0'; (e.currentTarget as HTMLElement).style.transform = 'none'; }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
                <div style={{
                  width: 38, height: 38, borderRadius: 10,
                  background: isFemale ? 'linear-gradient(135deg,#fbcfe8,#f9a8d4)' : 'linear-gradient(135deg,#bfdbfe,#60a5fa)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: isFemale ? '#9d174d' : '#1e40af',
                }}>
                  <Building2 size={18} />
                </div>
                <span style={{
                  fontSize: 10, fontWeight: 700, padding: '3px 8px', borderRadius: 100,
                  background: isFemale ? '#fce7f3' : '#dbeafe',
                  color: isFemale ? '#9d174d' : '#1e40af',
                }}>{isFemale ? '♀' : '♂'}</span>
              </div>

              <h3 style={{ fontFamily: '"Playfair Display",serif', fontSize: 17, fontWeight: 700, color: '#0f172a', marginBottom: 4 }}>
                {HOSTEL_NAMES[h.hostel_id]}
              </h3>
              <div style={{ fontSize: 12, color: '#64748b', marginBottom: 14 }}>
                {h.rooms.length} rooms · {h.total_beds} beds
              </div>

              <div style={{ marginBottom: 6, display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                <span style={{ color: '#64748b' }}>Occupancy</span>
                <span style={{ color: '#0f172a', fontWeight: 700 }}>{Math.round(pct)}%</span>
              </div>
              <div style={{ height: 6, background: '#f1f5f9', borderRadius: 100, overflow: 'hidden' }}>
                <div style={{
                  height: '100%', width: `${pct}%`,
                  background: pct >= 90 ? '#ef4444' : pct >= 70 ? '#f59e0b' : pct >= 30 ? '#10b981' : '#0ea5e9',
                  transition: 'width 1s',
                }} />
              </div>
              <div style={{ marginTop: 8, display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#64748b' }}>
                <span>{h.occupied} occupied</span>
                <span>{h.available} free</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}