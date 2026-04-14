'use client';

export default function AppError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="max-w-[600px] mx-auto px-5 sm:px-8 pt-20 text-center">
      <h1 className="text-[24px] font-light text-text-1 mb-2">Error</h1>
      <p className="text-[13px] text-text-3 mb-6">
        No se pudo cargar esta pagina. Intenta de nuevo.
      </p>
      <button
        onClick={reset}
        className="text-[12px] px-5 py-2.5 rounded-lg bg-accent text-surface-0 hover:opacity-90 transition-opacity cursor-pointer"
      >
        Reintentar
      </button>
    </div>
  );
}
