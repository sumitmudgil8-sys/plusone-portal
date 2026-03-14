'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, getAdminToken, setAdminToken } from '@/lib/api';
import { Session, Profile } from '@/types';

export default function DashboardPage() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getAdminToken();
    if (token) setAdminToken(token);

    Promise.all([
      api.get('/api/admin/sessions'),
      api.get('/api/admin/profiles'),
    ]).then(([s, p]) => {
      setSessions(s.data.sessions);
      setProfiles(p.data.profiles);
    }).finally(() => setLoading(false));
  }, []);

  const activeSessions = sessions.filter(s => s.isActive && !s.isRevoked && s.startedAt && s.expiresAt && new Date(s.expiresAt) > new Date());
  const totalViews = sessions.reduce((sum, s) => sum + (s.viewLogs?.length || 0), 0);

  const stats = [
    { label: 'Total Sessions', value: sessions.length, icon: '◉', link: '/admin/sessions' },
    { label: 'Active Now', value: activeSessions.length, icon: '◈', link: '/admin/sessions' },
    { label: 'Profiles', value: profiles.length, icon: '◎', link: '/admin/profiles' },
    { label: 'Total Views', value: totalViews, icon: '◇', link: '/admin/sessions' },
  ];

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="mb-10">
        <p className="text-gold text-xs tracking-[0.3em] uppercase font-sans mb-2">Overview</p>
        <h1 className="font-serif text-4xl text-ivory font-light">Dashboard</h1>
        <div className="gold-divider w-24 mt-4" />
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        {stats.map(stat => (
          <Link key={stat.label} href={stat.link}>
            <div
              className="p-6 border border-ivory/10 hover:border-gold/30 transition-all duration-300 group"
              style={{ background: 'linear-gradient(135deg, #1e1e1e, #1a1a1a)', borderRadius: '2px' }}
            >
              <div className="text-gold text-2xl mb-3 group-hover:scale-110 transition-transform">{stat.icon}</div>
              {loading ? (
                <div className="skeleton h-8 w-12 mb-1" />
              ) : (
                <div className="font-serif text-3xl text-ivory font-light">{stat.value}</div>
              )}
              <div className="text-ivory/40 text-xs font-sans tracking-wide mt-1">{stat.label}</div>
            </div>
          </Link>
        ))}
      </div>

      {/* Recent sessions */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-serif text-2xl text-ivory font-light">Recent Sessions</h2>
          <Link href="/admin/sessions" className="text-gold text-xs tracking-widest uppercase font-sans hover:text-gold-light transition-colors">
            View All →
          </Link>
        </div>

        <div
          className="overflow-hidden"
          style={{ border: '1px solid rgba(198,167,90,0.15)', borderRadius: '2px' }}
        >
          {loading ? (
            <div className="p-8 text-center">
              <div className="skeleton h-4 w-48 mx-auto mb-3" />
              <div className="skeleton h-4 w-32 mx-auto" />
            </div>
          ) : sessions.length === 0 ? (
            <div className="p-12 text-center text-ivory/40 font-sans">No sessions created yet</div>
          ) : (
            <table className="w-full">
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(198,167,90,0.15)', background: 'rgba(198,167,90,0.05)' }}>
                  {['Client', 'Phone', 'Status', 'Profiles', 'Created'].map(h => (
                    <th key={h} className="px-5 py-3 text-left text-xs text-gold tracking-widest uppercase font-sans font-normal">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sessions.slice(0, 8).map((session, i) => {
                  const isExpired = session.expiresAt && new Date(session.expiresAt) < new Date();
                  const status = session.isRevoked ? 'Revoked'
                    : !session.startedAt ? 'Pending'
                    : isExpired ? 'Expired'
                    : 'Active';
                  const statusColor = session.isRevoked ? 'text-red-400'
                    : !session.startedAt ? 'text-ivory/40'
                    : isExpired ? 'text-ivory/30'
                    : 'text-emerald-400';
                  return (
                    <tr
                      key={session.id}
                      style={{ borderBottom: i < sessions.length - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none' }}
                      className="hover:bg-white/2 transition-colors"
                    >
                      <td className="px-5 py-4 text-ivory text-sm font-sans">{session.client.name}</td>
                      <td className="px-5 py-4 text-ivory/50 text-sm font-sans">{session.client.phone}</td>
                      <td className={`px-5 py-4 text-xs font-sans tracking-wide ${statusColor}`}>{status}</td>
                      <td className="px-5 py-4 text-ivory/50 text-sm font-sans">{session.profiles?.length || 0}</td>
                      <td className="px-5 py-4 text-ivory/40 text-xs font-sans">
                        {new Date(session.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
