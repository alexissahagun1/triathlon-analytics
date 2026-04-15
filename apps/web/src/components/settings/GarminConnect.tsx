'use client';

import { useState } from 'react';
import { connectGarmin, syncGarmin, disconnectGarmin } from '@/lib/api';

interface Props {
  garminEmail: string | null;
  lastSync: string | null;
}

type State = 'disconnected' | 'login' | 'mfa' | 'connecting' | 'connected' | 'syncing' | 'error';

export default function GarminConnect({ garminEmail, lastSync }: Props) {
  const [state, setState] = useState<State>(garminEmail ? 'connected' : 'disconnected');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [connectedEmail, setConnectedEmail] = useState(garminEmail);
  const [syncTime, setSyncTime] = useState(lastSync);
  const [error, setError] = useState('');
  const [syncProgress, setSyncProgress] = useState('');

  async function handleConnect() {
    setError('');
    setState('connecting');

    try {
      const result = await connectGarmin(email, password, mfaCode || undefined);

      if (result.mfa_required) {
        setState('mfa');
        return;
      }

      setConnectedEmail(email);
      setEmail('');
      setPassword('');
      setMfaCode('');
      setState('connected');

      // Trigger initial backfill
      handleSync(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al conectar');
      setState('error');
    }
  }

  async function handleSync(backfill = false) {
    setError('');
    setState('syncing');
    setSyncProgress('Sincronizando...');

    let totalSynced = 0;
    let hasMore = true;
    const sinceDate = backfill
      ? new Date(Date.now() - 30 * 86400000).toISOString().split('T')[0]
      : undefined;

    try {
      while (hasMore) {
        const result = await syncGarmin(sinceDate);
        totalSynced += result.synced;
        hasMore = result.hasMore;

        if (hasMore) {
          setSyncProgress(`Sincronizando... ${totalSynced} actividades`);
        }
      }

      setSyncTime(new Date().toISOString());
      setSyncProgress(
        totalSynced > 0
          ? `${totalSynced} actividad${totalSynced > 1 ? 'es' : ''} sincronizada${totalSynced > 1 ? 's' : ''}`
          : 'Todo al dia',
      );
      setState('connected');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al sincronizar';
      if (msg.includes('expirado') || msg.includes('expired')) {
        setConnectedEmail(null);
        setState('disconnected');
        setError('La conexion con Garmin ha expirado. Reconecta tu cuenta.');
      } else {
        setError(msg);
        setState('connected');
      }
    }
  }

  async function handleDisconnect() {
    try {
      await disconnectGarmin();
      setConnectedEmail(null);
      setSyncTime(null);
      setSyncProgress('');
      setState('disconnected');
    } catch {
      setError('Error al desconectar');
    }
  }

  function formatSyncTime(iso: string | null) {
    if (!iso) return 'Nunca';
    const d = new Date(iso);
    return d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  }

  // Disconnected state
  if (state === 'disconnected') {
    return (
      <div>
        <button
          onClick={() => setState('login')}
          className="min-h-[44px] text-[11px] font-medium border border-border-1 text-text-1 px-5 py-2 rounded-lg cursor-pointer hover:border-accent/40 transition-colors"
        >
          Conectar Garmin
        </button>
        {error && <p className="text-[11px] text-danger mt-2">{error}</p>}
      </div>
    );
  }

  // Login form
  if (state === 'login' || state === 'connecting' || state === 'error') {
    return (
      <div className="space-y-3">
        <p className="text-[10px] text-text-4">
          Tus credenciales se envian directamente a Garmin y nunca se almacenan en TibuAI.
        </p>
        <input
          type="email"
          placeholder="Email de Garmin"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full min-h-[44px] bg-surface-1 border border-border-1 rounded-lg px-3 py-2 text-[12px] text-text-1 placeholder:text-text-4 focus:border-accent focus:outline-none transition-colors"
        />
        <input
          type="password"
          placeholder="Password de Garmin"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full min-h-[44px] bg-surface-1 border border-border-1 rounded-lg px-3 py-2 text-[12px] text-text-1 placeholder:text-text-4 focus:border-accent focus:outline-none transition-colors"
        />
        {error && <p className="text-[11px] text-danger">{error}</p>}
        <div className="flex gap-2">
          <button
            onClick={handleConnect}
            disabled={state === 'connecting' || !email || !password}
            className="min-h-[44px] text-[11px] font-medium bg-accent text-surface-0 px-5 py-2 rounded-lg cursor-pointer hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {state === 'connecting' ? 'Conectando...' : 'Conectar'}
          </button>
          <button
            onClick={() => { setState('disconnected'); setError(''); }}
            className="min-h-[44px] text-[11px] text-text-3 px-3 py-2 cursor-pointer hover:text-text-1 transition-colors"
          >
            Cancelar
          </button>
        </div>
      </div>
    );
  }

  // MFA input
  if (state === 'mfa') {
    return (
      <div className="space-y-3">
        <p className="text-[11px] text-text-2">Garmin requiere verificacion. Ingresa el codigo MFA:</p>
        <input
          type="text"
          placeholder="Codigo MFA (6 digitos)"
          value={mfaCode}
          onChange={(e) => setMfaCode(e.target.value)}
          maxLength={6}
          className="w-full min-h-[44px] bg-surface-1 border border-border-1 rounded-lg px-3 py-2 text-[12px] text-text-1 text-center tracking-[0.3em] font-mono focus:border-accent focus:outline-none transition-colors"
        />
        <button
          onClick={handleConnect}
          disabled={mfaCode.length < 6}
          className="min-h-[44px] text-[11px] font-medium bg-accent text-surface-0 px-5 py-2 rounded-lg cursor-pointer hover:opacity-90 transition-opacity disabled:opacity-50"
        >
          Verificar
        </button>
      </div>
    );
  }

  // Connected / Syncing
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <span className="text-[12px] font-medium text-text-1 block">{connectedEmail}</span>
          <span className="text-[10px] text-text-3">
            Ultima sync: {formatSyncTime(syncTime)}
          </span>
        </div>
        <button
          onClick={handleDisconnect}
          className="text-[10px] text-danger hover:underline cursor-pointer"
        >
          Desconectar
        </button>
      </div>

      {syncProgress && (
        <p className="text-[11px] text-text-2">{syncProgress}</p>
      )}

      <button
        onClick={() => handleSync(false)}
        disabled={state === 'syncing'}
        className="min-h-[44px] text-[11px] font-medium border border-border-1 text-text-1 px-5 py-2 rounded-lg cursor-pointer hover:border-accent/40 transition-colors disabled:opacity-50"
      >
        {state === 'syncing' ? 'Sincronizando...' : 'Sincronizar ahora'}
      </button>
    </div>
  );
}
