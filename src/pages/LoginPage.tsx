import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Heart, Mail, Lock, Eye, EyeOff, Shield } from 'lucide-react';

export default function LoginPage() {
  const navigate = useNavigate();
  const { signIn } = useAuth();

  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow]         = useState(false);
  const [loading, setLoading]   = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    if (!email.trim().toLowerCase().endsWith('@pau.edu.ng')) {
      toast.error('Please use your PAU email address (@pau.edu.ng)');
      return;
    }
    e.preventDefault();
    setLoading(true);
    const { error } = await signIn(email.trim().toLowerCase(), password);
    setLoading(false);
    if (error) { toast.error('Invalid email or password.'); return; }
    toast.success('Welcome back!');
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-hostella-gradient relative flex items-center justify-center px-4 overflow-hidden">
      <div className="orb w-72 h-72 bg-pink-300 top-[-40px] left-[-30px]" />
      <div className="orb w-64 h-64 bg-blue-300 bottom-[-40px] right-[-30px]" />

      <div className="relative z-10 w-full max-w-md">
        <div className="flex flex-col items-center gap-2 mb-8">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-pink-400 to-blue-400 flex items-center justify-center shadow-lg">
            <Heart className="w-7 h-7 text-white" />
          </div>
          <span className="font-display text-2xl font-bold text-foreground">Hostella</span>
        </div>

        <div className="bg-white/80 backdrop-blur-md rounded-3xl border border-white/80 shadow-xl p-8">
          <h1 className="font-display text-2xl font-bold mb-1">Welcome back</h1>
          <p className="font-body text-sm text-muted-foreground mb-6">Sign in to your Hostella account.</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Email address</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input type="email" placeholder="you@pau.edu.ng" value={email}
                  onChange={e => setEmail(e.target.value)} required
                  className="pl-10 h-12 rounded-xl border-border/60 bg-background/60" />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-medium">Password</Label>
                <Link to="/forgot-password" className="text-xs font-medium text-pink-500 hover:text-pink-600">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input type={show ? 'text' : 'password'} placeholder="••••••••" value={password}
                  onChange={e => setPassword(e.target.value)} required
                  className="pl-10 pr-10 h-12 rounded-xl border-border/60 bg-background/60" />
                <button type="button" onClick={() => setShow(!show)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                  {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <Button type="submit" disabled={loading}
              className="w-full h-12 rounded-xl bg-gradient-to-r from-pink-400 to-blue-500 hover:from-pink-500 hover:to-blue-600 text-white border-0 font-medium">
              {loading ? 'Signing in...' : 'Sign In'}
            </Button>
          </form>

          <div className="mt-6 pt-6 border-t border-border/40 text-center">
            <p className="text-sm text-muted-foreground">
              Don't have an account?{' '}
              <Link to="/register" className="text-pink-500 font-medium hover:text-pink-600">Create one</Link>
            </p>
          </div>
        </div>

        <div className="text-center mt-4">
          <Link to="/admin-login" className="inline-flex items-center gap-1 text-xs text-foreground/40 hover:text-foreground/70">
            <Shield className="h-3 w-3" /> Admin Portal
          </Link>
        </div>
      </div>
    </div>
  );
}