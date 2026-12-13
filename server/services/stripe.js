import Stripe from 'stripe';

let stripeClient;

export function getStripe() {
  const secretKey = String(process.env.STRIPE_SECRET_KEY || '').trim();
  if (!secretKey) {
    throw Object.assign(new Error('Stripe payments are not configured.'), { status: 503 });
  }
  if (!stripeClient) stripeClient = new Stripe(secretKey);
  return stripeClient;
}
