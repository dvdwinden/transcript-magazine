import Stripe from 'stripe';
import { countSale } from '../stock.mjs';

// Stripe calls this after each order. Paid orders lower the stock; orders
// paid later (bank transfers and the like) count when that payment arrives.
export async function POST(request) {
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  let event;
  try {
    event = await stripe.webhooks.constructEventAsync(
      await request.text(),
      request.headers.get('stripe-signature'),
      process.env.STRIPE_WEBHOOK_SECRET,
    );
  } catch (error) {
    console.error('Webhook signature check failed:', error.message);
    return new Response('Invalid signature', { status: 400 });
  }

  const session = event.data.object;
  const paid =
    (event.type === 'checkout.session.completed' && session.payment_status === 'paid') ||
    event.type === 'checkout.session.async_payment_succeeded';
  if (!paid) return new Response('Ignored', { status: 200 });

  try {
    await countSale(stripe, session.id);
    return new Response('Counted', { status: 200 });
  } catch (error) {
    // A 500 makes Stripe retry later; countSale skips orders already counted
    console.error('Counting sale failed:', session.id, error.message);
    return new Response('Retry', { status: 500 });
  }
}
