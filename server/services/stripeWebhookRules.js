export function shouldMarkCheckoutSessionPaid(session) {
  return session?.payment_status === 'paid';
}
