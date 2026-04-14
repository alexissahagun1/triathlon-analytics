'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';

interface Props {
  email: string;
}

export default function EmailVerificationBanner({ email }: Props) {
  const [dismissed, setDismissed] = useState(false);
  const [resending, setResending] = useState(false);
  const [resent, setResent] = useState(false);

  if (dismissed) return null;

  async function handleResend() {
    setResending(true);
    const supabase = createClient();
    await supabase.auth.resend({
      type: 'signup',
      email,
    });
    setResending(false);
    setResent(true);
  }

  return (
    <div className="bg-amber-500/10 border-b border-amber-500/20 px-4 py-2.5 flex items-center justify-between gap-4">
      <p className="text-sm text-amber-200">
        Confirma tu email para desbloquear todas las funciones.
        {resent ? (
          <span className="ml-2 text-green-400">Email reenviado</span>
        ) : (
          <button
            onClick={handleResend}
            disabled={resending}
            className="ml-2 text-accent hover:text-accent/80 transition-colors underline underline-offset-2 cursor-pointer"
          >
            {resending ? 'Enviando...' : 'Reenviar email'}
          </button>
        )}
      </p>
      <button
        onClick={() => setDismissed(true)}
        className="text-text-3 hover:text-text-1 transition-colors shrink-0 cursor-pointer"
        aria-label="Cerrar"
      >
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M1 1l12 12M13 1L1 13"/>
        </svg>
      </button>
    </div>
  );
}
