export default function Footer() {
  return (
    <footer
      className="py-20 px-6 text-center"
      style={{ borderTop: '1px solid var(--landing-border)' }}
    >
      <div className="max-w-4xl mx-auto">
        <p className="font-heading text-2xl mb-3" style={{ color: 'var(--landing-text)' }}>
          <span>TIBU</span>
          <span style={{ color: 'var(--landing-accent)' }}>AI</span>
        </p>
        <p
          className="font-body text-sm mb-6"
          style={{ color: 'var(--landing-text-secondary)', fontWeight: 300 }}
        >
          El análisis que usan los pros, para todos.
        </p>
        <a
          href="https://tibu-ai.vercel.app"
          className="font-data text-xs transition-colors hover:opacity-70"
          style={{ color: 'var(--landing-text-secondary)' }}
          aria-label="Ir a TibuAI"
        >
          tibu-ai.vercel.app
        </a>
      </div>
    </footer>
  );
}
