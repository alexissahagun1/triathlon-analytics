'use client';

import { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { useMode } from '@/lib/hooks/useMode';
import { uploadActivity } from '@/lib/api';

export default function SettingsPage() {
  const { mode, theme, setMode, setTheme } = useMode();
  const [weight, setWeight] = useState('72');
  const [ftp, setFtp] = useState('270');
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadResult(null);
    try {
      const result = await uploadActivity('a1', file);
      setUploadResult(`Actividad subida: ${result.sport} - ${result.distanceKm?.toFixed(1)}km`);
    } catch {
      setUploadResult('Error al subir el archivo');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-xl font-bold text-text-primary">Ajustes</h1>
        <p className="text-sm text-text-secondary">Configura tu experiencia en TibuAI</p>
      </motion.div>

      {/* Mode toggle */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="bg-bg-card border border-border-subtle rounded-xl p-5 space-y-4"
      >
        <h2 className="text-sm font-semibold text-text-primary">Modo de visualizacion</h2>
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => setMode('athlete')}
            className={`p-4 rounded-xl border-2 text-left transition-all ${
              mode === 'athlete'
                ? 'border-accent bg-accent/10'
                : 'border-border-subtle hover:border-text-muted'
            }`}
          >
            <p className="text-sm font-semibold text-text-primary mb-1">Atleta</p>
            <p className="text-xs text-text-muted">
              Lenguaje sencillo con explicaciones expandibles. Ideal para deportistas.
            </p>
          </button>
          <button
            onClick={() => setMode('coach')}
            className={`p-4 rounded-xl border-2 text-left transition-all ${
              mode === 'coach'
                ? 'border-accent bg-accent/10'
                : 'border-border-subtle hover:border-text-muted'
            }`}
          >
            <p className="text-sm font-semibold text-text-primary mb-1">Coach</p>
            <p className="text-xs text-text-muted">
              Terminologia tecnica, vista de equipo, flags de riesgo. Para entrenadores.
            </p>
          </button>
        </div>
      </motion.div>

      {/* Theme toggle */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-bg-card border border-border-subtle rounded-xl p-5 space-y-4"
      >
        <h2 className="text-sm font-semibold text-text-primary">Tema</h2>
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => setTheme('dark')}
            className={`p-4 rounded-xl border-2 text-left transition-all ${
              theme === 'dark'
                ? 'border-accent bg-accent/10'
                : 'border-border-subtle hover:border-text-muted'
            }`}
          >
            <p className="text-sm font-semibold text-text-primary">Oscuro</p>
            <p className="text-xs text-text-muted">Ideal para entrenamientos tempranos o nocturnos</p>
          </button>
          <button
            onClick={() => setTheme('light')}
            className={`p-4 rounded-xl border-2 text-left transition-all ${
              theme === 'light'
                ? 'border-accent bg-accent/10'
                : 'border-border-subtle hover:border-text-muted'
            }`}
          >
            <p className="text-sm font-semibold text-text-primary">Claro</p>
            <p className="text-xs text-text-muted">Mejor visibilidad en exteriores</p>
          </button>
        </div>
      </motion.div>

      {/* Profile */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="bg-bg-card border border-border-subtle rounded-xl p-5 space-y-4"
      >
        <h2 className="text-sm font-semibold text-text-primary">Perfil</h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs text-text-muted block mb-1">Peso (kg)</label>
            <input
              type="number"
              value={weight}
              onChange={e => setWeight(e.target.value)}
              className="w-full bg-bg-primary border border-border-subtle rounded-lg px-3 py-2 text-sm text-text-primary focus:border-accent focus:outline-none transition-colors"
            />
          </div>
          <div>
            <label className="text-xs text-text-muted block mb-1">FTP (watts)</label>
            <input
              type="number"
              value={ftp}
              onChange={e => setFtp(e.target.value)}
              className="w-full bg-bg-primary border border-border-subtle rounded-lg px-3 py-2 text-sm text-text-primary focus:border-accent focus:outline-none transition-colors"
            />
          </div>
        </div>
        <button className="text-sm bg-accent text-bg-primary font-medium px-4 py-2 rounded-lg hover:opacity-90 transition-opacity">
          Guardar
        </button>
      </motion.div>

      {/* Garmin Connect */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="bg-bg-card border border-border-subtle rounded-xl p-5 space-y-4"
      >
        <h2 className="text-sm font-semibold text-text-primary">Garmin Connect</h2>
        <button className="flex items-center gap-2 text-sm bg-bg-primary border border-border-subtle rounded-lg px-4 py-2.5 hover:border-accent/50 transition-colors">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-accent">
            <path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71"/>
            <path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71"/>
          </svg>
          <span className="text-text-primary">Conectar Garmin</span>
        </button>
        <p className="text-xs text-text-muted">Sincroniza automaticamente tus actividades desde Garmin Connect</p>
      </motion.div>

      {/* File upload */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.25 }}
        className="bg-bg-card border border-border-subtle rounded-xl p-5 space-y-4"
      >
        <h2 className="text-sm font-semibold text-text-primary">Subir actividad</h2>
        <div
          onClick={() => fileRef.current?.click()}
          className="border-2 border-dashed border-border-subtle rounded-xl p-8 text-center cursor-pointer hover:border-accent/50 transition-colors"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="mx-auto text-text-muted mb-2">
            <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/>
            <polyline points="17 8 12 3 7 8"/>
            <line x1="12" y1="3" x2="12" y2="15"/>
          </svg>
          <p className="text-sm text-text-secondary">
            {uploading ? 'Subiendo...' : 'Arrastra un archivo .FIT o .JSON aqui'}
          </p>
          <p className="text-xs text-text-muted mt-1">o haz clic para seleccionar</p>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept=".fit,.json"
          className="hidden"
          onChange={handleUpload}
        />
        {uploadResult && (
          <p className={`text-sm ${uploadResult.includes('Error') ? 'text-negative' : 'text-positive'}`}>
            {uploadResult}
          </p>
        )}
      </motion.div>
    </div>
  );
}
