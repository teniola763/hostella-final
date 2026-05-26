import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/lib/theme';
// @ts-ignore
import { supabase } from '@/db/supabase';
import { toast } from 'sonner';
import { CheckCircle, Home, Bed, Layers, Sparkles, ArrowRight, Info } from 'lucide-react';

interface HostelInfo {
  id: string; name: string; capacity: number; rooms: number;
  roomTypes: string; floors: number; vibe: string;
}

const FEMALE_HOSTELS: HostelInfo[] = [
  { id: 'trinity',            name: 'Trinity Hostel',         capacity: 186, rooms: 61,  roomTypes: '1, 2 & 4-man',     floors: 3, vibe: 'Multi-wing layout (A–F)' },
  { id: 'pearl',              name: 'Pearl Hostel',           capacity: 120, rooms: 70,  roomTypes: '1 & 2-man',        floors: 3, vibe: 'Flat-based, 16 named flats' },
  { id: 'queen-mary',         name: 'Queen Mary Hostel',      capacity: 88,  rooms: 28,  roomTypes: '2 & 4-man',        floors: 3, vibe: 'Sections A–E, ground floor' },
  { id: 'cooperative-queens', name: 'Cooperative Queens',     capacity: 219, rooms: 102, roomTypes: '2, 3, 4 & 8-man',  floors: 1, vibe: 'Cluster system, 21 clusters' },
  { id: 'redwood',            name: 'Redwood Hostel',         capacity: 187, rooms: 108, roomTypes: '1 & 2-man',        floors: 3, vibe: 'Wings A & B' },
  { id: 'cedar',              name: 'Cedar Hostel',           capacity: 72,  rooms: 72,  roomTypes: 'Various',          floors: 3, vibe: '4 blocks (A–D)' },
  { id: 'trezadel',           name: 'Trezadel Hostel',        capacity: 94,  rooms: 37,  roomTypes: '1, 2, 3 & 4-man',  floors: 1, vibe: 'Wings A–E, mixed rooms' },
];

const MALE_HOSTELS: HostelInfo[] = [
  { id: 'edc-boys',          name: 'EDC Boys Hostel',         capacity: 110, rooms: 82, roomTypes: '1 & 2-man',           floors: 3, vibe: 'Cluster system, 16 clusters' },
  { id: 'emerald',           name: 'Emerald Hostel',          capacity: 128, rooms: 65, roomTypes: '1, 2 & 3-man',        floors: 0, vibe: 'East & West wings' },
  { id: 'amethyst',          name: 'Amethyst Hostel',         capacity: 123, rooms: 63, roomTypes: '1, 2 & 3-man',        floors: 3, vibe: 'East & West wings' },
  { id: 'faith',             name: 'Faith Hostel',            capacity: 208, rooms: 76, roomTypes: '1, 2, 3, 4 & 5-man',  floors: 3, vibe: 'Numbered 101–186' },
  { id: 'pod',               name: 'Pod Hostel',              capacity: 146, rooms: 67, roomTypes: '1, 2, 3 & 4-man',     floors: 3, vibe: 'View-based: front, courtyard, field' },
  { id: 'cooperative-kings', name: 'Cooperative Kings',       capacity: 151, rooms: 52, roomTypes: '1, 2, 3, 4 & 5-man',  floors: 3, vibe: 'Cluster system' },
];

