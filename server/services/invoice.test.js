import test from 'node:test';
import assert from 'node:assert/strict';
import { renderOrderInvoiceHtml } from './invoice.js';

test('renderOrderInvoiceHtml generates a UK invoice for paid card orders without VAT registration', () => {
  process.env.STORE_VAT_ENABLED = 'false';
  process.env.STORE_VAT_RATE = '20';
  process.env.STORE_VAT_NUMBER = 'GB123456789';
  const html = renderOrderInvoiceHtml({
    orderId: 'SB-TEST123',
    createdAt: '2026-11-26T10:00:00.000Z',
    currency: '£',
    paymentMethod: 'Stripe',
    paymentStatus: 'Paid',
    orderStatus: 'Processing',
    courier: 'Royal Mail Tracked 48',
    subtotal: 50,
    discount: 5,
    shipping: 0,
    total: 45,
    customer: {
      name: 'Ayesha <script>',
      email: 'ayesha@example.com',
      phone: '07700900000',
      address: '10 Downing St',
      city: 'London',
      postcode: 'SW1A 2AA'
    },
    items: [
      { title: 'Silk Lehenga', size: 'M', color: 'Gold', quantity: 1, price: 50 }
    ]
  });

  assert.ok(html.includes('INV-SB-TEST123'));
  assert.ok(html.includes('<h1>Invoice</h1>'));
  assert.ok(html.includes('Stripe'));
  assert.ok(html.includes('Silk Lehenga'));
  assert.ok(html.includes('£45.00'));
  assert.ok(!html.includes('<script>'));
  assert.ok(!html.includes('GST'));
  assert.ok(!html.includes('VAT Number:'));
  assert.ok(html.includes('Included VAT (0%)'));
  delete process.env.STORE_VAT_ENABLED;
  delete process.env.STORE_VAT_RATE;
  delete process.env.STORE_VAT_NUMBER;
});

test('allocates order discount across VAT lines and reconciles invoice amounts', () => {
  process.env.STORE_VAT_ENABLED = 'true';
  process.env.STORE_VAT_RATE = '20';
  delete process.env.STORE_VAT_NUMBER;
  const html = renderOrderInvoiceHtml({
    orderId: 'SB-DISCOUNT', subtotal: 50, discount: 5, shipping: 3.99, total: 48.99,
    customer: { name: 'Buyer', email: 'buyer@example.com' },
    items: [
      { title: 'Item A', price: 30, quantity: 1 },
      { title: 'Item B', price: 10, quantity: 2 }
    ]
  });
  assert.ok(html.includes('22.50'));
  assert.ok(html.includes('15.00'));
  assert.ok(html.includes('Included VAT (20%)'));
  assert.ok(html.includes('7.50'));
  assert.ok(html.includes('Grand Total'));
  assert.ok(html.includes('48.99'));
  assert.ok(!html.includes('Royal Mail Tracked 48'));
  assert.ok(!html.includes('onclick='));
  delete process.env.STORE_VAT_ENABLED;
  delete process.env.STORE_VAT_RATE;
});
