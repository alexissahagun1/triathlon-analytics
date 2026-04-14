'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useMode } from '@/lib/hooks/useMode';
import { createClient } from '@/lib/supabase/client';
import { motion, AnimatePresence } from 'framer-motion';

const navItems = [
  { href: '/dashboard', label: 'Equipo' },
  { href: '/activity/demo-1', label: 'Actividad' },
  { href: '/settings', label: 'Ajustes' },
];

export default function Navbar({ userName }: { userName?: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const { mode, theme, toggleMode, toggleTheme } = useMode();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/');
    router.refresh();
  }

  const initial = userName?.[0]?.toUpperCase() ?? '?';

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-border-1 bg-surface-0/90 backdrop-blur-xl backdrop-saturate-150">
        <div className="max-w-[1400px] mx-auto px-5 sm:px-8 h-12 flex items-center justify-between">
          {/* Wordmark */}
          <Link href="/dashboard" className="flex items-center gap-3 group min-h-[44px] cursor-pointer">
            <span className="text-[13px] font-bold tracking-[0.2em] uppercase text-text-1 group-hover:text-accent transition-colors duration-200">
              Tibu
            </span>
            <span className="text-[13px] font-bold tracking-[0.2em] uppercase text-accent">
              AI
            </span>
          </Link>

          {/* Center nav — desktop */}
          <nav className="hidden sm:flex items-center gap-1">
            {navItems.map(item => {
              const active = pathname === item.href ||
                (item.href !== '/dashboard' && pathname.startsWith(item.href.split('/').slice(0, 2).join('/')));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative px-3 min-h-[44px] flex items-center text-[11px] tracking-[0.08em] uppercase font-medium transition-colors duration-200 cursor-pointer ${
                    active ? 'text-text-1' : 'text-text-3 hover:text-text-2'
                  }`}
                >
                  {item.label}
                  {active && (
                    <motion.div
                      layoutId="nav-indicator"
                      className="absolute bottom-0 left-3 right-3 h-px bg-accent"
                      transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Controls */}
          <div className="flex items-center gap-1">
            {/* Mode switch */}
            <button
              onClick={toggleMode}
              className="min-w-[44px] min-h-[44px] px-2 flex items-center justify-center cursor-pointer text-[10px] tracking-[0.1em] uppercase font-medium text-text-3 hover:text-text-1 transition-colors duration-200"
            >
              {mode === 'athlete' ? (
                <span>Atleta<span className="text-text-4 mx-1">/</span><span className="text-text-4">Coach</span></span>
              ) : (
                <span><span className="text-text-4">Atleta</span><span className="text-text-4 mx-1">/</span>Coach</span>
              )}
            </button>

            {/* Theme toggle */}
            <button
              onClick={toggleTheme}
              className="w-[44px] h-[44px] flex items-center justify-center cursor-pointer text-text-3 hover:text-text-1 transition-colors duration-200"
              aria-label={theme === 'dark' ? 'Activar modo claro' : 'Activar modo oscuro'}
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
                {theme === 'dark' ? (
                  <circle cx="7" cy="7" r="3.5" />
                ) : (
                  <path d="M7 0a7 7 0 100 14A5.83 5.83 0 017 0z" />
                )}
              </svg>
            </button>

            {/* User menu */}
            <div className="relative">
              <button
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="w-8 h-8 rounded-full bg-accent/20 text-accent text-xs font-bold flex items-center justify-center cursor-pointer hover:bg-accent/30 transition-colors"
                aria-label="Menu de usuario"
              >
                {initial}
              </button>
              <AnimatePresence>
                {userMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.1 }}
                    className="absolute right-0 top-10 w-48 bg-surface-1 border border-border-1 rounded-lg shadow-xl py-1 z-50"
                  >
                    {userName && (
                      <div className="px-3 py-2 border-b border-border-1">
                        <p className="text-xs font-medium text-text-1 truncate">{userName}</p>
                      </div>
                    )}
                    <button
                      onClick={handleLogout}
                      className="w-full text-left px-3 py-2 text-sm text-text-2 hover:bg-surface-0/50 hover:text-text-1 transition-colors cursor-pointer"
                    >
                      Cerrar sesion
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Mobile hamburger */}
            <button
              onClick={() => setMobileOpen(o => !o)}
              className="sm:hidden w-[44px] h-[44px] flex flex-col items-center justify-center gap-1.5 cursor-pointer"
              aria-label="Menu"
              aria-expanded={mobileOpen}
            >
              <span className={`block w-4 h-px bg-text-2 transition-transform duration-200 ${mobileOpen ? 'rotate-45 translate-y-[4px]' : ''}`} />
              <span className={`block w-4 h-px bg-text-2 transition-transform duration-200 ${mobileOpen ? '-rotate-45 -translate-y-[2px]' : ''}`} />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            className="sm:hidden fixed inset-x-0 top-12 z-40 bg-surface-0/95 backdrop-blur-xl border-b border-border-1"
          >
            <nav className="max-w-[1400px] mx-auto px-5 py-3 flex flex-col gap-1">
              {navItems.map(item => {
                const active = pathname === item.href ||
                  (item.href !== '/dashboard' && pathname.startsWith(item.href.split('/').slice(0, 2).join('/')));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`min-h-[44px] flex items-center px-3 rounded-lg text-[12px] tracking-[0.06em] uppercase font-medium cursor-pointer transition-colors duration-200 ${
                      active ? 'text-text-1 bg-surface-1' : 'text-text-3 hover:bg-surface-1/50'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
