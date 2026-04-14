'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import OAuthButton from '@/components/auth/OAuthButton';

export default function SignupPage() {
  const router = useRouter();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (password.length < 8) {
      setError('La contrasena debe tener al menos 8 caracteres');
      return;
    }

    setLoading(true);

    const supabase = createClient();
    const { error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: name },
        emailRedirectTo: `${window.location.origin}/auth/confirm`,
      },
    });

    if (authError) {
      setLoading(false);
      if (authError.message.includes('already registered') || authError.message.includes('already been registered')) {
        setError('Ya existe una cuenta con este email. Quieres iniciar sesion?');
      } else if (authError.message.includes('password')) {
        setError('La contrasena debe tener al menos 8 caracteres con letras y numeros');
      } else if (authError.message.includes('rate')) {
        setError('Demasiados intentos. Intenta de nuevo en unos minutos');
      } else {
        setError('Algo salio mal. Intenta de nuevo');
      }
      return;
    }

    router.push('/dashboard');
    router.refresh();
  }

  return (
    <>
      <h1 className="text-xl font-semibold text-text-1 text-center mb-8">
        Crear cuenta
      </h1>

      <OAuthButton />

      <div className="flex items-center gap-3 my-6">
        <div className="flex-1 h-px bg-border-1" />
        <span className="text-xs text-text-3 uppercase tracking-wider">o</span>
        <div className="flex-1 h-px bg-border-1" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="name" className="block text-xs font-medium text-text-2 mb-1.5 uppercase tracking-wider">
            Nombre
          </label>
          <input
            id="name"
            type="text"
            required
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full h-11 px-3 rounded-lg border border-border-1 bg-surface-1 text-text-1 text-sm placeholder:text-text-4 focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent transition-colors"
            placeholder="Tu nombre"
          />
        </div>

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
          <label htmlFor="password" className="block text-xs font-medium text-text-2 mb-1.5 uppercase tracking-wider">
            Contrasena
          </label>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full h-11 px-3 pr-10 rounded-lg border border-border-1 bg-surface-1 text-text-1 text-sm placeholder:text-text-4 focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent transition-colors"
              placeholder="Minimo 8 caracteres"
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
          <p className="text-xs text-text-4 mt-1">Minimo 8 caracteres con letras y numeros</p>
        </div>

        {error && (
          <div className="text-sm text-red-400 bg-red-400/10 rounded-lg px-3 py-2">
            {error}
            {error.includes('iniciar sesion') && (
              <Link href="/login" className="block mt-1 text-accent hover:text-accent/80 transition-colors">
                Ir a iniciar sesion
              </Link>
            )}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full h-11 rounded-full bg-accent text-white text-sm font-medium hover:scale-105 hover:shadow-[0_0_16px_rgba(212,91,69,0.15)] active:scale-[0.98] transition-all duration-200 disabled:opacity-50 cursor-pointer"
        >
          {loading ? 'Creando cuenta...' : 'Crear cuenta'}
        </button>
      </form>

      <p className="text-center text-sm text-text-3 mt-6">
        Ya tienes cuenta?{' '}
        <Link href="/login" className="text-accent hover:text-accent/80 transition-colors">
          Iniciar sesion
        </Link>
      </p>
    </>
  );
}
