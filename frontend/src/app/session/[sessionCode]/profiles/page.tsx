'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import CountdownTimer from '@/components/client/CountdownTimer';
import ProfileCard from '@/components/client/ProfileCard';
import { Profile } from '@/types';

export default function ProfilesPage() {
  const { sessionCode } = useParams<{ sessionCode: string }>();
  const router = useRouter();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [sessionToken, setSessionToken] = useState('');
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [sessionId, setSessionId] = useState('');
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    const token = sessionStorage.getItem('sessionToken');
    const expiry = sessionStorage.getItem('sessionExpiry');
    const name = sessionStorage.getItem('clientName') || '';
    const phone = sessionStorage.getItem('clientPhone') || '';
    const sid = sessionStorage.getItem('sessionId') || '';

    if (!token || !expiry) {
      router.replace(`/session/${sessionCode}`);
      return;
    }

    setSessionToken(token);
    setExpiresAt(expiry);
    setClientName(name);
    setClientPhone(phone);
    setSessionId(sid);

    // Prevent right-click
    const prevent = (e: Event) => e.preventDefault();
    document.addEventListener('contextmenu', prevent);

    api.get(`/api/session/${sessionCode}/profiles`, {
      headers: { 'X-Session-Token': token }
    }).then(res => {
      setProfiles(res.data.profiles);
    }).catch(err => {
      const msg = err?.response?.data?.error;
      if (msg?.includes('expired') || msg?.includes('invalid')) {
        setExpired(true);
      } else {
        setError(msg || 'Failed to load profiles');
      }
    }).finally(() => setLoading(false));

    return () => document.removeEventListener('contextmenu', prevent);
  }, [sessionCode, router]);

  function handleExpire() {
    setExpired(true);
    sessionStorage.clear();
  }

  if (expired) {
    return (
      <div className="min-h-screen bg-charcoal flex flex-col items-center justify-center px-6 text-center">
        <div className="text-gold text-xs tracking-[0.3em] uppercase mb-6 font-sans">Session Ended</div>
        <h1 className="font-serif text-4xl text-ivory font-light mb-4">Your session has expired</h1>
        <div className="gold-divider w-32 mx-auto mb-8" />
        <p className="text-ivory/50 text-sm font-sans">
          Thank you for your time. Please contact us to arrange a new session.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-charcoal no-select">
      {/* Header */}
      <header
        className="sticky top-0 z-50 px-6 py-4 flex items-center justify-between"
        style={{
          background: 'linear-gradient(180deg, rgba(28,28,28,0.98) 0%, rgba(28,28,28,0.95) 100%)',
          borderBottom: '1px solid rgba(198, 167, 90, 0.2)',
          backdropFilter: 'blur(12px)',
        }}
      >
        <div>
          <div className="font-serif text-xl text-ivory font-light tracking-wider">The Plus One Co.</div>
          <div className="text-ivory/40 text-xs font-sans mt-0.5">
            Welcome, <span className="text-gold">{clientName}</span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {expiresAt && (
            <CountdownTimer expiresAt={expiresAt} onExpire={handleExpire} />
          )}
        </div>
      </header>

      {/* Content */}
      <main className="max-w-6xl mx-auto px-4 py-10">
        {/* Section header */}
        <div className="text-center mb-12 animate-fade-in">
          <p className="text-gold text-xs tracking-[0.3em] uppercase font-sans mb-3">
            Your curated selection
          </p>
          <h2 className="font-serif text-3xl text-ivory font-light">
            Companion Profiles
          </h2>
          <div className="gold-divider w-48 mx-auto mt-5" />
        </div>

        {/* Loading skeletons */}
        {loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1,2,3].map(i => (
              <div key={i} className="skeleton" style={{ height: '480px', borderRadius: '2px' }} />
            ))}
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="text-center py-20">
            <p className="text-red-400 font-sans">{error}</p>
          </div>
        )}

        {/* Profile grid */}
        {!loading && !error && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 animate-fade-in">
            {profiles.map(profile => (
              <ProfileCard
                key={profile.id}
                profile={profile}
                sessionToken={sessionToken}
                clientName={clientName}
                clientPhone={clientPhone}
                sessionId={sessionId}
              />
            ))}
          </div>
        )}

        {!loading && !error && profiles.length === 0 && (
          <div className="text-center py-20">
            <p className="text-ivory/40 font-sans">No profiles available for this session.</p>
          </div>
        )}
      </main>

      {/* Discreet footer */}
      <footer className="py-10 text-center">
        <div className="gold-divider w-32 mx-auto mb-6" />
        <p className="text-ivory/20 text-xs font-sans tracking-widest uppercase">
          Strictly Confidential • The Plus One Co.
        </p>
      </footer>
    </div>
  );
}
