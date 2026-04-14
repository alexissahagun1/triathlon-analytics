import { NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe.js';
import { getAuthContext, isAuthError, checkCsrf } from '@/lib/supabase/auth.js';
import { createAdminClient } from '@/lib/supabase/admin.js';

export async function POST(request: Request) {
  const csrf = checkCsrf(request);
  if (csrf) return csrf;

  const auth = await getAuthContext();
  if (isAuthError(auth)) return auth;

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
    return_url: `${request.headers.get('origin')}/settings`,
  });

  return NextResponse.json({ url: session.url });
}
