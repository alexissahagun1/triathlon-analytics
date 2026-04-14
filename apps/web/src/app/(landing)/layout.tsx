import './landing.css';
import GSAPProvider from '@/providers/GSAPProvider';
import LenisProvider from '@/providers/LenisProvider';

export const metadata = {
  title: 'TibuAI — El análisis que usan los pros, para todos',
  description:
    '16 modelos de fisiología deportiva. Explicados en tu idioma. Potencia, durabilidad, VLamax y más.',
};

export default function LandingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="landing-body">
      <GSAPProvider>
        <LenisProvider>{children}</LenisProvider>
      </GSAPProvider>
    </div>
  );
}
