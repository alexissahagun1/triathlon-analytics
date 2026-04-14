import ClientProviders from '../providers';
import { createServer } from '@/lib/supabase/server';
import EmailVerificationBanner from '@/components/auth/EmailVerificationBanner';

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createServer();
  const { data: { user } } = await supabase.auth.getUser();

  let showBanner = false;
  let userEmail = '';
  let userName: string | undefined;

  if (user) {
    const { data: athlete } = await supabase
      .from('athletes')
      .select('email_confirmed_at, email')
      .eq('auth_id', user.id)
      .single();

    if (athlete && !athlete.email_confirmed_at) {
      showBanner = true;
      userEmail = athlete.email ?? user.email ?? '';
    }

    userName = user.user_metadata?.full_name ?? user.email?.split('@')[0] ?? undefined;
  }

  return (
    <>
      {showBanner && <EmailVerificationBanner email={userEmail} />}
      <ClientProviders userName={userName}>{children}</ClientProviders>
    </>
  );
}