export default function HostelPreferencesPage() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const t = useThemeTokens();

  // Fetch gender directly from DB to avoid AuthContext race conditions
  const [actualGender, setActualGender] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase
        .from('profiles')
        .select('gender')
        .eq('id', user.id)
        .maybeSingle();
      const g = (data?.gender || (profile as any)?.gender || '').toLowerCase().trim();
      setActualGender(g);
      console.log('🚹🚺 Detected gender:', g);
    })();
  }, [user, profile]);

  const isMale = actualGender === 'male';
  const hostels = isMale ? MALE_HOSTELS : FEMALE_HOSTELS;

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [flexible, setFlexible] = useState(false);
  const [loading, setLoading]   = useState(false);
  const [mounted, setMounted]   = useState(false);

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    if (!user) return;
    supabase.from('hostel_preferences').select('*').eq('user_id', user.id).maybeSingle()
      .then(({ data }: { data: any }) => {
        if (data) {
          setSelected(new Set(data.hostel_ids || []));
          setFlexible(data.is_flexible || false);
        }
      });
  }, [user]);

  const toggle = (id: string) => {
    if (flexible) return;
    setSelected(s => {
      const next = new Set(s);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const handleFlexibleToggle = () => {
    setFlexible(f => { if (!f) setSelected(new Set()); return !f; });
  };

  const handleSubmit = async () => {
    if (!user) return;
    if (!flexible && selected.size === 0) {
      toast.error('Please pick at least one hostel or enable "I\'m flexible".');
      return;
    }
    setLoading(true);

    const { data: existing } = await supabase
      .from('hostel_preferences')
      .select('id')
      .eq('user_id', user.id)
      .maybeSingle();

    const payload = {
      hostel_ids: Array.from(selected),
      is_flexible: flexible,
      updated_at: new Date().toISOString(),
    };

    const { error } = existing
      ? await supabase.from('hostel_preferences').update(payload).eq('user_id', user.id)
      : await supabase.from('hostel_preferences').insert({ user_id: user.id, ...payload });

    if (error) {
      setLoading(false);
      console.error(error);
      toast.error('Failed to save. Try again.');
      return;
    }

    toast.success('Hostels saved! Now pick your room type ✨');

    setLoading(false);
    // 🎯 Go to room type preferences (matches generate after that step)
    navigate('/room-preferences');
  };

  // Wait for gender to load before rendering
  if (actualGender === null) {
    return (
      <div style={{
        minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: t.pageBg,
      }}>
        <p style={{ color: '#9ca3af' }}>Loading...</p>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: t.pageBg, padding: '32px 16px 100px' }}>
      <div style={{ maxWidth: 880, margin: '0 auto' }}>
        <div style={{
          textAlign: 'center', marginBottom: 32,
          opacity: mounted ? 1 : 0, transform: mounted ? 'none' : 'translateY(12px)',
          transition: 'all 0.5s ease',
        }}>
          <div style={{
            width: 60, height: 60, borderRadius: 18, background: t.primaryBg,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 16px', color: t.primary,
          }}>
            <Home size={26} />
          </div>
          <h1 style={{
            fontFamily: '"Playfair Display",serif', fontSize: 'clamp(24px,4vw,32px)',
            fontWeight: 800, color: t.textPrimary, marginBottom: 8,
          }}>Pick Your Hostels</h1>
          <p style={{ fontSize: 14, color: t.textMuted, maxWidth: 480, margin: '0 auto', lineHeight: 1.5 }}>
            Choose hostels you'd consider living in. We only match you with students who share at least one of your picks.
          </p>
        </div>

        <div style={{
          background: 'rgba(255,255,255,0.7)', backdropFilter: 'blur(10px)',
          border: `1px solid ${t.primary}30`, borderRadius: 16, padding: '12px 16px',
          marginBottom: 24, display: 'flex', alignItems: 'center', gap: 12,
        }}>
          <Info size={18} color={t.primary} style={{ flexShrink: 0 }} />
          <p style={{ fontSize: 13, color: t.textPrimary, lineHeight: 1.5 }}>
            Showing <strong>{isMale ? 'boys' : 'girls'} hostels</strong>. Select <strong>one or more</strong> — you can change this later from your profile.
          </p>
        </div>

        <button onClick={handleFlexibleToggle} style={{
          width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '16px 20px', borderRadius: 18, border: `2px solid ${flexible ? t.primary : 'rgba(0,0,0,0.08)'}`,
          background: flexible ? t.primaryBg : 'rgba(255,255,255,0.7)', backdropFilter: 'blur(10px)',
          cursor: 'pointer', marginBottom: 20, transition: 'all 0.15s',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, textAlign: 'left' }}>
            <Sparkles size={20} color={flexible ? t.primary : '#9ca3af'} />
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, color: t.textPrimary }}>I'm flexible — show me everyone</div>
              <div style={{ fontSize: 12, color: t.textMuted, marginTop: 2 }}>Match with students from any hostel</div>
            </div>
          </div>
          <div style={{
            width: 44, height: 26, borderRadius: 100, background: flexible ? t.primary : 'rgba(0,0,0,0.1)',
            position: 'relative', transition: 'all 0.2s',
          }}>
            <div style={{
              width: 20, height: 20, borderRadius: '50%', background: 'white',
              position: 'absolute', top: 3, left: flexible ? 21 : 3,
              boxShadow: '0 2px 4px rgba(0,0,0,0.2)', transition: 'left 0.2s',
            }} />
          </div>
        </button>

        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 14,
          marginBottom: 32, opacity: flexible ? 0.4 : 1, pointerEvents: flexible ? 'none' : 'auto',
          transition: 'opacity 0.2s',
        }}>
          {hostels.map((h, i) => {
            const isSelected = selected.has(h.id);
            return (
              <button key={h.id} onClick={() => toggle(h.id)} style={{
                padding: '20px', borderRadius: 20, textAlign: 'left',
                border: `2px solid ${isSelected ? t.primary : 'rgba(0,0,0,0.08)'}`,
                background: isSelected ? t.primaryBg : 'rgba(255,255,255,0.85)',
                backdropFilter: 'blur(10px)', cursor: 'pointer',
                boxShadow: isSelected ? `0 8px 24px ${t.primary}20` : '0 2px 8px rgba(0,0,0,0.03)',
                transition: 'all 0.2s',
                transform: mounted ? 'none' : 'translateY(8px)',
                animation: mounted ? `slideIn 0.4s ease ${i * 0.05}s backwards` : 'none',
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                  <div style={{
                    width: 36, height: 36, borderRadius: 10,
                    background: isSelected ? t.primary : t.primaryBg,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: isSelected ? 'white' : t.primary, transition: 'all 0.15s',
                  }}><Home size={16} /></div>
                  <div style={{
                    width: 24, height: 24, borderRadius: '50%',
                    border: `2px solid ${isSelected ? t.primary : 'rgba(0,0,0,0.15)'}`,
                    background: isSelected ? t.primary : 'white',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    transition: 'all 0.15s',
                  }}>{isSelected && <CheckCircle size={14} color="white" />}</div>
                </div>
                <h3 style={{
                  fontFamily: '"Playfair Display",serif', fontSize: 16, fontWeight: 700,
                  color: t.textPrimary, marginBottom: 4,
                }}>{h.name}</h3>
                <p style={{ fontSize: 11, color: t.textMuted, marginBottom: 14, lineHeight: 1.4 }}>{h.vibe}</p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: t.textMuted }}>
                    <Bed size={12} /> {h.capacity} beds · {h.rooms} rooms
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: t.textMuted }}>
                    <Layers size={12} /> {h.roomTypes}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {!flexible && selected.size > 0 && (
          <div style={{ textAlign: 'center', fontSize: 13, color: t.primary, fontWeight: 600, marginBottom: 20 }}>
            ✓ {selected.size} {selected.size === 1 ? 'hostel' : 'hostels'} selected
          </div>
        )}

        <div style={{ position: 'sticky', bottom: 16 }}>
          <button onClick={handleSubmit} disabled={loading || (!flexible && selected.size === 0)} style={{
            width: '100%', padding: '16px', borderRadius: 16, border: 'none',
            background: (flexible || selected.size > 0) ? t.buttonGrad : 'rgba(0,0,0,0.08)',
            color: (flexible || selected.size > 0) ? 'white' : '#9ca3af',
            fontSize: 15, fontWeight: 700, cursor: 'pointer',
            boxShadow: (flexible || selected.size > 0) ? `0 8px 24px ${t.shadow}` : 'none',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            transition: 'all 0.15s',
          }}>
            {loading ? 'Saving...' : <>Next: Room Type <ArrowRight size={18} /></>}
          </button>
        </div>
      </div>

      <style>{`
        @keyframes slideIn {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}