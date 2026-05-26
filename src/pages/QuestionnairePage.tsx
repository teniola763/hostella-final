import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
// @ts-ignore
import { supabase } from '@/db/supabase';
import { toast } from 'sonner';
import { ChevronLeft, ChevronRight, CheckCircle } from 'lucide-react';
import type { QuestionnaireStep } from '@/types/types';

const STEPS: QuestionnaireStep[] = [
  { key: 'sleep_schedule', question: 'What is your typical sleep schedule?', options: ['Early bird (sleep before 10 PM, wake before 7 AM)', 'Moderate (sleep 10 PM–12 AM, wake 7–9 AM)', 'Night owl (sleep after 12 AM, wake after 9 AM)'] },
  { key: 'cleanliness', question: 'How would you describe your cleanliness habits?', options: ['Very organized — everything has its place', 'Moderately tidy — clean regularly', 'Relaxed — comfortable with some mess'] },
  { key: 'social_preference', question: 'What is your social preference in shared spaces?', options: ['Very social — love having guests over', 'Moderately social — occasional gatherings', 'Private — prefer quiet personal space'] },
  { key: 'study_habits', question: 'How do you prefer to study?', options: ['Quiet studier — need complete silence', 'Flexible — can study with background noise', 'Social studier — prefer group study sessions'] },
  { key: 'lifestyle', question: 'How would you describe your overall lifestyle?', options: ['Active — sports and outdoor activities', 'Balanced — mix of activities and relaxation', 'Relaxed — prefer indoor and quiet activities'] },
];

const EMOJI = ['🌅', '✨', '🤝', '📚', '🌿'];

