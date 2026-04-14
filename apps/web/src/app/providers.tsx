'use client';

import { ModeProvider } from '@/lib/hooks/useMode';
import Navbar from '@/components/layout/Navbar';

interface Props {
  children: React.ReactNode;
  userName?: string;
}

export default function ClientProviders({ children, userName }: Props) {
  return (
    <ModeProvider>
      <Navbar userName={userName} />
      <main className="flex-1">
        {children}
      </main>
    </ModeProvider>
  );
}
