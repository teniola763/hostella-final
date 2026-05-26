import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/lib/theme';
// @ts-ignore
import { supabase } from '@/db/supabase';
import { toast } from 'sonner';
import { Bed, Crown, Users, ArrowRight, Sparkles, Info, ArrowLeft } from 'lucide-react';

// ─── ROOM TYPES BY HOSTEL ─────────────────────────────────
// What rooms each hostel actually has (no fake options)
const HOSTEL_ROOMS: Record<string, string[]> = {
  // Female hostels
  'trinity':            ['1-man', '2-man', '4-man'],
  'pearl':              ['1-man', '2-man'],
  'queen-mary':         ['2-man', '4-man'],
  'cooperative-queens': ['2-man', '3-man', '4-man', '8-man'],
  'redwood':            ['1-man', '2-man'],
  'cedar':              ['1-man', '2-man', '3-man', '4-man'],
  'trezadel':           ['1-man', '2-man', '3-man', '4-man'],
  // Male hostels
  'edc-boys':           ['1-man', '2-man'],
  'emerald':            ['1-man', '2-man', '3-man'],
  'amethyst':           ['1-man', '2-man', '3-man'],
  'faith':              ['1-man', '2-man', '3-man', '4-man', '5-man'],
  'pod':                ['1-man', '2-man', '3-man', '4-man'],
  'cooperative-kings':  ['1-man', '2-man', '3-man', '4-man', '5-man'],
};

const HOSTEL_NAMES: Record<string, string> = {
  'trinity':'Trinity','pearl':'Pearl','queen-mary':'Queen Mary',
  'cooperative-queens':'Cooperative Queens','redwood':'Redwood',
  'cedar':'Cedar','trezadel':'Trezadel',
  'edc-boys':'EDC Boys','emerald':'Emerald','amethyst':'Amethyst',
  'faith':'Faith','pod':'Pod','cooperative-kings':'Cooperative Kings',
};

const ROOM_TYPE_INFO: Record<string, { label: string; desc: string; vibe: string; icon: string }> = {
  '1-man': { label: 'Single Room', desc: '1 person · maximum privacy', vibe: 'Best for solo focus', icon: '👑' },
  '2-man': { label: 'Double Room', desc: '2 people · intimate sharing', vibe: 'Best for matched pairs ⭐', icon: '🤝' },
  '3-man': { label: 'Triple Room', desc: '3 people · small group', vibe: 'Balanced social vibe', icon: '👥' },
  '4-man': { label: 'Quad Room', desc: '4 people · medium group', vibe: 'Social but manageable', icon: '👥' },
  '5-man': { label: 'Quint Room', desc: '5 people · larger group', vibe: 'Active community', icon: '🎉' },
  '8-man': { label: '8-Bunk Cluster', desc: '8 people · 4 bunk beds', vibe: 'Most social option', icon: '🛏️' },
};

