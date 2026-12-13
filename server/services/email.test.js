import test from 'node:test';
import assert from 'node:assert/strict';
import { sendEmail, sendOrderConfirmationEmail } from './email.js';

test('sends email through Resend API when configured', async () => {
  process.env.RESEND_API_KEY = 'test-resend-key';
  process.env.EMAIL_FROM = 'Store <verified@example.com>';
  const originalFetch = globalThis.fetch;
  let request;
  globalThis.fetch = async (url, options) => {
    request = { url, options };
    return { ok: true, json: async () => ({ id: 'email_test_123' }) };
  };
  try {
    const result = await sendEmail({ to: 'buyer@example.com', subject: 'Order update', html: '<p>Sent</p>' });
    assert.deepEqual(result, { sent: true, messageId: 'email_test_123' });
    assert.equal(request.url, 'https://api.resend.com/emails');
    assert.equal(request.options.headers.Authorization, 'Bearer test-resend-key');
    assert.deepEqual(JSON.parse(request.options.body).to, ['buyer@example.com']);
  } finally {
    globalThis.fetch = originalFetch;
    delete process.env.RESEND_API_KEY;
    delete process.env.EMAIL_FROM;
  }
});

test('order confirmation links use the tracking token without exposing email in URLs', async () => {
  process.env.RESEND_API_KEY = 'test-resend-key';
  process.env.EMAIL_FROM = 'Store <verified@example.com>';
  process.env.NEXT_PUBLIC_SITE_URL = 'https://store.example';
  const originalFetch = globalThis.fetch;
  let body;
  globalThis.fetch = async (_url, options) => {
    body = JSON.parse(options.body);
    return { ok: true, json: async () => ({ id: 'email_test_tracking' }) };
  };
  try {
    await sendOrderConfirmationEmail({
      orderRef: 'SB-ABCD', customerName: 'Buyer', customerEmail: 'buyer@example.com',
      total: 20, trackingToken: 'x'.repeat(43)
    });
    assert.match(body.html, /\/track-order\?id=SB-ABCD&amp;token=/);
    assert.match(body.html, /\/invoice\?token=/);
    assert.doesNotMatch(body.html, /(?:track-order|invoice)\?[^" ]*email=/);
  } finally {
    globalThis.fetch = originalFetch;
    delete process.env.RESEND_API_KEY;
    delete process.env.EMAIL_FROM;
    delete process.env.NEXT_PUBLIC_SITE_URL;
  }
});
