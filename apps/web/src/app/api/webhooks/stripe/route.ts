import { NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import { createAdminClient } from '@/lib/supabase/admin';
import type Stripe from 'stripe';

function getSubscriptionPeriod(sub: Stripe.Subscription) {
  const item = sub.items?.data?.[0];
  return {
    start: item?.current_period_start
      ? new Date(item.current_period_start * 1000).toISOString()
      : null,
    end: item?.current_period_end
      ? new Date(item.current_period_end * 1000).toISOString()
      : null,
  };
}

export async function POST(request: Request) {
  const body = await request.text();
  const sig = request.headers.get('stripe-signature');

  if (!sig) {
    return NextResponse.json({ error: 'Missing signature' }, { status: 400 });
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET!,
    );
  } catch (err) {
    console.error('Webhook signature verification failed:', err);
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  const admin = createAdminClient();

  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object as Stripe.Checkout.Session;
      const teamId = session.metadata?.team_id;
      const planId = session.metadata?.plan_id;
      const subscriptionId = session.subscription as string;

      if (!teamId || !planId) break;

      const sub = await stripe.subscriptions.retrieve(subscriptionId);
      const period = getSubscriptionPeriod(sub);

      await admin.from('subscriptions').upsert({
        team_id: teamId,
        plan_id: planId,
        stripe_customer_id: session.customer as string,
        stripe_subscription_id: subscriptionId,
        status: sub.status,
        current_period_start: period.start,
        current_period_end: period.end,
        cancel_at_period_end: sub.cancel_at_period_end,
      }, {
        onConflict: 'stripe_subscription_id',
      });

      break;
    }

    case 'invoice.paid': {
      const invoice = event.data.object;
      const subscriptionId = ((invoice as unknown) as { subscription: string }).subscription;
      if (!subscriptionId) break;

      const sub = await stripe.subscriptions.retrieve(subscriptionId);
      const period = getSubscriptionPeriod(sub);

      await admin
        .from('subscriptions')
        .update({
          status: 'active',
          current_period_start: period.start,
          current_period_end: period.end,
          updated_at: new Date().toISOString(),
        })
        .eq('stripe_subscription_id', subscriptionId);

      break;
    }

    case 'invoice.payment_failed': {
      const invoice = event.data.object;
      const subscriptionId = ((invoice as unknown) as { subscription: string }).subscription;
      if (!subscriptionId) break;

      await admin
        .from('subscriptions')
        .update({
          status: 'past_due',
          updated_at: new Date().toISOString(),
        })
        .eq('stripe_subscription_id', subscriptionId);

      break;
    }

    case 'customer.subscription.updated': {
      const sub = event.data.object as Stripe.Subscription;
      const period = getSubscriptionPeriod(sub);

      await admin
        .from('subscriptions')
        .update({
          status: sub.status,
          cancel_at_period_end: sub.cancel_at_period_end,
          current_period_end: period.end,
          updated_at: new Date().toISOString(),
        })
        .eq('stripe_subscription_id', sub.id);

      break;
    }

    case 'customer.subscription.deleted': {
      const sub = event.data.object as Stripe.Subscription;

      await admin
        .from('subscriptions')
        .update({
          status: 'canceled',
          updated_at: new Date().toISOString(),
        })
        .eq('stripe_subscription_id', sub.id);

      break;
    }
  }

  return NextResponse.json({ received: true });
}