export default function RoomTypePreferencesPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const t = useThemeTokens();

  const [selectedHostels, setSelectedHostels] = useState<string[]>([]);
  const [isFlexible, setIsFlexible] = useState(false);
  const [selectedRoomTypes, setSelectedRoomTypes] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [hostelLoading, setHostelLoading] = useState(true);

  useEffect(() => { setMounted(true); }, []);

  // Load user's hostel preferences from previous step
  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase
        .from('hostel_preferences')
        .select('hostel_ids, is_flexible')
        .eq('user_id', user.id)
        .maybeSingle();

      if (!data) {
        toast.error('Please pick hostels first');
        navigate('/hostel-preferences');
        return;
      }

      setSelectedHostels(data.hostel_ids || []);
      setIsFlexible(data.is_flexible || false);

      // Also load any existing room type prefs
      const { data: rt } = await supabase
        .from('hostel_preferences')
        .select('room_types')
        .eq('user_id', user.id)
        .maybeSingle();
      if (rt?.room_types) setSelectedRoomTypes(new Set(rt.room_types));

      setHostelLoading(false);
    })();
  }, [user]);

  // Get UNION of all room types available across the selected hostels
  // (so if you picked Trinity AND Pearl, show all room types from both)
  const availableRoomTypes = isFlexible
    ? ['1-man', '2-man', '3-man', '4-man', '5-man', '8-man']
    : Array.from(new Set(
        selectedHostels.flatMap(h => HOSTEL_ROOMS[h] || [])
      )).sort();

  const toggle = (roomType: string) => {
    setSelectedRoomTypes(s => {
      const next = new Set(s);
      next.has(roomType) ? next.delete(roomType) : next.add(roomType);
      return next;
    });
  };

  const handleSubmit = async () => {
    if (!user) return;
    if (selectedRoomTypes.size === 0) {
      toast.error('Please pick at least one room type.');
      return;
    }
    setLoading(true);

    // Update hostel_preferences with selected room types
    const { error } = await supabase
      .from('hostel_preferences')
      .update({
        room_types: Array.from(selectedRoomTypes),
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', user.id);

    if (error) {
      console.error(error);
      toast.error('Failed to save. Try again.');
      setLoading(false);
      return;
    }

    toast.success('Preferences saved! ✨');

    // Generate matches now that everything is configured
    try {
      await supabase.rpc('generate_matches_for_user', { p_user_id: user.id });
    } catch (err) {
      console.error('Match generation error:', err);
    }

    setLoading(false);
    navigate('/dashboard');
  };

  if (hostelLoading) {
    return (
      <div style={{
        minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: t.pageBg,
      }}>
        <p style={{ color: '#9ca3af' }}>Loading your hostel preferences...</p>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: t.pageBg, padding: '32px 16px 100px' }}>
      <div style={{ maxWidth: 880, margin: '0 auto' }}>

        {/* Back button */}
        <button onClick={() => navigate('/hostel-preferences')} style={{
          display: 'flex', alignItems: 'center', gap: 6, padding: '8px 14px',
          borderRadius: 100, border: 'none', background: 'rgba(255,255,255,0.7)',
          backdropFilter: 'blur(10px)', cursor: 'pointer',
          color: t.textPrimary, fontSize: 13, fontWeight: 600, marginBottom: 16,
        }}>
          <ArrowLeft size={14} /> Change hostels
        </button>

        {/* Header */}
        <div style={{
          textAlign: 'center', marginBottom: 28,
          opacity: mounted ? 1 : 0, transform: mounted ? 'none' : 'translateY(12px)',
          transition: 'all 0.5s ease',
        }}>
          <div style={{
            width: 60, height: 60, borderRadius: 18, background: t.primaryBg,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 16px', color: t.primary,
          }}>
            <Bed size={26} />
          </div>
          <h1 style={{
            fontFamily: '"Playfair Display",serif', fontSize: 'clamp(24px,4vw,32px)',
            fontWeight: 800, color: t.textPrimary, marginBottom: 8,
          }}>Pick Your Room Type</h1>
          <p style={{ fontSize: 14, color: t.textMuted, maxWidth: 520, margin: '0 auto', lineHeight: 1.5 }}>
            What kind of room are you comfortable in? Pick all that apply — we'll match you accordingly.
          </p>
        </div>

        {/* Selected hostels summary */}
        {!isFlexible && (
          <div style={{
            background: 'rgba(255,255,255,0.7)', backdropFilter: 'blur(10px)',
            border: `1px solid ${t.primary}30`, borderRadius: 16, padding: '14px 16px',
            marginBottom: 24,
          }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: t.textMuted, marginBottom: 8 }}>
              YOUR HOSTEL CHOICES
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {selectedHostels.map(h => (
                <span key={h} style={{
                  background: t.primaryBg, color: t.primary,
                  padding: '4px 10px', borderRadius: 100, fontSize: 12, fontWeight: 600,
                }}>{HOSTEL_NAMES[h] || h}</span>
              ))}
            </div>
            <p style={{ fontSize: 11, color: t.textMuted, marginTop: 10, lineHeight: 1.5 }}>
              <Info size={11} style={{ display: 'inline', marginBottom: -1, marginRight: 4 }} />
              Showing room types available across your selected hostels
            </p>
          </div>
        )}

        {/* Room type cards */}
        {availableRoomTypes.length === 0 ? (
          <div style={{
            background: 'rgba(255,255,255,0.8)', borderRadius: 24, padding: '60px 40px', textAlign: 'center',
            border: '1px solid rgba(0,0,0,0.06)',
          }}>
            <p style={{ color: t.textMuted, fontSize: 14 }}>No room types available. Please go back and select hostels.</p>
          </div>
        ) : (
          <div style={{
            display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 14,
            marginBottom: 32,
          }}>
            {availableRoomTypes.map((rt, i) => {
              const isSelected = selectedRoomTypes.has(rt);
              const info = ROOM_TYPE_INFO[rt];
              const isBest = rt === '2-man';
              return (
                <button
                  key={rt}
                  onClick={() => toggle(rt)}
                  style={{
                    padding: '20px', borderRadius: 20, textAlign: 'left',
                    border: `2px solid ${isSelected ? t.primary : 'rgba(0,0,0,0.08)'}`,
                    background: isSelected ? t.primaryBg : 'rgba(255,255,255,0.85)',
                    backdropFilter: 'blur(10px)', cursor: 'pointer', position: 'relative',
                    boxShadow: isSelected ? `0 8px 24px ${t.primary}20` : '0 2px 8px rgba(0,0,0,0.03)',
                    transition: 'all 0.2s',
                    transform: mounted ? 'none' : 'translateY(8px)',
                    animation: mounted ? `slideIn 0.4s ease ${i * 0.05}s backwards` : 'none',
                  }}
                >
                  {isBest && (
                    <div style={{
                      position: 'absolute', top: -8, right: 12,
                      background: `linear-gradient(135deg,${t.primary},${t.primary})`,
                      color: 'white', fontSize: 10, fontWeight: 800,
                      padding: '3px 10px', borderRadius: 100, letterSpacing: 0.5,
                      boxShadow: `0 4px 12px ${t.primary}40`,
                    }}>
                      ⭐ BEST FOR PAIRS
                    </div>
                  )}
                  <div style={{
                    fontSize: 28, marginBottom: 8,
                  }}>{info.icon}</div>
                  <h3 style={{
                    fontFamily: '"Playfair Display",serif', fontSize: 16, fontWeight: 700,
                    color: t.textPrimary, marginBottom: 4,
                  }}>
                    {info.label}
                  </h3>
                  <p style={{ fontSize: 12, color: t.textMuted, marginBottom: 8, lineHeight: 1.4 }}>
                    {info.desc}
                  </p>
                  <div style={{
                    fontSize: 11, fontWeight: 600, color: isSelected ? t.primary : t.textMuted,
                    padding: '4px 8px', borderRadius: 100, background: isSelected ? 'rgba(255,255,255,0.6)' : 'transparent',
                    display: 'inline-block',
                  }}>
                    {info.vibe}
                  </div>
                  {isSelected && (
                    <div style={{
                      position: 'absolute', top: 12, right: 12,
                      width: 22, height: 22, borderRadius: '50%',
                      background: t.primary, display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: 'white', fontSize: 13, fontWeight: 800,
                    }}>✓</div>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Selected count */}
        {selectedRoomTypes.size > 0 && (
          <div style={{ textAlign: 'center', fontSize: 13, color: t.primary, fontWeight: 600, marginBottom: 20 }}>
            ✓ {selectedRoomTypes.size} {selectedRoomTypes.size === 1 ? 'room type' : 'room types'} selected
          </div>
        )}

        {/* Submit */}
        <div style={{ position: 'sticky', bottom: 16 }}>
          <button onClick={handleSubmit} disabled={loading || selectedRoomTypes.size === 0} style={{
            width: '100%', padding: '16px', borderRadius: 16, border: 'none',
            background: selectedRoomTypes.size > 0 ? t.buttonGrad : 'rgba(0,0,0,0.08)',
            color: selectedRoomTypes.size > 0 ? 'white' : '#9ca3af',
            fontSize: 15, fontWeight: 700, cursor: 'pointer',
            boxShadow: selectedRoomTypes.size > 0 ? `0 8px 24px ${t.shadow}` : 'none',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            transition: 'all 0.15s',
          }}>
            {loading ? 'Saving & finding matches...' : <>Continue to Dashboard <ArrowRight size={18} /></>}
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