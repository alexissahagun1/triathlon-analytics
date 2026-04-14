'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import OAuthButton from '@/components/auth/OAuthButton';

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get('next') ?? '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    const supabase = createClient();
    const { error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError) {
      setLoading(false);
      if (authError.message.includes('Invalid login credentials')) {
        setError('Email o contrasena incorrectos');
      } else if (authError.message.includes('rate')) {
        setError('Demasiados intentos. Intenta de nuevo en unos minutos');
      } else {
        setError('Algo salio mal. Intenta de nuevo');
      }
      return;
    }

    router.push(next);
    router.refresh();
  }

  return (
    <>
      <h1 className="text-xl font-semibold text-text-1 text-center mb-8">
        Iniciar sesion
      </h1>

      <OAuthButton />

      <div className="flex items-center gap-3 my-6">
        <div className="flex-1 h-px bg-border-1" />
        <span className="text-xs text-text-3 uppercase tracking-wider">o</span>
        <div className="flex-1 h-px bg-border-1" />
      </div>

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

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="password" className="block text-xs font-medium text-text-2 uppercase tracking-wider">
              Contrasena
            </label>
            <Link href="/forgot-password" className="text-xs text-accent hover:text-accent/80 transition-colors">
              Olvidaste tu contrasena?
            </Link>
          </div>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full h-11 px-3 pr-10 rounded-lg border border-border-1 bg-surface-1 text-text-1 text-sm placeholder:text-text-4 focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent transition-colors"
              placeholder="Tu contrasena"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-text-3 hover:text-text-1 transition-colors cursor-pointer"
              aria-label={showPassword ? 'Ocultar contrasena' : 'Mostrar contrasena'}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                {showPassword ? (
                  <path d="M8 3C4.5 3 1.7 5.1.5 8c1.2 2.9 4 5 7.5 5s6.3-2.1 7.5-5c-1.2-2.9-4-5-7.5-5zm0 8.3a3.3 3.3 0 110-6.6 3.3 3.3 0 010 6.6zM8 6a2 2 0 100 4 2 2 0 000-4z"/>
                ) : (
                  <path d="M8 3C4.5 3 1.7 5.1.5 8c1.2 2.9 4 5 7.5 5s6.3-2.1 7.5-5c-1.2-2.9-4-5-7.5-5zm0 8.3a3.3 3.3 0 110-6.6 3.3 3.3 0 010 6.6zM8 6a2 2 0 100 4 2 2 0 000-4zM1 1l14 14" strokeWidth="1.5" stroke="currentColor" fill="none"/>
                )}
              </svg>
            </button>
          </div>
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
          {loading ? 'Entrando...' : 'Entrar'}
        </button>
      </form>

      <p className="text-center text-sm text-text-3 mt-6">
        No tienes cuenta?{' '}
        <Link href="/signup" className="text-accent hover:text-accent/80 transition-colors">
          Crear cuenta
        </Link>
      </p>
    </>
  );
}