export default function QuestionnairePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { theme } = useTheme();

  const isGirls = theme === 'girls';
  const isBoys  = theme === 'boys';
  const primary   = isGirls ? '#f472b6' : isBoys ? '#3b82f6' : '#a855f7';
  const primary2  = isGirls ? '#fb7185' : isBoys ? '#38bdf8' : '#c084fc';
  const primaryBg = isGirls ? 'rgba(244,114,182,0.08)' : isBoys ? 'rgba(59,130,246,0.08)' : 'rgba(168,85,247,0.08)';

  const [step, setStep]         = useState(0);
  const [responses, setRes]     = useState<Record<string, string>>({});
  const [loading, setLoading]   = useState(false);

  const current  = STEPS[step];
  const progress = ((step + 1) / STEPS.length) * 100;
  const selected = responses[current.key];

  const handleNext = () => {
    if (!selected) { toast.error('Please select an option to continue.'); return; }
    if (step < STEPS.length - 1) { setStep(s => s + 1); return; }
    handleSubmit();
  };

  const handleSubmit = async () => {
    if (!user) return;
    setLoading(true);

    const tags: string[] = [];
    if (responses.sleep_schedule?.includes('Early bird')) tags.push('Early Riser');
    if (responses.sleep_schedule?.includes('Night owl')) tags.push('Night Owl');
    if (responses.cleanliness?.includes('organized')) tags.push('Organised');
    if (responses.social_preference?.includes('Very social')) tags.push('Social Butterfly');
    if (responses.social_preference?.includes('Private')) tags.push('Introverted');
    if (responses.study_habits?.includes('Quiet')) tags.push('Quiet Studier');
    if (responses.study_habits?.includes('Social')) tags.push('Group Studier');
    if (responses.lifestyle?.includes('Active')) tags.push('Active Lifestyle');

    // Check if a response already exists
    const { data: existing } = await supabase
      .from('questionnaire_responses')
      .select('id')
      .eq('user_id', user.id)
      .maybeSingle();

    let error;
    if (existing) {
      // Update existing record
      ({ error } = await supabase
        .from('questionnaire_responses')
        .update({ responses, personality_tags: tags })
        .eq('user_id', user.id));
    } else {
      // Insert new record
      ({ error } = await supabase
        .from('questionnaire_responses')
        .insert({ user_id: user.id, responses, personality_tags: tags }));
    }

    setLoading(false);
    if (error) {
      console.error('Save error:', error);
      toast.error('Failed to save. Please try again.');
      return;
    }
    navigate('/success');
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: isGirls
        ? 'radial-gradient(ellipse at 80% 0%,rgba(251,207,232,0.5) 0%,transparent 55%),radial-gradient(ellipse at 0% 100%,rgba(253,242,248,0.4) 0%,transparent 55%),#fff'
        : isBoys
        ? 'radial-gradient(ellipse at 80% 0%,rgba(186,230,255,0.5) 0%,transparent 55%),radial-gradient(ellipse at 0% 100%,rgba(219,234,254,0.4) 0%,transparent 55%),#fff'
        : '#fff',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '32px 16px',
    }}>
      <div style={{ width: '100%', maxWidth: 560 }}>

        {/* Step counter */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <span style={{ fontSize: 13, color: '#9ca3af', fontWeight: 500 }}>
            Question {step + 1} of {STEPS.length}
          </span>
          <span style={{ fontSize: 13, fontWeight: 700, color: primary }}>
            {Math.round(progress)}% complete
          </span>
        </div>

        {/* Progress bar */}
        <div style={{ height: 6, background: 'rgba(0,0,0,0.06)', borderRadius: 100, marginBottom: 32, overflow: 'hidden' }}>
          <div style={{
            height: '100%', borderRadius: 100, width: `${progress}%`,
            background: `linear-gradient(90deg,${primary},${primary2})`,
            transition: 'width 0.4s ease',
          }} />
        </div>

        {/* Card */}
        <div style={{
          background: 'rgba(255,255,255,0.85)', backdropFilter: 'blur(20px)',
          borderRadius: 28, padding: '40px', border: '1px solid rgba(0,0,0,0.06)',
          boxShadow: '0 8px 40px rgba(0,0,0,0.07)',
        }}>
          {/* Emoji + Question */}
          <div style={{ textAlign: 'center', marginBottom: 32 }}>
            <div style={{
              width: 64, height: 64, borderRadius: 20, background: primaryBg,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 28, margin: '0 auto 16px',
            }}>
              {EMOJI[step]}
            </div>
            <h2 style={{ fontFamily: '"Playfair Display",serif', fontSize: 'clamp(18px,3vw,22px)', fontWeight: 700, color: '#1a1a2e', lineHeight: 1.35 }}>
              {current.question}
            </h2>
          </div>

          {/* Options */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 32 }}>
            {current.options.map((opt, i) => {
              const isSelected = selected === opt;
              return (
                <button key={i} onClick={() => setRes(r => ({ ...r, [current.key]: opt }))} style={{
                  padding: '16px 20px', borderRadius: 16, border: `2px solid ${isSelected ? primary : 'rgba(0,0,0,0.08)'}`,
                  background: isSelected ? primaryBg : 'white', cursor: 'pointer', textAlign: 'left',
                  display: 'flex', alignItems: 'center', gap: 14, transition: 'all 0.15s',
                  boxShadow: isSelected ? `0 4px 16px ${primary}20` : 'none',
                }}>
                  <div style={{
                    width: 22, height: 22, borderRadius: '50%', border: `2px solid ${isSelected ? primary : 'rgba(0,0,0,0.15)'}`,
                    background: isSelected ? primary : 'white', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    flexShrink: 0, transition: 'all 0.15s',
                  }}>
                    {isSelected && <CheckCircle size={14} color="white" />}
                  </div>
                  <span style={{ fontSize: 14, color: isSelected ? '#1a1a2e' : '#6b7280', fontWeight: isSelected ? 600 : 400, lineHeight: 1.4 }}>
                    {opt}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Navigation */}
          <div style={{ display: 'flex', gap: 12 }}>
            {step > 0 && (
              <button onClick={() => setStep(s => s - 1)} style={{
                display: 'flex', alignItems: 'center', gap: 6, padding: '12px 20px',
                borderRadius: 14, border: '1.5px solid rgba(0,0,0,0.10)', background: 'white',
                cursor: 'pointer', fontSize: 14, fontWeight: 600, color: '#6b7280',
              }}>
                <ChevronLeft size={16} /> Back
              </button>
            )}
            <button onClick={handleNext} disabled={loading || !selected} style={{
              flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
              padding: '13px', borderRadius: 14, border: 'none',
              background: selected ? `linear-gradient(135deg,${primary},${primary2})` : 'rgba(0,0,0,0.08)',
              cursor: selected ? 'pointer' : 'not-allowed', fontSize: 14, fontWeight: 700, color: selected ? 'white' : '#9ca3af',
              boxShadow: selected ? `0 4px 16px ${primary}35` : 'none', transition: 'all 0.15s',
            }}>
              {loading ? 'Saving...' : step === STEPS.length - 1 ? 'Complete Profile ✨' : <>Next <ChevronRight size={16} /></>}
            </button>
          </div>
        </div>

        {/* Step dots */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 24 }}>
          {STEPS.map((_, i) => (
            <div key={i} style={{
              height: 6, borderRadius: 100, transition: 'all 0.3s',
              width: i === step ? 24 : 6,
              background: i <= step ? primary : 'rgba(0,0,0,0.12)',
            }} />
          ))}
        </div>
      </div>
    </div>
  );
}