import { NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import { getAuthContext, isAuthError, checkCsrf } from '@/lib/supabase/auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { checkoutSchema, safeError } from '@/lib/validation';

function getBaseUrl(request: Request): string {
  return request.headers.get('origin') ?? process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
}

export async function POST(request: Request) {
  const csrf = checkCsrf(request);
  if (csrf) return csrf;

  const auth = await getAuthContext();
  if (isAuthError(auth)) return auth;

  try {
    const body = await request.json();
    const { planId } = checkoutSchema.parse(body);

    const admin = createAdminClient();

    const { data: athlete } = await admin
      .from('athletes')
      .select('team_id')
      .eq('id', auth.athleteId)
      .single();

    if (!athlete?.team_id) {
      return NextResponse.json({ error: 'No team found' }, { status: 400 });
    }

    const { data: plan } = await admin
      .from('plans')
      .select('stripe_price_id')
      .eq('id', planId)
      .single();

    if (!plan?.stripe_price_id) {
      return NextResponse.json({ error: 'Plan not configured for billing' }, { status: 400 });
    }

    const { data: team } = await admin
      .from('teams')
      .select('id, name, stripe_customer_id')
      .eq('id', athlete.team_id)
      .single();

    let customerId = team?.stripe_customer_id;

    if (!customerId) {
      const customer = await stripe.customers.create({
        email: auth.user.email ?? undefined,
        name: team?.name ?? undefined,
        metadata: { team_id: athlete.team_id },
      });
      customerId = customer.id;

      await admin
        .from('teams')
        .update({ stripe_customer_id: customerId })
        .eq('id', athlete.team_id);
    }

    const baseUrl = getBaseUrl(request);

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: 'subscription',
      currency: 'mxn',
      line_items: [{ price: plan.stripe_price_id, quantity: 1 }],
      success_url: `${baseUrl}/settings?checkout=success`,
      cancel_url: `${baseUrl}/settings?checkout=cancel`,
      metadata: {
        team_id: athlete.team_id,
        plan_id: planId,
      },
    });

    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error('Checkout error:', err);
    return NextResponse.json({ error: safeError(err) }, { status: 400 });
  }
}
