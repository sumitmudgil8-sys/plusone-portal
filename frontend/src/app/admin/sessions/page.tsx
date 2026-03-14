'use client';

import { useEffect, useState } from 'react';
import { api, getAdminToken, setAdminToken } from '@/lib/api';
import { Session, Profile } from '@/types';

export default function SessionsPage() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [generatedLink, setGeneratedLink] = useState('');
  const [analyticsFor, setAnalyticsFor] = useState<Session | null>(null);

  // Form state
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [selectedProfiles, setSelectedProfiles] = useState<string[]>([]);
  const [duration, setDuration] = useState('15');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    const token = getAdminToken();
    if (token) setAdminToken(token);
    fetchData();
  }, []);

  async function fetchData() {
    setLoading(true);
    try {
      const [s, p] = await Promise.all([
        api.get('/api/admin/sessions'),
        api.get('/api/admin/profiles'),
      ]);
      setSessions(s.data.sessions);
      setProfiles(p.data.profiles);
    } finally {
      setLoading(false);
    }
  }

  async function createSession(e: React.FormEvent) {
    e.preventDefault();
    if (!clientName || !clientPhone || selectedProfiles.length === 0) return;
    setCreating(true);
    try {
      const { data } = await api.post('/api/admin/sessions', {
        clientName, clientPhone, profileIds: selectedProfiles, durationMinutes: parseInt(duration)
      });
      setGeneratedLink(data.link);
      setShowCreate(false);
      resetForm();
      fetchData();
    } catch (err) {
      alert('Failed to create session');
    } finally {
      setCreating(false);
    }
  }

  function resetForm() {
    setClientName(''); setClientPhone('');
    setSelectedProfiles([]); setDuration('15');
  }

  async function revokeSession(id: string) {
    if (!confirm('Revoke this session?')) return;
    await api.patch(`/api/admin/sessions/${id}/revoke`);
    fetchData();
  }

  async function extendSession(id: string) {
    await api.patch(`/api/admin/sessions/${id}/extend`, { minutes: 15 });
    fetchData();
  }

  async function deleteSession(id: string) {
    if (!confirm('Delete this session permanently?')) return;
    await api.delete(`/api/admin/sessions/${id}`);
    fetchData();
  }

  function toggleProfile(id: string) {
    setSelectedProfiles(prev =>
      prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]
    );
  }

  return (
    <div className="animate-fade-in">
      <div className="flex items-start justify-between mb-10">
        <div>
          <p className="text-gold text-xs tracking-[0.3em] uppercase font-sans mb-2">Manage</p>
          <h1 className="font-serif text-4xl text-ivory font-light">Sessions</h1>
          <div className="gold-divider w-24 mt-4" />
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="px-6 py-3 text-xs font-sans tracking-widest uppercase transition-all"
          style={{ background: 'linear-gradient(135deg, #C6A75A, #A8893A)', color: '#1C1C1C', fontWeight: 600 }}
        >
          + New Session
        </button>
      </div>

      {/* Generated link banner */}
      {generatedLink && (
        <div className="mb-8 p-5 border border-gold/40 bg-gold/5 animate-slide-up">
          <p className="text-gold text-xs tracking-widest uppercase font-sans mb-2">Session Link Generated</p>
          <div className="flex items-center gap-3 flex-wrap">
            <code className="text-ivory/80 text-sm font-mono bg-black/30 px-3 py-2 flex-1 break-all">
              {generatedLink}
            </code>
            <button
              onClick={() => { navigator.clipboard.writeText(generatedLink); }}
              className="px-4 py-2 border border-gold/40 text-gold text-xs font-sans tracking-wide hover:bg-gold/10 transition-colors whitespace-nowrap"
            >
              Copy Link
            </button>
          </div>
          <button
            onClick={() => setGeneratedLink('')}
            className="mt-3 text-ivory/30 text-xs font-sans hover:text-ivory/60 transition-colors"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Sessions table */}
      <div style={{ border: '1px solid rgba(198,167,90,0.15)', borderRadius: '2px' }}>
        {loading ? (
          <div className="p-12 text-center text-ivory/40 font-sans">Loading...</div>
        ) : sessions.length === 0 ? (
          <div className="p-12 text-center text-ivory/40 font-sans">No sessions yet. Create your first session above.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(198,167,90,0.15)', background: 'rgba(198,167,90,0.05)' }}>
                  {['Client', 'Phone', 'Duration', 'Status', 'Profiles', 'Views', 'Created', 'Actions'].map(h => (
                    <th key={h} className="px-5 py-3 text-left text-xs text-gold tracking-widest uppercase font-sans font-normal whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sessions.map((session, i) => {
                  const isExpired = session.expiresAt && new Date(session.expiresAt) < new Date();
                  const isLive = session.startedAt && !isExpired && !session.isRevoked;
                  const status = session.isRevoked ? 'Revoked' : !session.startedAt ? 'Pending' : isExpired ? 'Expired' : 'Active';
                  const statusColor = session.isRevoked ? 'text-red-400' : !session.startedAt ? 'text-yellow-400/70' : isExpired ? 'text-ivory/30' : 'text-emerald-400';
                  const totalViews = session.viewLogs?.reduce((s, l) => s + l.viewCount, 0) || 0;
                  return (
                    <tr
                      key={session.id}
                      style={{ borderBottom: i < sessions.length - 1 ? '1px solid rgba(255,255,255,0.04)' : 'none' }}
                    >
                      <td className="px-5 py-4 text-ivory text-sm font-sans font-medium">{session.client.name}</td>
                      <td className="px-5 py-4 text-ivory/50 text-sm font-sans">{session.client.phone}</td>
                      <td className="px-5 py-4 text-ivory/50 text-sm font-sans">{session.durationMinutes}m</td>
                      <td className={`px-5 py-4 text-xs font-sans tracking-wide font-medium ${statusColor}`}>{status}</td>
                      <td className="px-5 py-4 text-ivory/50 text-sm font-sans">{session.profiles?.length || 0}</td>
                      <td className="px-5 py-4 text-ivory/50 text-sm font-sans">{totalViews}</td>
                      <td className="px-5 py-4 text-ivory/40 text-xs font-sans whitespace-nowrap">{new Date(session.createdAt).toLocaleDateString()}</td>
                      <td className="px-5 py-4">
                        <div className="flex gap-2 flex-wrap">
                          <button
                            onClick={() => setAnalyticsFor(session)}
                            className="text-gold text-xs font-sans hover:underline whitespace-nowrap"
                          >Analytics</button>
                          {isLive && (
                            <button onClick={() => extendSession(session.id)} className="text-blue-400 text-xs font-sans hover:underline whitespace-nowrap">+15m</button>
                          )}
                          {!session.isRevoked && (
                            <button onClick={() => revokeSession(session.id)} className="text-orange-400 text-xs font-sans hover:underline whitespace-nowrap">Revoke</button>
                          )}
                          <button onClick={() => deleteSession(session.id)} className="text-red-400 text-xs font-sans hover:underline whitespace-nowrap">Delete</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Session Modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4" onClick={e => { if (e.target === e.currentTarget) setShowCreate(false); }}>
          <div
            className="w-full max-w-lg animate-slide-up"
            style={{ background: '#1a1a1a', border: '1px solid rgba(198,167,90,0.3)', borderRadius: '2px', padding: '40px', maxHeight: '90vh', overflowY: 'auto' }}
          >
            <h2 className="font-serif text-2xl text-ivory font-light mb-6">Create Session</h2>
            <form onSubmit={createSession} className="space-y-5">
              <div>
                <label className="block text-xs text-gold tracking-widest uppercase mb-2 font-sans">Client Name</label>
                <input value={clientName} onChange={e => setClientName(e.target.value)}
                  className="input-gold w-full bg-transparent border border-ivory/20 px-4 py-3 text-ivory text-sm font-sans rounded-none" required />
              </div>
              <div>
                <label className="block text-xs text-gold tracking-widest uppercase mb-2 font-sans">Phone Number</label>
                <input value={clientPhone} onChange={e => setClientPhone(e.target.value)} type="tel"
                  className="input-gold w-full bg-transparent border border-ivory/20 px-4 py-3 text-ivory text-sm font-sans rounded-none" required />
              </div>
              <div>
                <label className="block text-xs text-gold tracking-widest uppercase mb-2 font-sans">Session Duration (minutes)</label>
                <select value={duration} onChange={e => setDuration(e.target.value)}
                  className="input-gold w-full bg-charcoal-light border border-ivory/20 px-4 py-3 text-ivory text-sm font-sans rounded-none">
                  {[10, 15, 20, 30, 45, 60].map(m => <option key={m} value={m}>{m} minutes</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs text-gold tracking-widest uppercase mb-3 font-sans">
                  Select Profiles ({selectedProfiles.length} selected)
                </label>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {profiles.map(p => (
                    <label
                      key={p.id}
                      className={`flex items-center gap-3 p-3 cursor-pointer border transition-all ${
                        selectedProfiles.includes(p.id)
                          ? 'border-gold/50 bg-gold/10'
                          : 'border-ivory/10 hover:border-ivory/20'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={selectedProfiles.includes(p.id)}
                        onChange={() => toggleProfile(p.id)}
                        className="accent-gold"
                      />
                      <span className="text-ivory text-sm font-sans">{p.name}</span>
                      <span className="text-ivory/40 text-xs font-sans ml-auto">{p.age} · {p.location}</span>
                    </label>
                  ))}
                  {profiles.length === 0 && (
                    <p className="text-ivory/40 text-sm font-sans p-3">No profiles yet. Create some first.</p>
                  )}
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowCreate(false)}
                  className="flex-1 py-3 border border-ivory/20 text-ivory/60 text-xs font-sans tracking-widest uppercase hover:border-ivory/40 transition-colors">
                  Cancel
                </button>
                <button type="submit" disabled={creating || selectedProfiles.length === 0}
                  className="flex-1 py-3 text-xs font-sans tracking-widest uppercase transition-all disabled:opacity-40"
                  style={{ background: 'linear-gradient(135deg, #C6A75A, #A8893A)', color: '#1C1C1C', fontWeight: 600 }}>
                  {creating ? 'Creating...' : 'Create Session'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Analytics Modal */}
      {analyticsFor && (
        <AnalyticsModal session={analyticsFor} onClose={() => setAnalyticsFor(null)} />
      )}
    </div>
  );
}

function AnalyticsModal({ session, onClose }: { session: Session; onClose: () => void }) {
  const [data, setData] = useState<{ viewLogs: unknown[], imageViewLogs: unknown[] } | null>(null);

  useEffect(() => {
    api.get(`/api/admin/analytics/session/${session.id}`)
      .then(r => setData(r.data))
      .catch(() => {});
  }, [session.id]);

  const logs = (data?.viewLogs || session.viewLogs || []) as Array<{
    profile: { name: string };
    viewCount: number;
    totalSeconds: number;
    lastViewed: string;
  }>;

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div
        className="w-full max-w-lg animate-slide-up"
        style={{ background: '#1a1a1a', border: '1px solid rgba(198,167,90,0.3)', borderRadius: '2px', padding: '40px', maxHeight: '80vh', overflowY: 'auto' }}
      >
        <h2 className="font-serif text-2xl text-ivory font-light mb-1">Analytics</h2>
        <p className="text-gold text-xs tracking-widest uppercase font-sans mb-6">
          {session.client.name} — {session.client.phone}
        </p>
        <div className="gold-divider mb-6" />

        {logs.length === 0 ? (
          <p className="text-ivory/40 font-sans text-sm">No views tracked yet.</p>
        ) : (
          <div className="space-y-4">
            {logs.map((log, i) => (
              <div key={i} className="border border-ivory/10 p-4">
                <div className="flex items-start justify-between mb-2">
                  <span className="font-serif text-lg text-ivory font-light">{log.profile.name}</span>
                  <span className="text-gold text-xs font-sans tracking-wide">{log.viewCount} views</span>
                </div>
                <div className="text-ivory/50 text-xs font-sans">
                  Time spent: <span className="text-ivory/80">{log.totalSeconds}s</span>
                </div>
                <div className="text-ivory/30 text-xs font-sans mt-1">
                  Last viewed: {new Date(log.lastViewed).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        )}

        <button
          onClick={onClose}
          className="mt-6 w-full py-3 border border-ivory/20 text-ivory/60 text-xs font-sans tracking-widest uppercase hover:border-gold/30 transition-colors"
        >
          Close
        </button>
      </div>
    </div>
  );
}
