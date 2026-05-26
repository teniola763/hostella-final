import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import {
  Heart, Users, MessageCircle, Shield, Sparkles,
  CheckCircle, ArrowRight, Star,
} from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-hostella-gradient relative overflow-x-hidden">

      {/* Decorative orbs */}
      <div className="orb w-96 h-96 bg-pink-300 top-[-80px] left-[-60px]" />
      <div className="orb w-80 h-80 bg-blue-300 top-[-40px] right-[-40px]" />
      <div className="orb w-72 h-72 bg-purple-200 bottom-[200px] left-[20%]" />

      {/* ── NAVBAR ───────────────────────────────── */}
      <nav className="relative z-10 flex items-center justify-between px-6 py-5 max-w-6xl mx-auto">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-pink-400 to-blue-400 flex items-center justify-center">
            <Heart className="w-5 h-5 text-white" />
          </div>
          <span className="font-display text-xl font-bold text-foreground">Hostella</span>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="ghost" asChild className="font-body font-medium">
            <Link to="/login">Sign In</Link>
          </Button>
          <Button asChild className="bg-gradient-to-r from-pink-400 to-rose-400 hover:from-pink-500 hover:to-rose-500 text-white border-0 rounded-xl px-5">
            <Link to="/register">Get Started</Link>
          </Button>
        </div>
      </nav>

      {/* ── HERO ─────────────────────────────────── */}
      <section className="relative z-10 px-6 pt-16 pb-24 text-center max-w-4xl mx-auto">
        <div className="inline-flex items-center gap-2 rounded-full bg-white/70 backdrop-blur-sm border border-white/80 px-4 py-2 text-sm text-foreground/70 mb-8 shadow-sm">
          <Sparkles className="h-4 w-4 text-pink-400" />
          AI-Powered Roommate Matching · Pan-Atlantic University
        </div>

        <h1 className="font-display text-5xl md:text-7xl font-bold tracking-tight text-foreground leading-tight mb-6">
          Find your{' '}
          <span className="bg-gradient-to-r from-pink-500 to-blue-500 bg-clip-text text-transparent">
            perfect
          </span>
          <br />roommate
        </h1>

        <p className="text-lg md:text-xl text-foreground/60 font-body max-w-2xl mx-auto mb-10 leading-relaxed">
          Hostella uses personality science and smart compatibility algorithms
          to match PAU students with their ideal hostel roommate.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center mb-16">
          <Button
            size="lg"
            asChild
            className="bg-gradient-to-r from-pink-400 to-rose-500 hover:from-pink-500 hover:to-rose-600 text-white border-0 rounded-2xl px-8 h-14 text-base font-medium shadow-lg shadow-pink-200"
          >
            <Link to="/register" className="flex items-center gap-2">
              Create Account <ArrowRight className="h-5 w-5" />
            </Link>
          </Button>
          <Button
            size="lg"
            variant="outline"
            asChild
            className="rounded-2xl px-8 h-14 text-base font-medium border-2 bg-white/70 backdrop-blur-sm"
          >
            <Link to="/login">Sign In</Link>
          </Button>
        </div>

        {/* Social proof dots */}
        <div className="flex items-center justify-center gap-2 text-sm text-foreground/50">
          <div className="flex -space-x-2">
            {['bg-pink-300', 'bg-blue-300', 'bg-purple-300', 'bg-rose-300'].map((c, i) => (
              <div key={i} className={`w-7 h-7 rounded-full border-2 border-white ${c}`} />
            ))}
          </div>
          <span>1,700+ students already matched this semester</span>
        </div>
      </section>

      {/* ── SPLIT FEATURE CARDS ──────────────────── */}
      <section className="relative z-10 max-w-6xl mx-auto px-6 pb-20">
        <div className="grid md:grid-cols-2 gap-6">

          {/* Girls Card */}
          <div className="rounded-3xl bg-gradient-to-br from-pink-100 to-rose-50 border border-pink-200 p-8 shadow-sm">
            <div className="w-12 h-12 rounded-2xl bg-pink-400 flex items-center justify-center mb-5">
              <Heart className="w-6 h-6 text-white" />
            </div>
            <h2 className="font-display text-2xl font-bold text-pink-900 mb-3">Girls Hostels</h2>
            <p className="text-pink-700/80 font-body text-sm leading-relaxed mb-5">
              Match with compatible roommates across Trinity, Pearl, Queen Mary,
              Cooperative Queens, Redwood, Cedar, and Trezadel hostels.
            </p>
            <div className="flex flex-wrap gap-2">
              {['Trinity', 'Pearl', 'Queen Mary', 'Coop Queens', 'Redwood', 'Cedar', 'Trezadel'].map(h => (
                <span key={h} className="text-xs bg-pink-200/70 text-pink-800 px-3 py-1 rounded-full font-medium">
                  {h}
                </span>
              ))}
            </div>
          </div>

          {/* Boys Card */}
          <div className="rounded-3xl bg-gradient-to-br from-blue-100 to-sky-50 border border-blue-200 p-8 shadow-sm">
            <div className="w-12 h-12 rounded-2xl bg-blue-500 flex items-center justify-center mb-5">
              <Users className="w-6 h-6 text-white" />
            </div>
            <h2 className="font-display text-2xl font-bold text-blue-900 mb-3">Boys Hostels</h2>
            <p className="text-blue-700/80 font-body text-sm leading-relaxed mb-5">
              Match with compatible roommates across EDC Boys, Emerald, Amethyst,
              Faith, Pod, and Cooperative Kings hostels.
            </p>
            <div className="flex flex-wrap gap-2">
              {['EDC Boys', 'Emerald', 'Amethyst', 'Faith', 'Pod', 'Coop Kings'].map(h => (
                <span key={h} className="text-xs bg-blue-200/70 text-blue-800 px-3 py-1 rounded-full font-medium">
                  {h}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ─────────────────────────── */}
      <section className="relative z-10 max-w-6xl mx-auto px-6 pb-24">
        <div className="text-center mb-14">
          <h2 className="font-display text-4xl font-bold text-foreground mb-4">
            How Hostella Works
          </h2>
          <p className="text-foreground/55 font-body max-w-xl mx-auto">
            Three steps from sign-up to moving in with your compatible roommate.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {[
            {
              step: '01',
              icon: <Users className="h-6 w-6" />,
              title: 'Create your profile',
              desc: 'Sign up with your PAU email, set a password, and share your year, department, and a bit about yourself.',
              color: 'pink',
            },
            {
              step: '02',
              icon: <CheckCircle className="h-6 w-6" />,
              title: 'Take the personality quiz',
              desc: 'Answer our Big Five personality assessment and lifestyle questions.',
              color: 'purple',
            },
            {
              step: '03',
              icon: <Heart className="h-6 w-6" />,
              title: 'Get matched',
              desc: 'Our TOPSIS algorithm finds your most compatible roommates instantly.',
              color: 'blue',
            },
          ].map(({ step, icon, title, desc, color }) => (
            <div key={step} className="bg-white/70 backdrop-blur-sm rounded-3xl border border-white/80 p-8 shadow-sm">
              <div className="flex items-start justify-between mb-5">
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${
                  color === 'pink' ? 'bg-pink-100 text-pink-500' :
                  color === 'purple' ? 'bg-purple-100 text-purple-500' :
                  'bg-blue-100 text-blue-500'
                }`}>
                  {icon}
                </div>
                <span className="font-display text-4xl font-bold text-foreground/10">{step}</span>
              </div>
              <h3 className="font-display text-lg font-semibold text-foreground mb-2">{title}</h3>
              <p className="font-body text-sm text-foreground/55 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── STATS BANNER ─────────────────────────── */}
      <section className="relative z-10 max-w-6xl mx-auto px-6 pb-24">
        <div className="rounded-3xl bg-gradient-to-r from-pink-400 via-purple-400 to-blue-500 p-px shadow-xl shadow-purple-200">
          <div className="rounded-3xl bg-white/90 backdrop-blur-sm p-10">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
              {[
                { value: '95%',    label: 'Match accuracy',     icon: <Star className="h-5 w-5 text-pink-400" /> },
                { value: '13',     label: 'Hostels supported',  icon: <Shield className="h-5 w-5 text-purple-400" /> },
                { value: '1,800+', label: 'Active beds',         icon: <Users className="h-5 w-5 text-blue-400" /> },
                { value: '4.8',   label: 'Student rating',      icon: <MessageCircle className="h-5 w-5 text-rose-400" /> },
              ].map(({ value, label, icon }) => (
                <div key={label}>
                  <div className="flex justify-center mb-2">{icon}</div>
                  <div className="font-display text-4xl font-bold text-foreground mb-1">{value}</div>
                  <div className="font-body text-sm text-foreground/50">{label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── FOOTER ───────────────────────────────── */}
      <footer className="relative z-10 border-t border-border/40 py-8 px-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3">
          <p className="font-body text-sm text-foreground/40">
            © 2026 Hostella · Pan-Atlantic University
          </p>
          <Link
            to="/admin-login"
            className="font-body text-sm text-foreground/60 hover:text-purple-600 transition-colors flex items-center gap-1.5 font-medium"
          >
            <Shield className="h-4 w-4" />
            Staff / Admin Portal
          </Link>
        </div>
      </footer>
    </div>
  );
}