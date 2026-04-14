'use client';

import { ModeProvider } from '@/lib/hooks/useMode';
import Navbar from '@/components/layout/Navbar';

export default function ClientProviders({ children }: { children: React.ReactNode }) {
  return (
    <ModeProvider>
      <Navbar />
      <main className="flex-1">
        {children}
      </main>
    </ModeProvider>
  );
}
