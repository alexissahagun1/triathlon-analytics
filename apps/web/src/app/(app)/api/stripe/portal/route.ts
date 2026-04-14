import { NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import { getAuthContext, isAuthError, checkCsrf } from '@/lib/supabase/auth';
import { createAdminClient } from '@/lib/supabase/admin';

function getBaseUrl(request: Request): string {
  return request.headers.get('origin') ?? process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
}

export async function POST(request: Request) {
  const csrf = checkCsrf(request);
  if (csrf) return csrf;

  const auth = await getAuthContext();
  if (isAuthError(auth)) return auth;

  try {
    const admin = createAdminClient();

    const { data: athlete } = await admin
      .from('athletes')
      .select('team_id')
      .eq('id', auth.athleteId)
      .single();

    if (!athlete?.team_id) {
      return NextResponse.json({ error: 'No team found' }, { status: 400 });
    }

    const { data: team } = await admin
      .from('teams')
      .select('stripe_customer_id')
      .eq('id', athlete.team_id)
      .single();

    if (!team?.stripe_customer_id) {
      return NextResponse.json({ error: 'No subscription found' }, { status: 404 });
    }

    const session = await stripe.billingPortal.sessions.create({
      customer: team.stripe_customer_id,
      return_url: `${getBaseUrl(request)}/settings`,
    });

    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error('Portal error:', err);
    return NextResponse.json({ error: 'Failed to create portal session' }, { status: 500 });
  }
}
