'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { getAdminToken, setAdminToken } from '@/lib/api';

const navItems = [
  { href: '/admin/dashboard', label: 'Dashboard', icon: '◈' },
  { href: '/admin/sessions', label: 'Sessions', icon: '◉' },
  { href: '/admin/profiles', label: 'Profiles', icon: '◎' },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [adminName, setAdminName] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (pathname === '/admin/login') return;
    const token = getAdminToken();
    if (!token) {
      router.replace('/admin/login');
      return;
    }
    // Restore token to axios headers
    const { setAdminToken: sat } = require('@/lib/api');
    sat(token);
    setAdminName(localStorage.getItem('adminName') || 'Admin');
  }, [pathname, router]);

  if (pathname === '/admin/login') return <>{children}</>;

  function logout() {
    setAdminToken(null);
    router.push('/admin/login');
  }

  return (
    <div className="min-h-screen bg-charcoal flex">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 flex flex-col transition-transform duration-300 lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
        style={{ background: '#111', borderRight: '1px solid rgba(198,167,90,0.15)' }}
      >
        {/* Logo */}
        <div className="px-8 pt-10 pb-8">
          <div className="text-gold text-xs tracking-[0.3em] uppercase font-sans mb-1">Admin</div>
          <div className="font-serif text-2xl text-ivory font-light tracking-wide">The Plus One Co.</div>
          <div className="gold-divider mt-6" />
        </div>

        {/* Nav */}
        <nav className="flex-1 px-4 space-y-1">
          {navItems.map(item => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center gap-3 px-4 py-3 text-sm font-sans transition-all duration-200 ${
                pathname.startsWith(item.href)
                  ? 'text-gold bg-gold/10 border-l-2 border-gold'
                  : 'text-ivory/50 hover:text-ivory hover:bg-white/5 border-l-2 border-transparent'
              }`}
            >
              <span className="text-base">{item.icon}</span>
              <span className="tracking-wide">{item.label}</span>
            </Link>
          ))}
        </nav>

        {/* User */}
        <div className="px-8 py-6 border-t border-ivory/10">
          <div className="text-ivory/60 text-xs font-sans mb-1 tracking-wide">{adminName}</div>
          <button
            onClick={logout}
            className="text-gold/60 hover:text-gold text-xs font-sans tracking-widest uppercase transition-colors"
          >
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/70 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main */}
      <div className="flex-1 lg:ml-64 flex flex-col min-h-screen">
        {/* Mobile header */}
        <header className="lg:hidden flex items-center justify-between px-6 py-4 border-b border-ivory/10">
          <button onClick={() => setSidebarOpen(true)} className="text-ivory/60 hover:text-gold">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <span className="font-serif text-xl text-ivory">The Plus One Co.</span>
          <div className="w-6" />
        </header>

        <main className="flex-1 p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
