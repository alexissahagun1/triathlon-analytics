'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export default function ResetPasswordPage() {
  const router = useRouter();

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (password.length < 8) {
      setError('La contrasena debe tener al menos 8 caracteres');
      return;
    }

    if (password !== confirm) {
      setError('Las contrasenas no coinciden');
      return;
    }

    setLoading(true);

    const supabase = createClient();
    const { error: updateError } = await supabase.auth.updateUser({ password });

    if (updateError) {
      setLoading(false);
      setError('No se pudo actualizar la contrasena. El enlace puede haber expirado.');
      return;
    }

    router.push('/dashboard');
    router.refresh();
  }

  return (
    <>
      <h1 className="text-xl font-semibold text-text-1 text-center mb-8">
        Nueva contrasena
      </h1>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="password" className="block text-xs font-medium text-text-2 mb-1.5 uppercase tracking-wider">
            Nueva contrasena
          </label>
          <input
            id="password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full h-11 px-3 rounded-lg border border-border-1 bg-surface-1 text-text-1 text-sm placeholder:text-text-4 focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent transition-colors"
            placeholder="Minimo 8 caracteres"
          />
        </div>

        <div>
          <label htmlFor="confirm" className="block text-xs font-medium text-text-2 mb-1.5 uppercase tracking-wider">
            Confirmar contrasena
          </label>
          <input
            id="confirm"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className="w-full h-11 px-3 rounded-lg border border-border-1 bg-surface-1 text-text-1 text-sm placeholder:text-text-4 focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent transition-colors"
            placeholder="Repite la contrasena"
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
          {loading ? 'Actualizando...' : 'Actualizar contrasena'}
        </button>
      </form>
    </>
  );
}
