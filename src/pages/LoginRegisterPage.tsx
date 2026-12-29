import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Leaf, Mail, Lock, User, Sparkles } from 'lucide-react';
import { useAuth } from '@/src/context/AuthContext';
import { useToast } from '@/src/context/ToastContext';
import { isSupabaseConfigured } from '@/src/services/api';

const DIET_CHOICES = ['Vegan', 'Keto', 'Low-Carb', 'High-Protein', 'Gluten-Free'];
const ALLERGY_CHOICES = ['nuts', 'dairy', 'gluten', 'soy', 'sesame', 'fish', 'eggs'];

export default function LoginRegisterPage() {
  const { login, register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || '/';

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [dietPrefs, setDietPrefs] = useState<string[]>(['High-Protein']);
  const [allergies, setAllergies] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [confirmationNotice, setConfirmationNotice] = useState<string | null>(null);

  const toggleItem = (list: string[], value: string, setter: (next: string[]) => void) => {
    setter(list.includes(value) ? list.filter((x) => x !== value) : [...list, value]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setConfirmationNotice(null);
    try {
      if (mode === 'login') {
        const user = await login(email, password);
        showToast(`Welcome back, ${user.name.split(' ')[0]}.`);
        navigate(from, { replace: true });
      } else {
        if (!name.trim()) {
          throw new Error('Please enter your full name.');
        }
        const res = await register({
          name,
          email,
          password,
          dietaryPreferences: dietPrefs,
          allergies,
        });
        if (res.needsEmailConfirmation) {
          setConfirmationNotice(
            `Account created for ${res.user.email}! Please check your email inbox to confirm your account before signing in (or disable "Confirm email" in Supabase Auth → Providers → Email for instant login).`
          );
          setMode('login');
          showToast('Confirmation email sent — verify your inbox to sign in.', 'info');
          return;
        }
        showToast(`Welcome to FreshFit Salads, ${res.user.name.split(' ')[0]}.`);
        navigate(from, { replace: true });
      }
    } catch (err: any) {
      showToast(err.message || 'Authentication failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const quickDemoLogin = async (demoEmail: string, demoPassword: string) => {
    setSubmitting(true);
    setConfirmationNotice(null);
    try {
      const user = await login(demoEmail, demoPassword);
      showToast(`Signed in to local preview as ${user.name} (${user.role}).`);
      navigate(user.role === 'admin' ? '/admin' : from, { replace: true });
    } catch (err: any) {
      showToast(err.message || 'Demo login failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[85vh] leaf-pattern-bg py-12 px-4 flex items-center justify-center">
      <div className="max-w-md w-full rounded-2xl bg-white/95 border border-[#DFEAD9] p-7 sm:p-8 shadow-sm">
        <div className="text-center mb-6">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#4A7C59] to-[#74A656] text-white flex items-center justify-center mx-auto mb-3 shadow-xs">
            <Leaf className="w-5 h-5" />
          </div>
          <h1 className="font-display text-2xl font-semibold text-[#1D3124]">
            {mode === 'login' ? 'Welcome Back' : 'Create Your FreshFit Account'}
          </h1>
          <p className="mt-1 text-xs text-[#607465]">
            {isSupabaseConfigured
              ? 'Connected to Supabase Auth — accounts, favorites & orders sync live'
              : 'Running in local demo mode (connect Supabase in .env anytime)'}
          </p>
        </div>

        {confirmationNotice && (
          <div className="mb-5 rounded-xl bg-[#EEF5EA] border border-[#BFD8B5] p-3.5 text-xs text-[#284D33] leading-relaxed">
            {confirmationNotice}
          </div>
        )}

        {/* Mode Switch */}
        <div className="grid grid-cols-2 rounded-xl bg-[#F2F6F0] p-1 mb-6">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`rounded-lg py-2 text-xs font-semibold transition-all ${
              mode === 'login' ? 'bg-white text-[#1D3124] shadow-xs' : 'text-[#5C7062]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode('register')}
            className={`rounded-lg py-2 text-xs font-semibold transition-all ${
              mode === 'register' ? 'bg-white text-[#1D3124] shadow-xs' : 'text-[#5C7062]'
            }`}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label className="block text-xs font-semibold text-[#3F5647] mb-1">Full Name</label>
              <div className="relative">
                <User className="w-4 h-4 text-[#718577] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Morgan"
                  className="w-full rounded-xl border border-[#DCE5D8] bg-[#FAFBF9] pl-10 pr-4 py-2.5 text-sm text-[#1D3124] focus:outline-none focus:border-[#4A7C59]"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#3F5647] mb-1">Email</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#718577] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-[#DCE5D8] bg-[#FAFBF9] pl-10 pr-4 py-2.5 text-sm text-[#1D3124] focus:outline-none focus:border-[#4A7C59]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3F5647] mb-1">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#718577] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full rounded-xl border border-[#DCE5D8] bg-[#FAFBF9] pl-10 pr-4 py-2.5 text-sm text-[#1D3124] focus:outline-none focus:border-[#4A7C59]"
              />
            </div>
          </div>

          {mode === 'register' && (
            <div className="space-y-3 pt-2 border-t border-[#EDF3EA]">
              <div>
                <span className="block text-xs font-semibold text-[#3F5647] mb-1.5">
                  Dietary Goals
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {DIET_CHOICES.map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => toggleItem(dietPrefs, d, setDietPrefs)}
                      className={`rounded-full px-3 py-1 text-xs font-medium border transition-colors ${
                        dietPrefs.includes(d)
                          ? 'bg-[#4A7C59] border-[#4A7C59] text-white'
                          : 'bg-[#FAFBF9] border-[#DCE5D8] text-[#4C6152]'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-[#3F5647] mb-1.5">
                  Allergies to Flag Automatically
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {ALLERGY_CHOICES.map((a) => (
                    <button
                      key={a}
                      type="button"
                      onClick={() => toggleItem(allergies, a, setAllergies)}
                      className={`rounded-full px-3 py-1 text-xs font-medium capitalize border transition-colors ${
                        allergies.includes(a)
                          ? 'bg-[#C67D4E] border-[#C67D4E] text-white'
                          : 'bg-[#FAFBF9] border-[#DCE5D8] text-[#4C6152]'
                      }`}
                    >
                      {a}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-gradient-to-r from-[#4A7C59] to-[#74A656] py-3 text-sm font-semibold text-white shadow-sm hover:opacity-95 disabled:opacity-60"
          >
            {submitting
              ? 'Please wait...'
              : mode === 'login'
              ? 'Sign In'
              : 'Create FreshFit Account'}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-[#E6EEE3]">
          <p className="text-xs font-semibold text-[#54685A] mb-1 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#4A7C59]" />
            <span>Offline Local Demo (Not Synced to Supabase)</span>
          </p>
          <p className="text-[11px] text-[#728477] mb-2.5">
            Use &ldquo;Create Account&rdquo; above to save real users, favorites &amp; orders to your Supabase database.
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => quickDemoLogin('alex@freshfit.com', 'FreshFit123!')}
              className="rounded-xl border border-[#DCE5D8] bg-[#F7FAF5] py-2 px-3 text-xs font-semibold text-[#1D3124] hover:border-[#4A7C59]"
            >
              Customer (Alex)
            </button>
            <button
              type="button"
              onClick={() => quickDemoLogin('admin@freshfit.com', 'AdminFit123!')}
              className="rounded-xl border border-[#DCE5D8] bg-[#FDF5EC] py-2 px-3 text-xs font-semibold text-[#7A4B2B] hover:border-[#C67D4E]"
            >
              Admin (Jordan)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
