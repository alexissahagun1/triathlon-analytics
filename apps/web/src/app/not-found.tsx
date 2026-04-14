import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-surface-0 px-4">
      <div className="text-center max-w-md">
        <h1 className="text-[48px] font-light text-text-1 mb-1">404</h1>
        <p className="text-[13px] text-text-3 mb-6">
          Esta pagina no existe.
        </p>
        <Link
          href="/"
          className="text-[12px] text-accent hover:underline"
        >
          Volver al inicio
        </Link>
      </div>
    </div>
  );
}
