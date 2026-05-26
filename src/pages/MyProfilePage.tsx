import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/lib/theme';
// @ts-ignore
import { supabase } from '@/db/supabase';
import { toast } from 'sonner';
import { uploadAvatar } from '@/lib/avatar';
import {
  Camera, Edit3, Phone, AtSign, Home, BookOpen, GraduationCap,
  Mail, IdCard, Sparkles, Heart, Music, Loader2, X, Save,
} from 'lucide-react';

const HOSTEL_NAMES: Record<string, string> = {
  'trinity':'Trinity','pearl':'Pearl','queen-mary':'Queen Mary',
  'cooperative-queens':'Cooperative Queens','redwood':'Redwood',
  'cedar':'Cedar','trezadel':'Trezadel',
  'edc-boys':'EDC Boys','emerald':'Emerald','amethyst':'Amethyst',
  'faith':'Faith','pod':'Pod','cooperative-kings':'Cooperative Kings',
};

const HOBBY_SUGGESTIONS_GIRLS = [
  '📚 Reading', '🎨 Art', '🎵 Music', '🍰 Baking', '✨ Skincare',
  '💃 Dance', '🎬 Movies', '☕ Cafes', '🌱 Plants', '📸 Photography',
  '🧘 Yoga', '✍️ Journaling', '👗 Fashion', '🛍️ Shopping', '🐾 Pets',
];

const HOBBY_SUGGESTIONS_BOYS = [
  '⚽ Football', '🏀 Basketball', '🎮 Gaming', '🎬 Movies', '💻 Tech',
  '🎵 Music', '📚 Reading', '🚴 Cycling', '🏋️ Gym', '🎧 Podcasts',
  '🍔 Food', '📸 Photography', '✈️ Travel', '🏊 Swimming', '🏃 Running',
];

