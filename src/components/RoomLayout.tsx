import { Bed, Crown } from 'lucide-react';

type RoomType = '1-man' | '2-man' | '3-man' | '4-man' | '5-man' | '8-man';

interface RoomLayoutProps {
  roomType: string;            // accepts any string but normalizes
  yourBed?: number;
  partnerBed?: number;
  occupiedBeds?: number[];
  gender?: 'female' | 'male' | string;
  partnerName?: string;
}

// Normalize incoming roomType to a known type (defensive)
function normalizeRoomType(rt: string): RoomType {
  const cleaned = (rt || '').toLowerCase().trim().replace(/\s+/g, '-');
  if (cleaned === '1-man' || cleaned === '1man' || cleaned === 'single' || cleaned === '1') return '1-man';
  if (cleaned === '2-man' || cleaned === '2man' || cleaned === 'double' || cleaned === '2') return '2-man';
  if (cleaned === '3-man' || cleaned === '3man' || cleaned === 'triple' || cleaned === '3') return '3-man';
  if (cleaned === '4-man' || cleaned === '4man' || cleaned === 'quad'   || cleaned === '4') return '4-man';
  if (cleaned === '5-man' || cleaned === '5man' || cleaned === 'quint'  || cleaned === '5') return '5-man';
  if (cleaned === '8-man' || cleaned === '8man' || cleaned === 'octuple' || cleaned === '8') return '8-man';
  return '2-man';  // safe fallback
}

