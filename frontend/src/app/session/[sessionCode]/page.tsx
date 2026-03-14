'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { api, setSessionToken, getFingerprint } from '@/lib/api';

export default function SessionPage() {
  const { sessionCode } = useParams<{ sessionCode: string }>();
  const router = useRouter();
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Disable right-click and text selection
  useEffect(() => {
    const prevent = (e: Event) => e.preventDefault();
    document.addEventListener('contextmenu', prevent);
    return () => document.removeEventListener('contextmenu', prevent);
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!phone.trim()) return;

    setLoading(true);
    setError('');

    try {
      const fingerprint = getFingerprint();
      const { data } = await api.post(`/api/session/${sessionCode}/verify`, {
        phone: phone.trim(),
        fingerprint,
      });

      setSessionToken(data.token);
      // Store session metadata
      sessionStorage.setItem('sessionExpiry', data.expiresAt);
      sessionStorage.setItem('clientName', data.client.name);
      sessionStorage.setItem('sessionId', data.sessionId);
      sessionStorage.setItem('clientPhone', phone.trim());

      router.push(`/session/${sessionCode}/profiles`);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      setError(msg || 'Verification failed. Please check your phone number.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-charcoal flex flex-col items-center justify-center px-6">
      {/* Logo */}
      <div className="text-center mb-12 animate-fade-in">
        <div className="text-gold text-xs tracking-[0.3em] uppercase mb-3 font-sans">
          Exclusively by invitation
        </div>
        <h1 className="font-serif text-5xl text-ivory font-light tracking-wider">
          The Plus One Co.
        </h1>
        <div className="gold-divider w-48 mx-auto mt-6" />
      </div>

      {/* Card */}
      <div
        className="w-full max-w-md animate-slide-up"
        style={{
          background: 'linear-gradient(135deg, #222 0%, #1a1a1a 100%)',
          border: '1px solid rgba(198, 167, 90, 0.25)',
          borderRadius: '2px',
          padding: '48px 40px',
        }}
      >
        <h2 className="font-serif text-2xl text-ivory font-light text-center mb-2">
          Secure Access
        </h2>
        <p className="text-center text-sm text-ivory/50 mb-10 font-sans tracking-wide">
          Enter your registered phone number to continue
        </p>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-xs text-gold tracking-[0.2em] uppercase mb-3 font-sans">
              Phone Number
            </label>
            <input
              type="tel"
              value={phone}
              onChange={e => setPhone(e.target.value)}
              placeholder="+1 (555) 000-0000"
              className="input-gold w-full bg-transparent border border-ivory/20 rounded-none px-4 py-4 text-ivory placeholder-ivory/30 text-sm font-sans focus:border-gold transition-colors"
              autoComplete="off"
              autoFocus
            />
          </div>

          {error && (
            <div className="text-red-400 text-xs text-center font-sans bg-red-900/20 border border-red-800/30 px-4 py-3">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !phone.trim()}
            className="w-full py-4 font-sans text-xs tracking-[0.25em] uppercase transition-all duration-300 disabled:opacity-40 disabled:cursor-not-allowed"
            style={{
              background: loading ? 'rgba(198, 167, 90, 0.6)' : 'linear-gradient(135deg, #C6A75A, #A8893A)',
              color: '#1C1C1C',
              fontWeight: 600,
            }}
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <span className="w-4 h-4 border-2 border-charcoal/40 border-t-charcoal rounded-full animate-spin inline-block" />
                Verifying...
              </span>
            ) : (
              'Continue'
            )}
          </button>
        </form>

        <div className="gold-divider mt-10 mb-6" />
        <p className="text-center text-xs text-ivory/25 font-sans tracking-wide">
          This session is private and strictly confidential.
          <br />All activity is monitored.
        </p>
      </div>

      {/* Footer */}
      <div className="mt-12 text-ivory/20 text-xs font-sans tracking-widest uppercase">
        © The Plus One Co. — All Rights Reserved
      </div>
    </div>
  );
}
