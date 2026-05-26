import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
// @ts-ignore
import { supabase } from '@/db/supabase';
import { toast } from 'sonner';
import { Heart, Loader2, User, Mail, Lock, Eye, EyeOff } from 'lucide-react';

const DEPARTMENTS = [
  'Computer Science','Mechatronics','Accounting','Business Administration',
  'Finance','Economics','Mass Communication','Strategic Communications',
  'Information Science and Media Studies','Film and Multimedia Studies',
  'Mechanical Engineering','Electrical/Electronic Engineering',
];

const sel = 'w-full rounded-xl border border-input bg-background/60 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring';

export default function Register() {
  const navigate = useNavigate();

  const [loading, setLoading]   = useState(false);
  const [agreed, setAgreed]     = useState(false);
  const [showPw, setShowPw]     = useState(false);
  const [form, setForm] = useState({
    full_name:'', student_id:'', email:'', department:'', year:'', gender:'', password:'', confirm:'',
  });

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;

    // Validation
    if (!form.email.trim().toLowerCase().endsWith('@pau.edu.ng')) {
      toast.error('Please use your PAU email address (@pau.edu.ng)'); return;
    }
    if (!agreed)                          { toast.error('Please agree to the terms.'); return; }
    if (form.password.length < 6)         { toast.error('Password must be at least 6 characters.'); return; }
    if (form.password !== form.confirm)   { toast.error('Passwords do not match.'); return; }
    if (!form.gender)                     { toast.error('Please select your gender.'); return; }
    if (!form.year)                       { toast.error('Please select your year.'); return; }
    if (!form.department)                 { toast.error('Please select your department.'); return; }
    if (!form.student_id.trim())          { toast.error('Please enter your student ID.'); return; }

    setLoading(true);

    try {
      const email = form.email.trim().toLowerCase();

      // ═══════════════════════════════════════════════
      //  STEP 1: Sign up — creates auth user
      // ═══════════════════════════════════════════════
      console.log('1️⃣ Signing up...');
      const { data: signUpData, error: authError } = await supabase.auth.signUp({
        email,
        password: form.password,
        options: {
          data: {
            full_name: form.full_name.trim(),
            gender: form.gender,
            student_id: form.student_id.trim(),
            department: form.department,
            year: form.year,
          },
        },
      });

      if (authError) {
        toast.error(authError.message || 'Registration failed');
        setLoading(false);
        return;
      }

      if (!signUpData.user) {
        toast.error('Account creation failed. Please try again.');
        setLoading(false);
        return;
      }

      console.log('✅ User created:', signUpData.user.id);

      // ═══════════════════════════════════════════════
      //  STEP 2: Explicit sign-in — establishes session
      //  This guarantees auth.uid() works for the upsert
      // ═══════════════════════════════════════════════
      console.log('2️⃣ Signing in to establish session...');
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password: form.password,
      });

      if (signInError) {
        console.error('Sign-in error:', signInError);
        // Continue anyway - user might already have a session
      }

      // ═══════════════════════════════════════════════
      //  STEP 3: Wait briefly for session to propagate
      // ═══════════════════════════════════════════════
      await new Promise(resolve => setTimeout(resolve, 300));

      // ═══════════════════════════════════════════════
      //  STEP 4: Upsert FULL profile with all fields
      // ═══════════════════════════════════════════════
      console.log('3️⃣ Saving profile fields...');
      const profileData = {
        id: signUpData.user.id,
        full_name: form.full_name.trim(),
        student_id: form.student_id.trim(),
        department: form.department,
        year: form.year,
        gender: form.gender,
        role: 'user',
      };

      const { error: upsertError } = await supabase
        .from('profiles')
        .upsert(profileData, { onConflict: 'id' });

      if (upsertError) {
        console.error('❌ Profile upsert failed:', upsertError);
        toast.error('Profile fields failed to save. Please update them manually.');
      } else {
        console.log('✅ Profile saved with all fields');
      }

      // ═══════════════════════════════════════════════
      //  STEP 5: Verify by reading the profile back
      // ═══════════════════════════════════════════════
      const { data: verifyProfile } = await supabase
        .from('profiles')
        .select('full_name, student_id, year, gender, department')
        .eq('id', signUpData.user.id)
        .single();

      console.log('🔍 Verified profile:', verifyProfile);

      // If any field is missing, try one more update
      if (verifyProfile && (!verifyProfile.student_id || !verifyProfile.year || !verifyProfile.gender)) {
        console.log('⚠️ Some fields missing — retrying update');
        await supabase
          .from('profiles')
          .update({
            student_id: form.student_id.trim(),
            department: form.department,
            year: form.year,
            gender: form.gender,
          })
          .eq('id', signUpData.user.id);
      }

      // ═══════════════════════════════════════════════
      //  Done — navigate to questionnaire
      // ═══════════════════════════════════════════════
      toast.success('Account created! ✨');
      navigate('/questionnaire');
    } catch (err: any) {
      console.error('Registration error:', err);
      toast.error(err.message || 'Something went wrong. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-hostella-gradient relative flex items-center justify-center px-4 py-10 overflow-hidden">
      <div className="orb w-80 h-80 bg-pink-200 top-[-60px] left-[-60px]" />
      <div className="orb w-72 h-72 bg-blue-200 bottom-[-40px] right-[-40px]" />

      <div className="relative z-10 w-full max-w-lg">
        <div className="flex flex-col items-center gap-2 mb-8">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-pink-400 to-blue-400 flex items-center justify-center shadow-lg">
            <Heart className="w-7 h-7 text-white" />
          </div>
          <span className="font-display text-2xl font-bold">Hostella</span>
          <p className="text-sm text-muted-foreground">Pan-Atlantic University</p>
        </div>

        <div className="bg-white/80 backdrop-blur-md rounded-3xl border border-white/80 shadow-xl p-8">
          <h1 className="font-display text-2xl font-bold mb-1">Create account</h1>
          <p className="text-sm text-muted-foreground mb-6">Fill in your details to join Hostella.</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Full Name</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input type="text" placeholder="e.g. teniola tedlance" value={form.full_name}
                  onChange={set('full_name')} required className="pl-10 h-11 rounded-xl border-border/60 bg-background/60" />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Email Address</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input type="email" placeholder="you@pau.edu.ng" value={form.email}
                  onChange={set('email')} required className="pl-10 h-11 rounded-xl border-border/60 bg-background/60" />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Student ID</Label>
              <Input type="text" placeholder="e.g. 22120613051" value={form.student_id}
                onChange={set('student_id')} required className="h-11 rounded-xl border-border/60 bg-background/60" />
            </div>

            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Department</Label>
              <select value={form.department} onChange={set('department')} required className={sel}>
                <option value="">Select department</option>
                {DEPARTMENTS.map(d => <option key={d}>{d}</option>)}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-sm font-medium">Year of Study</Label>
                <select value={form.year} onChange={set('year')} required className={sel}>
                  <option value="">Select year</option>
                  <option value="1">100 Level</option>
                  <option value="2">200 Level</option>
                  <option value="3">300 Level</option>
                  <option value="4">400 Level</option>
                  <option value="5">500 Level</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm font-medium">Gender</Label>
                <select value={form.gender} onChange={set('gender')} required className={sel}>
                  <option value="">Select gender</option>
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input type={showPw ? 'text' : 'password'} placeholder="Min. 6 characters" value={form.password}
                  onChange={set('password')} required className="pl-10 pr-10 h-11 rounded-xl border-border/60 bg-background/60" />
                <button type="button" onClick={() => setShowPw(!showPw)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Confirm Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input type="password" placeholder="Repeat password" value={form.confirm}
                  onChange={set('confirm')} required className="pl-10 h-11 rounded-xl border-border/60 bg-background/60" />
              </div>
            </div>

            <div className="flex items-start gap-3 pt-1">
              <Checkbox id="terms" checked={agreed} onCheckedChange={v => setAgreed(v as boolean)} className="mt-0.5" />
              <Label htmlFor="terms" className="text-xs leading-relaxed text-muted-foreground cursor-pointer">
                I agree to the User Agreement and Privacy Policy and consent to my personal information being processed.
              </Label>
            </div>

            <Button type="submit" disabled={loading}
              className="w-full h-12 rounded-xl bg-gradient-to-r from-pink-400 to-blue-500 hover:from-pink-500 hover:to-blue-600 text-white border-0 font-medium">
              {loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Creating Account...</> : 'Create Account'}
            </Button>
          </form>

          <div className="mt-6 pt-6 border-t border-border/40 text-center">
            <p className="text-sm text-muted-foreground">
              Already have an account?{' '}
              <Link to="/login" className="text-pink-500 font-medium hover:text-pink-600">Sign In</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}