import { NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe.js';
import { getAuthContext, isAuthError, checkCsrf } from '@/lib/supabase/auth.js';
import { createAdminClient } from '@/lib/supabase/admin.js';
import { z } from 'zod';

const checkoutSchema = z.object({
  planId: z.enum(['athlete', 'elite']),
});

export async function POST(request: Request) {
  const csrf = checkCsrf(request);
  if (csrf) return csrf;

  const auth = await getAuthContext();
  if (isAuthError(auth)) return auth;

  try {
    const body = await request.json();
    const { planId } = checkoutSchema.parse(body);

    const admin = createAdminClient();

    // Get athlete's team
    const { data: athlete } = await admin
      .from('athletes')
      .select('team_id')
      .eq('id', auth.athleteId)
      .single();

    if (!athlete?.team_id) {
      return NextResponse.json({ error: 'No team found' }, { status: 400 });
    }

    // Get plan's Stripe price
    const { data: plan } = await admin
      .from('plans')
      .select('stripe_price_id')
      .eq('id', planId)
      .single();

    if (!plan?.stripe_price_id) {
      return NextResponse.json({ error: 'Plan not configured for billing' }, { status: 400 });
    }

    // Get or create Stripe customer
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

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: 'subscription',
      currency: 'mxn',
      line_items: [{ price: plan.stripe_price_id, quantity: 1 }],
      success_url: `${request.headers.get('origin')}/settings?checkout=success`,
      cancel_url: `${request.headers.get('origin')}/settings?checkout=cancel`,
      metadata: {
        team_id: athlete.team_id,
        plan_id: planId,
      },
    });

    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error('Checkout error:', err);
    const message = err instanceof z.ZodError
      ? err.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', ')
      : 'Failed to create checkout session';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
