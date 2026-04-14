'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useMode } from '@/lib/hooks/useMode';
import { motion } from 'framer-motion';

const navItems = [
  { href: '/', label: 'Equipo' },
  { href: '/activity/demo-1', label: 'Actividad' },
  { href: '/settings', label: 'Ajustes' },
];

export default function Navbar() {
  const pathname = usePathname();
  const { mode, theme, toggleMode, toggleTheme } = useMode();

  return (
    <header className="sticky top-0 z-50 border-b border-border-1 bg-surface-0/90 backdrop-blur-xl backdrop-saturate-150">
      <div className="max-w-[1400px] mx-auto px-5 sm:px-8 h-12 flex items-center justify-between">
        {/* Wordmark */}
        <Link href="/" className="flex items-center gap-3 group">
          <span className="text-[13px] font-bold tracking-[0.2em] uppercase text-text-1 group-hover:text-accent transition-colors duration-300">
            Tibu
          </span>
          <span className="text-[13px] font-bold tracking-[0.2em] uppercase text-accent">
            AI
          </span>
        </Link>

        {/* Center nav */}
        <nav className="hidden sm:flex items-center gap-1">
          {navItems.map(item => {
            const active = pathname === item.href ||
              (item.href !== '/' && pathname.startsWith(item.href.split('/').slice(0, 2).join('/')));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative px-3 py-1.5 text-[11px] tracking-[0.08em] uppercase font-medium transition-colors duration-200 ${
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
        <div className="flex items-center gap-4">
          {/* Mode switch */}
          <button
            onClick={toggleMode}
            className="text-[10px] tracking-[0.1em] uppercase font-medium text-text-3 hover:text-text-1 transition-colors duration-200"
          >
            {mode === 'athlete' ? (
              <span>Atleta<span className="text-text-4 mx-1">/</span><span className="text-text-4">Coach</span></span>
            ) : (
              <span><span className="text-text-4">Atleta</span><span className="text-text-4 mx-1">/</span>Coach</span>
            )}
          </button>

          {/* Theme toggle — minimal */}
          <button
            onClick={toggleTheme}
            className="w-6 h-6 flex items-center justify-center text-text-3 hover:text-text-1 transition-colors duration-200"
            aria-label={theme === 'dark' ? 'Activar modo claro' : 'Activar modo oscuro'}
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor">
              {theme === 'dark' ? (
                <circle cx="6" cy="6" r="3" />
              ) : (
                <path d="M6 0a6 6 0 100 12A5 5 0 016 0z" />
              )}
            </svg>
          </button>
        </div>
      </div>
    </header>
  );
}
