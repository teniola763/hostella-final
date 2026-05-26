/**
 * MatchedRingsBadge.tsx
 * Beautiful interlocking-circles badge shown when two students mutually match.
 * Animates in when first rendered.
 *
 * Usage:
 *   <MatchedRingsBadge
 *     yourName="Adaeze"
 *     partnerName="Chioma"
 *     hostelName="Trinity"
 *     roomId="A102"
 *     gender="female"
 *   />
 */
import { useEffect, useState } from 'react';
import { Sparkles, Home, MapPin } from 'lucide-react';

interface Props {
  yourName: string;
  partnerName: string;
  hostelName: string;
  roomId: string;
  gender?: 'male' | 'female';
}

export function MatchedRingsBadge({
  yourName, partnerName, hostelName, roomId, gender = 'female',
}: Props) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  const isGirls = gender === 'female';
  const c1 = isGirls ? '#f472b6' : '#3b82f6';
  const c2 = isGirls ? '#fb7185' : '#38bdf8';
  const tint = isGirls ? 'rgba(244,114,182,0.08)' : 'rgba(59,130,246,0.08)';

  const initial = (n: string) => n.split(' ').map(x => x[0]).join('').toUpperCase().slice(0, 2);

  return (
    <div
      style={{
        position: 'relative',
        background: `linear-gradient(135deg, ${c1} 0%, ${c2} 100%)`,
        borderRadius: 28,
        padding: '40px 28px 28px',
        color: 'white',
        overflow: 'hidden',
        boxShadow: `0 20px 60px ${c1}40`,
        opacity: mounted ? 1 : 0,
        transform: mounted ? 'translateY(0) scale(1)' : 'translateY(20px) scale(0.96)',
        transition: 'all 0.6s cubic-bezier(0.34, 1.56, 0.64, 1)',
      }}
    >
      {/* Sparkle decorations */}
      <Sparkles size={20}
        style={{ position: 'absolute', top: 24, left: 24, color: 'rgba(255,255,255,0.5)' }} />
      <Sparkles size={14}
        style={{ position: 'absolute', top: 56, right: 36, color: 'rgba(255,255,255,0.35)' }} />

      {/* Decorative orbs */}
      <div style={{
        position: 'absolute', right: -80, top: -80, width: 220, height: 220,
        borderRadius: '50%', background: 'rgba(255,255,255,0.08)',
      }} />
      <div style={{
        position: 'absolute', left: -60, bottom: -60, width: 180, height: 180,
        borderRadius: '50%', background: 'rgba(255,255,255,0.06)',
      }} />

      {/* ── The Interlocking Rings ──────────────────────── */}
      <div style={{
        display: 'flex', justifyContent: 'center', marginBottom: 20,
        position: 'relative', zIndex: 1,
      }}>
        <svg width={140} height={90} viewBox="0 0 140 90" fill="none">
          {/* Left ring */}
          <g style={{
            opacity: mounted ? 1 : 0,
            transform: mounted ? 'translateX(0)' : 'translateX(-30px)',
            transition: 'all 0.7s cubic-bezier(0.34, 1.56, 0.64, 1) 0.2s',
          }}>
            <circle cx={50} cy={45} r={32} fill="none" stroke="white" strokeWidth={4} />
          </g>

          {/* Right ring */}
          <g style={{
            opacity: mounted ? 1 : 0,
            transform: mounted ? 'translateX(0)' : 'translateX(30px)',
            transition: 'all 0.7s cubic-bezier(0.34, 1.56, 0.64, 1) 0.2s',
          }}>
            <circle cx={90} cy={45} r={32} fill="none" stroke="white" strokeWidth={4} />
          </g>

          {/* Intersection overlap (subtle highlight where circles meet) */}
          <g style={{
            opacity: mounted ? 0.4 : 0,
            transition: 'opacity 0.5s ease 0.9s',
          }}>
            <ellipse cx={70} cy={45} rx={10} ry={32} fill="white" />
          </g>
        </svg>
      </div>

      {/* "It's a match" label */}
      <div style={{ textAlign: 'center', marginBottom: 24, position: 'relative', zIndex: 1 }}>
        <p style={{
          fontSize: 11, fontWeight: 700, letterSpacing: 3,
          opacity: 0.85, marginBottom: 6, textTransform: 'uppercase',
        }}>
          ✨ Mutual Match
        </p>
        <h2 style={{
          fontFamily: '"Playfair Display", serif',
          fontSize: 'clamp(22px, 4vw, 28px)',
          fontWeight: 800, lineHeight: 1.2,
        }}>
          You & {partnerName.split(' ')[0]}
          <br />are roommates!
        </h2>
      </div>

      {/* Names with avatars */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        gap: 16, marginBottom: 28, position: 'relative', zIndex: 1,
      }}>
        {[yourName, partnerName].map((name, i) => (
          <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
            <div style={{
              width: 52, height: 52, borderRadius: '50%',
              background: 'rgba(255,255,255,0.25)',
              backdropFilter: 'blur(10px)',
              border: '2px solid rgba(255,255,255,0.4)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 16, fontWeight: 800,
            }}>
              {initial(name)}
            </div>
            <span style={{ fontSize: 12, fontWeight: 600, opacity: 0.95, maxWidth: 80, textAlign: 'center' }}>
              {i === 0 ? 'You' : name.split(' ')[0]}
            </span>
          </div>
        ))}
      </div>

      {/* Allocation card */}
      <div style={{
        background: 'rgba(255,255,255,0.18)',
        backdropFilter: 'blur(20px)',
        border: '1px solid rgba(255,255,255,0.3)',
        borderRadius: 18,
        padding: '16px 20px',
        position: 'relative', zIndex: 1,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
          <Home size={16} />
          <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.5, opacity: 0.85, textTransform: 'uppercase' }}>
            Allocated Room
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
          <span style={{ fontFamily: '"Playfair Display", serif', fontSize: 22, fontWeight: 700 }}>
            {hostelName}
          </span>
          <MapPin size={12} style={{ opacity: 0.6 }} />
          <span style={{ fontSize: 14, fontWeight: 600, opacity: 0.9 }}>
            Room {roomId}
          </span>
        </div>
      </div>
    </div>
  );
}