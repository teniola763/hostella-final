import { useState } from 'react';
import { toast } from 'sonner';
import { Sliders, Save, AlertCircle, RotateCcw } from 'lucide-react';

const DEFAULT_WEIGHTS = {
  personality: 30,
  sleepSchedule: 20,
  cleanliness: 20,
  studyHabits: 15,
  socialPreference: 15,
};

export default function AdminSettingsPage() {
  const [weights, setWeights] = useState({ ...DEFAULT_WEIGHTS });
  const [registrationOpen, setRegistrationOpen] = useState(true);

  const total = Object.values(weights).reduce((a, b) => a + b, 0);
  const isValid = total === 100;

  const handleSave = () => {
    if (!isValid) {
      toast.error(`Weights must total 100% (currently ${total}%)`);
      return;
    }
    localStorage.setItem('mcdm_weights', JSON.stringify(weights));
    localStorage.setItem('registration_open', String(registrationOpen));
    toast.success('Settings saved');
  };

  const handleReset = () => {
    setWeights({ ...DEFAULT_WEIGHTS });
    toast.success('Reset to defaults');
  };

  return (
    <div style={{ padding: '32px 40px', maxWidth: 880, margin: '0 auto' }}>

      <div style={{ marginBottom: 24 }}>
        <p style={{ fontSize: 13, color: '#64748b', fontWeight: 600, marginBottom: 4 }}>SETTINGS</p>
        <h1 style={{ fontFamily: '"Playfair Display",serif', fontSize: 32, fontWeight: 800, color: '#0f172a' }}>
          System Settings
        </h1>
        <p style={{ color: '#64748b', fontSize: 14, marginTop: 4 }}>
          Tune the matching algorithm and platform behavior
        </p>
      </div>

      {/* MCDM Weights */}
      <div style={{
        background: 'white', borderRadius: 16, padding: 24,
        border: '1px solid #e2e8f0', marginBottom: 16,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
          <div style={{
            width: 40, height: 40, borderRadius: 10, background: '#f3e8ff',
            display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#7c3aed',
          }}>
            <Sliders size={20} />
          </div>
          <div>
            <h2 style={{ fontFamily: '"Playfair Display",serif', fontSize: 18, fontWeight: 700, color: '#0f172a' }}>
              MCDM Weights
            </h2>
            <p style={{ fontSize: 12, color: '#64748b' }}>
              Importance of each criterion in the TOPSIS algorithm
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {Object.entries(weights).map(([key, val]) => (
            <div key={key}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <label style={{ fontSize: 13, fontWeight: 600, color: '#0f172a', textTransform: 'capitalize' }}>
                  {key.replace(/([A-Z])/g, ' $1').trim()}
                </label>
                <span style={{ fontSize: 13, fontWeight: 700, color: '#7c3aed' }}>{val}%</span>
              </div>
              <input
                type="range" min={0} max={50} value={val}
                onChange={e => setWeights({ ...weights, [key]: +e.target.value })}
                style={{ width: '100%' }}
              />
            </div>
          ))}
        </div>

        <div style={{
          marginTop: 20, padding: 14, borderRadius: 10,
          background: isValid ? '#d1fae5' : '#fef3c7',
          display: 'flex', alignItems: 'center', gap: 10,
        }}>
          {!isValid && <AlertCircle size={16} color="#92400e" />}
          <span style={{ fontSize: 13, fontWeight: 600, color: isValid ? '#065f46' : '#92400e' }}>
            {isValid ? `✓ Weights total 100%` : `Total: ${total}% (must equal 100%)`}
          </span>
        </div>

        <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
          <button onClick={handleReset} style={{
            padding: '10px 16px', borderRadius: 10, border: '1px solid #e2e8f0',
            background: 'white', cursor: 'pointer', fontSize: 13, fontWeight: 600,
            color: '#475569', display: 'flex', alignItems: 'center', gap: 6,
          }}>
            <RotateCcw size={14} /> Reset to Defaults
          </button>
        </div>
      </div>

      {/* Registration toggle */}
      <div style={{
        background: 'white', borderRadius: 16, padding: 24,
        border: '1px solid #e2e8f0', marginBottom: 16,
      }}>
        <h2 style={{ fontFamily: '"Playfair Display",serif', fontSize: 18, fontWeight: 700, color: '#0f172a', marginBottom: 16 }}>
          Platform Controls
        </h2>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontSize: 14, fontWeight: 600, color: '#0f172a' }}>Allow new registrations</div>
            <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
              When off, new users can't sign up
            </div>
          </div>
          <button onClick={() => setRegistrationOpen(!registrationOpen)} style={{
            width: 48, height: 28, borderRadius: 100, border: 'none',
            background: registrationOpen ? '#10b981' : '#cbd5e1',
            position: 'relative', cursor: 'pointer', transition: 'all 0.2s',
          }}>
            <div style={{
              width: 22, height: 22, borderRadius: '50%', background: 'white',
              position: 'absolute', top: 3, left: registrationOpen ? 23 : 3,
              boxShadow: '0 1px 3px rgba(0,0,0,0.2)', transition: 'left 0.2s',
            }} />
          </button>
        </div>
      </div>

      {/* Save */}
      <button onClick={handleSave} style={{
        width: '100%', padding: 14, borderRadius: 12, border: 'none',
        background: '#0f172a', color: 'white', cursor: 'pointer',
        fontSize: 14, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
      }}>
        <Save size={16} /> Save Settings
      </button>
    </div>
  );
}