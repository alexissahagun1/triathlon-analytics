'use client';

import { useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    const supabase = createClient();
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });

    setLoading(false);

    if (resetError) {
      setError('Algo salio mal. Intenta de nuevo');
      return;
    }

    setSent(true);
  }

  if (sent) {
    return (
      <div className="text-center">
        <div className="w-12 h-12 rounded-full bg-accent/10 flex items-center justify-center mx-auto mb-4">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" className="text-accent" strokeWidth="1.5">
            <path d="M2 5l8 5 8-5M2 5v10h16V5H2z"/>
          </svg>
        </div>
        <h1 className="text-xl font-semibold text-text-1 mb-2">Revisa tu email</h1>
        <p className="text-sm text-text-3 mb-6">
          Si existe una cuenta con <span className="text-text-1">{email}</span>, recibiras un enlace para restablecer tu contrasena.
        </p>
        <Link href="/login" className="text-sm text-accent hover:text-accent/80 transition-colors">
          Volver a iniciar sesion
        </Link>
      </div>
    );
  }

  return (
    <>
      <h1 className="text-xl font-semibold text-text-1 text-center mb-2">
        Restablecer contrasena
      </h1>
      <p className="text-sm text-text-3 text-center mb-8">
        Ingresa tu email y te enviaremos un enlace para restablecer tu contrasena.
      </p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="email" className="block text-xs font-medium text-text-2 mb-1.5 uppercase tracking-wider">
            Email
          </label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full h-11 px-3 rounded-lg border border-border-1 bg-surface-1 text-text-1 text-sm placeholder:text-text-4 focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent transition-colors"
            placeholder="tu@email.com"
          />
        </div>

        {error && (
          <p className="text-sm text-red-400 bg-red-400/10 rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full h-11 rounded-full bg-accent text-white text-sm font-medium hover:scale-105 hover:shadow-[0_0_16px_rgba(212,91,69,0.15)] active:scale-[0.98] transition-all duration-200 disabled:opacity-50 cursor-pointer"
        >
          {loading ? 'Enviando...' : 'Enviar enlace'}
        </button>
      </form>

      <p className="text-center text-sm text-text-3 mt-6">
        <Link href="/login" className="text-accent hover:text-accent/80 transition-colors">
          Volver a iniciar sesion
        </Link>
      </p>
    </>
  );
}
