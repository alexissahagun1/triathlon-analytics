'use client';

import { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useMode } from '@/lib/hooks/useMode';
import {
  updateAthlete,
  uploadActivity,
  fetchSubscription,
  createCheckoutSession,
  createPortalSession,
} from '@/lib/api';
import GarminConnect from '@/components/settings/GarminConnect';
import { createClient } from '@/lib/supabase/browser';
import { useRouter } from 'next/navigation';

export default function SettingsPage() {
  const { mode, theme, setMode, setTheme } = useMode();
  const [weight, setWeight] = useState('');
  const [ftp, setFtp] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveResult, setSaveResult] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<string | null>(null);
  const [subscription, setSubscription] = useState<{
    plan: { id: string; name: string };
    narrativeQuota: { used: number; limit: number | null };
  } | null>(null);
  const [athleteId, setAthleteId] = useState<string | null>(null);
  const [garminEmail, setGarminEmail] = useState<string | null>(null);
  const [garminLastSync, setGarminLastSync] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return;
      const { data } = await supabase
        .from('athletes')
        .select('id, weight_kg, ftp')
        .eq('auth_id', user.id)
        .single();
      if (data) {
        setAthleteId(data.id);
        setWeight(String(data.weight_kg ?? 70));
        setFtp(String(data.ftp ?? ''));

        // Fetch Garmin connection status
        const { data: secrets } = await supabase
          .from('athlete_secrets')
          .select('garmin_email, garmin_last_sync')
          .eq('athlete_id', data.id)
          .single();

        if (secrets) {
          setGarminEmail(secrets.garmin_email);
          setGarminLastSync(secrets.garmin_last_sync);
        }
      }
    });

    fetchSubscription()
      .then(setSubscription)
      .catch(() => {});
  }, []);

  const handleSave = async () => {
    if (!athleteId) return;
    setSaving(true);
    setSaveResult(null);
    try {
      await updateAthlete(athleteId, {
        weight_kg: parseFloat(weight),
        ftp: ftp ? parseInt(ftp) : undefined,
      });
      setSaveResult('Guardado');
    } catch {
      setSaveResult('Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadResult(null);
    try {
      const result = await uploadActivity(file);
      setUploadResult(`Subida: ${result.sport} — ${result.distanceKm?.toFixed(1)}km`);
    } catch {
      setUploadResult('Error al subir');
    } finally {
      setUploading(false);
    }
  };

  const handleCheckout = async (planId: 'athlete' | 'elite') => {
    try {
      const { url } = await createCheckoutSession(planId);
      if (url) window.location.href = url;
    } catch {
      setSaveResult('Error al iniciar el pago');
    }
  };

  const handlePortal = async () => {
    try {
      const { url } = await createPortalSession();
      if (url) window.location.href = url;
    } catch {
      setSaveResult('Error al abrir el portal');
    }
  };

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/');
    router.refresh();
  };

  return (
    <div className="max-w-[600px] mx-auto px-5 sm:px-8">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="pt-8 pb-6 sm:pt-12 sm:pb-8 border-b border-border-1"
      >
        <h1 className="text-[28px] sm:text-[36px] font-light tracking-tight text-text-1 leading-none">
          Ajustes
        </h1>
      </motion.div>

      {/* Subscription */}
      <div className="py-6 border-b border-border-1">
        <span className="text-[9px] tracking-[0.12em] uppercase font-semibold text-text-4 block mb-4">
          Plan
        </span>
        {subscription ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[14px] font-medium text-text-1">{subscription.plan.name}</span>
                {subscription.narrativeQuota.limit !== null && (
                  <span className="text-[10px] text-text-3 ml-2">
                    {subscription.narrativeQuota.used}/{subscription.narrativeQuota.limit} insights este mes
                  </span>
                )}
              </div>
              {subscription.plan.id !== 'free' && (
                <button
                  onClick={handlePortal}
                  className="text-[10px] text-accent hover:underline cursor-pointer"
                >
                  Gestionar
                </button>
              )}
            </div>
            {subscription.plan.id === 'free' && (
              <div className="flex gap-2">
                <button
                  onClick={() => handleCheckout('athlete')}
                  className="flex-1 min-h-[44px] text-[11px] font-medium bg-accent text-surface-0 py-2 rounded-lg cursor-pointer hover:opacity-90 transition-opacity"
                >
                  Athlete — $99/mes
                </button>
                <button
                  onClick={() => handleCheckout('elite')}
                  className="flex-1 min-h-[44px] text-[11px] font-medium border border-accent text-accent py-2 rounded-lg cursor-pointer hover:bg-accent/10 transition-colors"
                >
                  Elite — $199/mes
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="h-10 bg-surface-1 rounded-lg animate-pulse" />
        )}
      </div>

      {/* Mode */}
      <div className="py-6 border-b border-border-1">
        <span className="text-[9px] tracking-[0.12em] uppercase font-semibold text-text-4 block mb-4">
          Modo
        </span>
        <div className="flex gap-3">
          {(['athlete', 'coach'] as const).map(m => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`flex-1 min-h-[44px] py-3 px-4 rounded-lg border text-left cursor-pointer transition-all duration-200 ${
                mode === m
                  ? 'border-accent bg-accent-dim'
                  : 'border-border-1 hover:border-border-2'
              }`}
            >
              <span className="text-[12px] font-medium text-text-1 block">
                {m === 'athlete' ? 'Atleta' : 'Coach'}
              </span>
              <span className="text-[10px] text-text-3 mt-0.5 block">
                {m === 'athlete' ? 'Explicaciones progresivas' : 'Datos tecnicos, vista equipo'}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Theme */}
      <div className="py-6 border-b border-border-1">
        <span className="text-[9px] tracking-[0.12em] uppercase font-semibold text-text-4 block mb-4">
          Tema
        </span>
        <div className="flex gap-3">
          {(['dark', 'light'] as const).map(t => (
            <button
              key={t}
              onClick={() => setTheme(t)}
              className={`flex-1 min-h-[44px] py-3 px-4 rounded-lg border text-left cursor-pointer transition-all duration-200 ${
                theme === t
                  ? 'border-accent bg-accent-dim'
                  : 'border-border-1 hover:border-border-2'
              }`}
            >
              <span className="text-[12px] font-medium text-text-1 block">
                {t === 'dark' ? 'Oscuro' : 'Claro'}
              </span>
              <span className="text-[10px] text-text-3 mt-0.5 block">
                {t === 'dark' ? 'Ideal para sesiones tempranas' : 'Mejor visibilidad exterior'}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Profile */}
      <div className="py-6 border-b border-border-1">
        <span className="text-[9px] tracking-[0.12em] uppercase font-semibold text-text-4 block mb-4">
          Perfil
        </span>
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <label htmlFor="weight" className="text-[10px] text-text-3 block mb-1.5">Peso (kg)</label>
            <input
              id="weight"
              type="number"
              value={weight}
              onChange={e => setWeight(e.target.value)}
              className="w-full min-h-[44px] bg-surface-1 border border-border-1 rounded-lg px-3 py-2 text-[12px] font-data text-text-1 focus:border-accent focus:outline-none transition-colors duration-200"
            />
          </div>
          <div>
            <label htmlFor="ftp" className="text-[10px] text-text-3 block mb-1.5">FTP (W)</label>
            <input
              id="ftp"
              type="number"
              value={ftp}
              onChange={e => setFtp(e.target.value)}
              className="w-full min-h-[44px] bg-surface-1 border border-border-1 rounded-lg px-3 py-2 text-[12px] font-data text-text-1 focus:border-accent focus:outline-none transition-colors duration-200"
            />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleSave}
            disabled={saving}
            className="min-h-[44px] text-[11px] font-medium bg-accent text-surface-0 px-5 py-2 rounded-lg cursor-pointer hover:opacity-90 transition-opacity duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? 'Guardando...' : 'Guardar'}
          </button>
          {saveResult && (
            <span className={`text-[11px] ${saveResult.includes('Error') ? 'text-danger' : 'text-positive'}`}>
              {saveResult}
            </span>
          )}
        </div>
      </div>

      {/* Upload */}
      <div className="py-6 border-b border-border-1">
        <span className="text-[9px] tracking-[0.12em] uppercase font-semibold text-text-4 block mb-4">
          Subir actividad
        </span>
        <div
          onClick={() => fileRef.current?.click()}
          onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') fileRef.current?.click(); }}
          role="button"
          tabIndex={0}
          className="border border-dashed border-border-2 rounded-lg py-8 text-center cursor-pointer hover:border-accent/40 transition-colors duration-200"
        >
          <p className="text-[11px] text-text-3">
            {uploading ? 'Subiendo...' : '.FIT o .JSON'}
          </p>
          <p className="text-[10px] text-text-4 mt-1">clic para seleccionar</p>
        </div>
        <input ref={fileRef} type="file" accept=".fit,.json" className="hidden" onChange={handleUpload} />
        {uploadResult && (
          <p className={`text-[11px] mt-2 ${uploadResult.includes('Error') ? 'text-danger' : 'text-positive'}`}>
            {uploadResult}
          </p>
        )}
      </div>

      {/* Garmin */}
      <div className="py-6 border-b border-border-1">
        <span className="text-[9px] tracking-[0.12em] uppercase font-semibold text-text-4 block mb-4">
          Garmin Connect
        </span>
        <GarminConnect garminEmail={garminEmail} lastSync={garminLastSync} />
      </div>

      {/* Logout */}
      <div className="py-6">
        <button
          onClick={handleLogout}
          className="min-h-[44px] text-[11px] font-medium text-danger border border-danger/30 px-5 py-2 rounded-lg cursor-pointer hover:bg-danger/10 transition-colors"
        >
          Cerrar sesion
        </button>
      </div>

      <div className="h-16" />
    </div>
  );
}
