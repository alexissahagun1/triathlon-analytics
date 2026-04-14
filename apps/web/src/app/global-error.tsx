'use client';

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="es">
      <body className="min-h-screen flex items-center justify-center bg-[#0a0a0a] text-[#e0e0e0]">
        <div className="text-center max-w-md px-4">
          <h1 className="text-[24px] font-light mb-2">Algo salio mal</h1>
          <p className="text-[13px] opacity-60 mb-6">
            Error inesperado. Intenta de nuevo.
          </p>
          <button
            onClick={reset}
            className="text-[12px] px-5 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
          >
            Reintentar
          </button>
        </div>
      </body>
    </html>
  );
}
