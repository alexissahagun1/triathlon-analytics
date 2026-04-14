'use client';

import { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { useMode } from '@/lib/hooks/useMode';
import { uploadActivity, updateAthlete } from '@/lib/api';

export default function SettingsPage() {
  const { mode, theme, setMode, setTheme } = useMode();
  const [weight, setWeight] = useState('72');
  const [ftp, setFtp] = useState('270');
  const [saving, setSaving] = useState(false);
  const [saveResult, setSaveResult] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleSave = async () => {
    setSaving(true);
    setSaveResult(null);
    try {
      await updateAthlete('a1', { weightKg: parseFloat(weight), ftp: parseInt(ftp) });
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
      const result = await uploadActivity('a1', file);
      setUploadResult(`Subida: ${result.sport} \u2014 ${result.distanceKm?.toFixed(1)}km`);
    } catch {
      setUploadResult('Error al subir');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="max-w-[600px] mx-auto px-5 sm:px-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="pt-8 pb-6 sm:pt-12 sm:pb-8 border-b border-border-1"
      >
        <h1 className="text-[28px] sm:text-[36px] font-light tracking-tight text-text-1 leading-none">
          Ajustes
        </h1>
      </motion.div>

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

      {/* Garmin */}
      <div className="py-6 border-b border-border-1">
        <span className="text-[9px] tracking-[0.12em] uppercase font-semibold text-text-4 block mb-4">
          Garmin Connect
        </span>
        <button className="min-h-[44px] text-[11px] font-medium text-text-2 border border-border-1 px-5 py-2 rounded-lg cursor-pointer hover:border-accent hover:text-accent transition-all duration-200">
          Conectar
        </button>
        <p className="text-[10px] text-text-4 mt-2">Sincroniza actividades automaticamente</p>
      </div>

      {/* Upload */}
      <div className="py-6">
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

      <div className="h-16" />
    </div>
  );
}
