'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, setAdminToken } from '@/lib/api';

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const { data } = await api.post('/api/auth/admin/login', { email, password });
      setAdminToken(data.token);
      localStorage.setItem('adminName', data.admin.name);
      router.push('/admin/dashboard');
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-charcoal flex flex-col items-center justify-center px-6">
      <div className="text-center mb-12 animate-fade-in">
        <div className="text-gold text-xs tracking-[0.35em] uppercase font-sans mb-3">Administration</div>
        <h1 className="font-serif text-5xl text-ivory font-light tracking-wider">The Plus One Co.</h1>
        <div className="gold-divider w-48 mx-auto mt-6" />
      </div>

      <div
        className="w-full max-w-sm animate-slide-up"
        style={{
          background: 'linear-gradient(135deg, #222 0%, #1a1a1a 100%)',
          border: '1px solid rgba(198, 167, 90, 0.2)',
          borderRadius: '2px',
          padding: '44px 36px',
        }}
      >
        <h2 className="font-serif text-xl text-ivory font-light text-center mb-8">Admin Login</h2>
        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="block text-xs text-gold tracking-[0.2em] uppercase mb-2 font-sans">Email</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="input-gold w-full bg-transparent border border-ivory/20 px-4 py-3 text-ivory text-sm font-sans focus:border-gold transition-colors rounded-none"
              autoComplete="email"
              required
            />
          </div>
          <div>
            <label className="block text-xs text-gold tracking-[0.2em] uppercase mb-2 font-sans">Password</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="input-gold w-full bg-transparent border border-ivory/20 px-4 py-3 text-ivory text-sm font-sans focus:border-gold transition-colors rounded-none"
              required
            />
          </div>

          {error && (
            <div className="text-red-400 text-xs text-center font-sans bg-red-900/20 border border-red-800/30 px-4 py-3">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 font-sans text-xs tracking-[0.25em] uppercase transition-all disabled:opacity-40"
            style={{ background: 'linear-gradient(135deg, #C6A75A, #A8893A)', color: '#1C1C1C', fontWeight: 600 }}
          >
            {loading ? 'Authenticating...' : 'Enter Dashboard'}
          </button>
        </form>
      </div>
    </div>
  );
}