export function RoomLayout({
  roomType,
  yourBed = 1,
  partnerBed = 2,
  occupiedBeds = [],
  gender = 'female',
  partnerName = 'Roommate',
}: RoomLayoutProps) {
  const normalizedType = normalizeRoomType(roomType);
  const totalBeds = parseInt(normalizedType.charAt(0));

  const isBoys = gender === 'male';
  const primary  = isBoys ? '#3b82f6' : '#f472b6';
  const primary2 = isBoys ? '#38bdf8' : '#fb7185';

  const getBedState = (bedNum: number) => {
    if (bedNum === yourBed) return 'you';
    if (bedNum === partnerBed) return 'partner';
    if (occupiedBeds.includes(bedNum)) return 'occupied';
    return 'empty';
  };

  const getBedStyle = (state: string) => {
    switch (state) {
      case 'you':
        return {
          background: `linear-gradient(135deg, ${primary}, ${primary2})`,
          color: 'white',
          border: 'none',
          boxShadow: `0 6px 16px ${primary}40`,
        };
      case 'partner':
        return {
          background: 'rgba(255,255,255,0.95)',
          color: primary,
          border: `2px solid ${primary}`,
          boxShadow: `0 4px 12px ${primary}30`,
        };
      case 'occupied':
        return {
          background: 'rgba(0,0,0,0.06)',
          color: '#9ca3af',
          border: '2px solid rgba(0,0,0,0.08)',
        };
      default:
        return {
          background: 'rgba(0,0,0,0.02)',
          color: '#d1d5db',
          border: '2px dashed rgba(0,0,0,0.12)',
        };
    }
  };

  const getBedLabel = (state: string, num: number) => {
    if (state === 'you') return 'You';
    if (state === 'partner') return partnerName;
    if (state === 'occupied') return `Bed ${num}`;
    return 'Empty';
  };

  // ── 8-MAN BUNK SYSTEM ────────────────────────────────
  if (normalizedType === '8-man') {
    return (
      <div style={{
        padding: '24px', background: 'rgba(255,255,255,0.85)',
        backdropFilter: 'blur(20px)', borderRadius: 20,
        border: '1px solid rgba(0,0,0,0.06)',
      }}>
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          marginBottom: 16,
        }}>
          <h3 style={{
            fontFamily: '"Playfair Display",serif', fontSize: 16, fontWeight: 700, color: '#1a1a2e',
          }}>Room Layout</h3>
          <span style={{
            fontSize: 11, padding: '4px 10px', borderRadius: 100,
            background: '#fef3c7', color: '#92400e', fontWeight: 700,
          }}>8-MAN BUNK ROOM</span>
        </div>

        <p style={{ fontSize: 12, color: '#9ca3af', marginBottom: 16 }}>
          4 bunk beds · upper and lower berths
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }}>
          {[1, 2, 3, 4].map(bunk => {
            const upper = (bunk - 1) * 2 + 1;
            const lower = (bunk - 1) * 2 + 2;
            return (
              <div key={bunk} style={{
                padding: 10, background: 'rgba(0,0,0,0.02)', borderRadius: 12,
              }}>
                <div style={{ fontSize: 10, fontWeight: 700, color: '#9ca3af', marginBottom: 6, letterSpacing: 1 }}>
                  BUNK {bunk}
                </div>
                {[upper, lower].map(b => {
                  const state = getBedState(b);
                  const label = getBedLabel(state, b);
                  return (
                    <div key={b} style={{
                      ...getBedStyle(state),
                      padding: '8px 10px', borderRadius: 8, fontSize: 11, fontWeight: 700,
                      marginBottom: b === upper ? 4 : 0,
                      display: 'flex', alignItems: 'center', gap: 6,
                    }}>
                      <Bed size={12} />
                      <span style={{ flex: 1 }}>{b === upper ? 'Upper' : 'Lower'}: {label}</span>
                      {state === 'you' && <Crown size={11} />}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>

        <Legend isBoys={isBoys} primary={primary} />
      </div>
    );
  }

  // ── 1-MAN through 5-MAN ROOMS ─────────────────────────
  const gridCols = totalBeds <= 2 ? totalBeds : totalBeds <= 4 ? 2 : 3;
  const isBestForPairs = normalizedType === '2-man';

  return (
    <div style={{
      padding: '24px', background: 'rgba(255,255,255,0.85)',
      backdropFilter: 'blur(20px)', borderRadius: 20,
      border: '1px solid rgba(0,0,0,0.06)',
    }}>
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        marginBottom: 16,
      }}>
        <h3 style={{
          fontFamily: '"Playfair Display",serif', fontSize: 16, fontWeight: 700, color: '#1a1a2e',
        }}>Room Layout</h3>
        <span style={{
          fontSize: 11, padding: '4px 10px', borderRadius: 100,
          background: isBestForPairs ? '#d1fae5' : '#dbeafe',
          color:      isBestForPairs ? '#065f46' : '#1e40af',
          fontWeight: 700,
        }}>
          {normalizedType.toUpperCase()} ROOM {isBestForPairs && '⭐'}
        </span>
      </div>

      <p style={{ fontSize: 12, color: '#9ca3af', marginBottom: 16 }}>
        {totalBeds === 1 && 'Private single room'}
        {totalBeds === 2 && 'Private room for you and your roommate'}
        {totalBeds === 3 && '3 single beds in a shared room'}
        {totalBeds === 4 && '4 single beds in a shared room'}
        {totalBeds === 5 && '5 single beds in a shared room'}
      </p>

      <div style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${gridCols}, 1fr)`,
        gap: 10,
      }}>
        {Array.from({ length: totalBeds }, (_, i) => i + 1).map(bedNum => {
          const state = getBedState(bedNum);
          const label = getBedLabel(state, bedNum);
          return (
            <div key={bedNum} style={{
              ...getBedStyle(state),
              padding: '16px 12px', borderRadius: 14,
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
              transition: 'all 0.2s',
              position: 'relative',
            }}>
              <Bed size={20} />
              <div style={{ fontSize: 11, fontWeight: 700, textAlign: 'center' }}>{label}</div>
              {state === 'you' && <Crown size={12} style={{ position: 'absolute', top: 6, right: 6 }} />}
            </div>
          );
        })}
      </div>

      <Legend isBoys={isBoys} primary={primary} />
    </div>
  );
}

function Legend({ isBoys: _isBoys, primary }: { isBoys: boolean; primary: string }) {
  return (
    <div style={{
      display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 16, paddingTop: 12,
      borderTop: '1px solid rgba(0,0,0,0.06)', fontSize: 11, color: '#6b7280',
    }}>
      <LegendDot color={primary} label="You" />
      <LegendDot color="white" borderColor={primary} label="Roommate" />
      <LegendDot color="rgba(0,0,0,0.1)" label="Occupied" />
      <LegendDot color="white" borderColor="rgba(0,0,0,0.1)" dashed label="Empty" />
    </div>
  );
}

function LegendDot({ color, label, borderColor, dashed }: any) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
      <div style={{
        width: 10, height: 10, borderRadius: 3,
        background: color,
        border: borderColor ? `1.5px ${dashed ? 'dashed' : 'solid'} ${borderColor}` : 'none',
      }} />
      <span style={{ fontWeight: 600 }}>{label}</span>
    </div>
  );
}