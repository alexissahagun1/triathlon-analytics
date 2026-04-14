export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh flex items-center justify-center bg-surface-0 px-4 py-8">
      <div className="w-full max-w-[400px]">
        {/* Logo */}
        <div className="flex items-center justify-center gap-2 mb-10">
          <span className="text-sm font-bold tracking-[0.2em] uppercase text-text-1">
            Tibu
          </span>
          <span className="text-sm font-bold tracking-[0.2em] uppercase text-accent">
            AI
          </span>
        </div>
        {children}
      </div>
    </div>
  );
}