export default function MyProfilePage() {
  const { user, profile, refreshProfile } = useAuth();
  const t = useThemeTokens();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const userProfile = profile as any;

  const [hostelPrefs, setHostelPrefs] = useState<string[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [editing, setEditing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [mounted, setMounted] = useState(false);

  const [bio, setBio] = useState(userProfile?.bio || '');
  const [phone, setPhone] = useState(userProfile?.phone || '');
  const [ig, setIg] = useState(userProfile?.instagram_handle || '');
  const [tt, setTt] = useState(userProfile?.tiktok_handle || '');
  const [hobbies, setHobbies] = useState<string[]>(userProfile?.hobbies || []);
  const [saving, setSaving] = useState(false);

  const suggestions = t.isBoys ? HOBBY_SUGGESTIONS_BOYS : HOBBY_SUGGESTIONS_GIRLS;

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    if (!user) return;
    supabase.from('hostel_preferences').select('hostel_ids').eq('user_id', user.id).maybeSingle()
      .then(({ data }: { data: any }) => { if (data?.hostel_ids) setHostelPrefs(data.hostel_ids); });
    supabase.from('questionnaire_responses').select('personality_tags').eq('user_id', user.id).maybeSingle()
      .then(({ data }: { data: any }) => { if (data?.personality_tags) setTags(data.personality_tags); });
  }, [user]);

  useEffect(() => {
    if (userProfile) {
      setBio(userProfile.bio || '');
      setPhone(userProfile.phone || '');
      setIg(userProfile.instagram_handle || '');
      setTt(userProfile.tiktok_handle || '');
      setHobbies(userProfile.hobbies || []);
    }
  }, [userProfile]);

  const handleAvatarClick = () => fileInputRef.current?.click();

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setUploading(true);
    const { url, error } = await uploadAvatar(user.id, file);
    setUploading(false);
    if (error) { toast.error(error); return; }
    if (url) {
      toast.success('Profile picture updated! ✨');
      await refreshProfile();
    }
  };

  const toggleHobby = (hobby: string) => {
    setHobbies(h => h.includes(hobby) ? h.filter(x => x !== hobby) : [...h, hobby]);
  };

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    const { error } = await supabase
      .from('profiles')
      .update({
        bio: bio.trim() || null,
        phone: phone.trim() || null,
        instagram_handle: ig.trim().replace('@', '') || null,
        tiktok_handle: tt.trim().replace('@', '') || null,
        hobbies,
        updated_at: new Date().toISOString(),
      })
      .eq('id', user.id);
    setSaving(false);
    if (error) { toast.error('Failed to save'); return; }
    toast.success('Profile updated! ✨');
    await refreshProfile();
    setEditing(false);
  };

  const initials = (userProfile?.full_name || '').split(' ').map((n:string)=>n[0]).join('').toUpperCase().slice(0,2);

  return (
    <div style={{ minHeight: '100vh', background: t.pageBg, padding: '24px 16px 100px' }}>
      <div style={{ maxWidth: 720, margin: '0 auto' }}>

        <div style={{
          background: t.gradient, borderRadius: 28, padding: '40px 28px 80px',
          position: 'relative', overflow: 'hidden', marginBottom: 100,
          boxShadow: `0 20px 60px ${t.shadow}`,
          opacity: mounted ? 1 : 0, transform: mounted ? 'none' : 'translateY(12px)',
          transition: 'all 0.5s ease',
        }}>
          <div style={{ position: 'absolute', right: -60, top: -60, width: 200, height: 200, borderRadius: '50%', background: 'rgba(255,255,255,0.08)' }} />
          <div style={{ position: 'absolute', left: -40, bottom: 60, width: 160, height: 160, borderRadius: '50%', background: 'rgba(255,255,255,0.06)' }} />

          <div style={{ position: 'absolute', top: 24, right: 28, fontSize: 18, opacity: 0.5 }}>{t.emoji}</div>
          <div style={{ position: 'absolute', top: 60, left: 32, fontSize: 13, opacity: 0.4 }}>{t.emojiSet[1]}</div>
          <div style={{ position: 'absolute', bottom: 90, right: 50, fontSize: 14, opacity: 0.35 }}>{t.emojiSet[2]}</div>

          <button onClick={() => setEditing(true)} style={{
            position: 'absolute', top: 20, right: 20, zIndex: 2,
            background: 'rgba(255,255,255,0.25)', backdropFilter: 'blur(10px)',
            border: '1px solid rgba(255,255,255,0.3)', borderRadius: 100,
            padding: '8px 14px', display: 'flex', alignItems: 'center', gap: 6,
            color: 'white', fontSize: 12, fontWeight: 600, cursor: 'pointer',
          }}>
            <Edit3 size={14} /> Edit Profile
          </button>

          <div style={{ position: 'relative', zIndex: 1, color: 'white', textAlign: 'center', marginTop: 20 }}>
            <h1 style={{ fontFamily: '"Playfair Display",serif', fontSize: 'clamp(26px,4vw,34px)', fontWeight: 800, marginBottom: 6 }}>
              {userProfile?.full_name || 'Student'}
            </h1>
            <p style={{ fontSize: 14, opacity: 0.92, marginBottom: 4 }}>
              {userProfile?.department}
            </p>
            <p style={{ fontSize: 13, opacity: 0.78 }}>
              {userProfile?.year ? `${userProfile.year}00 Level` : ''} · {t.isBoys ? '♂ Male' : '♀ Female'}
            </p>
          </div>
        </div>

        <div style={{
          position: 'relative', marginTop: -160, marginBottom: 24,
          display: 'flex', justifyContent: 'center',
        }}>
          <div style={{
            width: 140, height: 140, borderRadius: '50%',
            background: userProfile?.avatar_url
              ? `url(${userProfile.avatar_url}) center / cover`
              : t.ringGrad,
            border: '5px solid white',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 42, fontWeight: 800, color: 'white',
            boxShadow: `0 12px 32px ${t.shadow}`,
            position: 'relative',
          }}>
            {!userProfile?.avatar_url && initials}

            <button onClick={handleAvatarClick} disabled={uploading} style={{
              position: 'absolute', bottom: 4, right: 4,
              width: 38, height: 38, borderRadius: '50%',
              background: t.primary, border: '3px solid white',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: uploading ? 'wait' : 'pointer', color: 'white',
              boxShadow: `0 4px 12px ${t.shadow}`,
            }}>
              {uploading ? <Loader2 size={16} className="animate-spin" /> : <Camera size={16} />}
            </button>
            <input ref={fileInputRef} type="file" accept="image/*" onChange={handleAvatarUpload} style={{ display: 'none' }} />
          </div>
        </div>

        {userProfile?.bio && (
          <div style={{
            background: 'rgba(255,255,255,0.85)', backdropFilter: 'blur(20px)',
            borderRadius: 20, padding: '20px 24px', marginBottom: 16,
            border: `1px solid ${t.border}`, boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
          }}>
            <p style={{
              fontSize: 15, color: t.textPrimary, lineHeight: 1.6,
              fontFamily: 'DM Sans, sans-serif', fontStyle: 'italic',
              textAlign: 'center',
            }}>
              "{userProfile.bio}"
            </p>
          </div>
        )}

        <div style={{
          background: 'rgba(255,255,255,0.85)', backdropFilter: 'blur(20px)',
          borderRadius: 20, padding: '24px', marginBottom: 16,
          border: `1px solid ${t.border}`, boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
        }}>
          <h2 style={{
            fontFamily: '"Playfair Display",serif', fontSize: 16, fontWeight: 700,
            color: t.textPrimary, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8,
          }}>
            <span style={{ fontSize: 18 }}>{t.emojiSet[0]}</span> Student Info
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 12 }}>
            {[
              { icon: <IdCard size={16} />, label: 'Student ID', value: userProfile?.student_id, private: true },
              { icon: <Mail size={16} />, label: 'Email', value: user?.email, private: true },
              { icon: <GraduationCap size={16} />, label: 'Department', value: userProfile?.department },
              { icon: <BookOpen size={16} />, label: 'Year', value: userProfile?.year ? `${userProfile.year}00 Level` : '—' },
            ].map(({ icon, label, value, private: priv }) => (
              <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0' }}>
                <div style={{
                  width: 36, height: 36, borderRadius: 10, background: t.primaryBg,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', color: t.primary,
                  flexShrink: 0,
                }}>
                  {icon}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 11, color: t.textMuted, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                    {label} {priv && <span style={{ opacity: 0.6 }}>· Private</span>}
                  </div>
                  <div style={{ fontSize: 14, color: t.textPrimary, fontWeight: 600, marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {value || '—'}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {hobbies.length > 0 && (
          <div style={{
            background: 'rgba(255,255,255,0.85)', backdropFilter: 'blur(20px)',
            borderRadius: 20, padding: '24px', marginBottom: 16,
            border: `1px solid ${t.border}`, boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
          }}>
            <h2 style={{
              fontFamily: '"Playfair Display",serif', fontSize: 16, fontWeight: 700,
              color: t.textPrimary, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8,
            }}>
              <span style={{ fontSize: 18 }}>{t.emojiSet[3]}</span> Hobbies & Interests
            </h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {hobbies.map((h, i) => (
                <span key={i} style={{
                  background: t.tagColors[i % t.tagColors.length], color: t.primaryDark,
                  padding: '7px 14px', borderRadius: 100, fontSize: 13, fontWeight: 600,
                }}>{h}</span>
              ))}
            </div>
          </div>
        )}

        {tags.length > 0 && (
          <div style={{
            background: 'rgba(255,255,255,0.85)', backdropFilter: 'blur(20px)',
            borderRadius: 20, padding: '24px', marginBottom: 16,
            border: `1px solid ${t.border}`, boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
          }}>
            <h2 style={{
              fontFamily: '"Playfair Display",serif', fontSize: 16, fontWeight: 700,
              color: t.textPrimary, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8,
            }}>
              <Sparkles size={18} color={t.primary} /> Personality Profile
            </h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {tags.map((tag, i) => (
                <span key={i} style={{
                  background: t.primaryBg, color: t.primary,
                  padding: '7px 14px', borderRadius: 100, fontSize: 13, fontWeight: 600,
                  border: `1px solid ${t.border}`,
                }}>{tag}</span>
              ))}
            </div>
          </div>
        )}

        <div style={{
          background: 'rgba(255,255,255,0.85)', backdropFilter: 'blur(20px)',
          borderRadius: 20, padding: '24px', marginBottom: 16,
          border: `1px solid ${t.border}`, boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <h2 style={{
              fontFamily: '"Playfair Display",serif', fontSize: 16, fontWeight: 700,
              color: t.textPrimary, display: 'flex', alignItems: 'center', gap: 8,
            }}>
              <Home size={18} color={t.primary} /> Preferred Hostels
            </h2>
            <button onClick={() => navigate('/hostel-preferences')} style={{
              background: 'transparent', border: 'none', cursor: 'pointer',
              color: t.primary, fontSize: 12, fontWeight: 600,
            }}>Edit →</button>
          </div>
          {hostelPrefs.length > 0 ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {hostelPrefs.map(id => (
                <span key={id} style={{
                  background: t.primaryBg2, color: t.primaryDark,
                  padding: '7px 14px', borderRadius: 100, fontSize: 13, fontWeight: 600,
                }}>{HOSTEL_NAMES[id] || id}</span>
              ))}
            </div>
          ) : (
            <p style={{ fontSize: 13, color: t.textMuted }}>No hostels picked yet — tap Edit to choose.</p>
          )}
        </div>

        <div style={{
          background: 'rgba(255,255,255,0.85)', backdropFilter: 'blur(20px)',
          borderRadius: 20, padding: '24px', marginBottom: 16,
          border: `1px solid ${t.border}`, boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
        }}>
          <h2 style={{
            fontFamily: '"Playfair Display",serif', fontSize: 16, fontWeight: 700,
            color: t.textPrimary, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8,
          }}>
            <Heart size={18} color={t.primary} /> Contact & Social
          </h2>
          <p style={{ fontSize: 11, color: t.textMuted, marginBottom: 12, fontStyle: 'italic' }}>
            Only visible to your matched roommates.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[
              { icon: <Phone size={16} />,  label: 'Phone',     value: userProfile?.phone },
              { icon: <AtSign size={16} />, label: 'Instagram', value: userProfile?.instagram_handle ? `@${userProfile.instagram_handle}` : null },
              { icon: <Music size={16} />,  label: 'TikTok',    value: userProfile?.tiktok_handle ? `@${userProfile.tiktok_handle}` : null },
            ].map(({ icon, label, value }) => (
              <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{
                  width: 32, height: 32, borderRadius: 10, background: t.primaryBg,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', color: t.primary,
                  flexShrink: 0,
                }}>{icon}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 11, color: t.textMuted, fontWeight: 600 }}>{label}</div>
                  <div style={{ fontSize: 14, color: value ? t.textPrimary : t.textMuted, fontWeight: 600 }}>
                    {value || 'Not added yet'}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {editing && (
        <div onClick={() => setEditing(false)} style={{
          position: 'fixed', inset: 0, zIndex: 100,
          background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(10px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: 16, animation: 'fadeIn 0.2s ease',
        }}>
          <div onClick={e => e.stopPropagation()} style={{
            background: 'white', borderRadius: 24, padding: 0,
            maxWidth: 500, width: '100%', maxHeight: '90vh', overflowY: 'auto',
            boxShadow: '0 24px 60px rgba(0,0,0,0.25)',
          }}>
            <div style={{
              padding: '20px 24px', borderBottom: `1px solid ${t.border}`,
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              position: 'sticky', top: 0, background: 'white', zIndex: 1, borderRadius: '24px 24px 0 0',
            }}>
              <h2 style={{ fontFamily: '"Playfair Display",serif', fontSize: 20, fontWeight: 800, color: t.textPrimary }}>
                Edit Profile
              </h2>
              <button onClick={() => setEditing(false)} style={{
                width: 32, height: 32, borderRadius: '50%', border: 'none',
                background: 'rgba(0,0,0,0.05)', cursor: 'pointer', color: t.textMuted,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <X size={16} />
              </button>
            </div>

            <div style={{ padding: 24 }}>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: t.textPrimary, marginBottom: 6 }}>
                About me
              </label>
              <textarea
                value={bio} onChange={e => setBio(e.target.value)}
                placeholder="Tell us about yourself..." maxLength={200}
                style={{
                  width: '100%', padding: '12px 14px', borderRadius: 12,
                  border: `1.5px solid ${t.border}`, fontSize: 14, fontFamily: 'inherit',
                  minHeight: 80, resize: 'vertical', marginBottom: 6,
                }}
              />
              <p style={{ fontSize: 11, color: t.textMuted, marginBottom: 20, textAlign: 'right' }}>
                {bio.length}/200
              </p>

              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: t.textPrimary, marginBottom: 8 }}>
                Hobbies & Interests
              </label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 20 }}>
                {suggestions.map(h => {
                  const isSelected = hobbies.includes(h);
                  return (
                    <button key={h} onClick={() => toggleHobby(h)} style={{
                      padding: '7px 13px', borderRadius: 100,
                      border: `1.5px solid ${isSelected ? t.primary : 'rgba(0,0,0,0.08)'}`,
                      background: isSelected ? t.primaryBg : 'white',
                      color: isSelected ? t.primary : t.textPrimary,
                      fontSize: 12, fontWeight: 600, cursor: 'pointer',
                      transition: 'all 0.15s',
                    }}>
                      {h}
                    </button>
                  );
                })}
              </div>

              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: t.textPrimary, marginBottom: 6 }}>
                Phone <span style={{ fontWeight: 400, color: t.textMuted, fontSize: 11 }}>(only matches see this)</span>
              </label>
              <input
                type="tel" value={phone} onChange={e => setPhone(e.target.value)}
                placeholder="+234 ..." style={{
                  width: '100%', padding: '12px 14px', borderRadius: 12,
                  border: `1.5px solid ${t.border}`, fontSize: 14, marginBottom: 16,
                }}
              />

              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: t.textPrimary, marginBottom: 6 }}>
                Instagram handle
              </label>
              <div style={{ position: 'relative', marginBottom: 16 }}>
                <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: t.textMuted, fontSize: 14 }}>@</span>
                <input
                  type="text" value={ig.replace('@', '')} onChange={e => setIg(e.target.value)}
                  placeholder="yourusername" style={{
                    width: '100%', padding: '12px 14px 12px 30px', borderRadius: 12,
                    border: `1.5px solid ${t.border}`, fontSize: 14,
                  }}
                />
              </div>

              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: t.textPrimary, marginBottom: 6 }}>
                TikTok handle
              </label>
              <div style={{ position: 'relative', marginBottom: 24 }}>
                <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: t.textMuted, fontSize: 14 }}>@</span>
                <input
                  type="text" value={tt.replace('@', '')} onChange={e => setTt(e.target.value)}
                  placeholder="yourusername" style={{
                    width: '100%', padding: '12px 14px 12px 30px', borderRadius: 12,
                    border: `1.5px solid ${t.border}`, fontSize: 14,
                  }}
                />
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                <button onClick={() => setEditing(false)} style={{
                  flex: 1, padding: '13px', borderRadius: 12, border: `1.5px solid ${t.border}`,
                  background: 'white', cursor: 'pointer', fontSize: 14, fontWeight: 600, color: t.textMuted,
                }}>
                  Cancel
                </button>
                <button onClick={handleSave} disabled={saving} style={{
                  flex: 1, padding: '13px', borderRadius: 12, border: 'none',
                  background: t.buttonGrad, color: 'white',
                  fontSize: 14, fontWeight: 700, cursor: 'pointer',
                  boxShadow: `0 4px 12px ${t.shadow}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                }}>
                  {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        .animate-spin { animation: spin 0.8s linear infinite; }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}