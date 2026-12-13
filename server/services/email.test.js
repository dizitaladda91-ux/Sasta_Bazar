import test from 'node:test';
import assert from 'node:assert/strict';
import { buildOrderTrackingLinks, getMailTransporter } from './email.js';

test('configures Gmail SMTP with the supplied account and app password', () => {
  process.env.SMTP_HOST = 'smtp.gmail.com';
  process.env.SMTP_PORT = '587';
  process.env.SMTP_USER = 'store@example.com';
  process.env.SMTP_PASS = 'app-password';
  process.env.EMAIL_FROM = '';
  const { transporter, defaultFrom } = getMailTransporter();
  assert.ok(transporter);
  assert.equal(defaultFrom, 'SASTA BAZAAR <store@example.com>');
  assert.equal(transporter.options.host, 'smtp.gmail.com');
  assert.equal(transporter.options.port, 587);
  assert.equal(transporter.options.auth.user, 'store@example.com');
  assert.equal(transporter.options.auth.pass, 'app-password');
  delete process.env.SMTP_HOST;
  delete process.env.SMTP_PORT;
  delete process.env.SMTP_USER;
  delete process.env.SMTP_PASS;
  delete process.env.EMAIL_FROM;
});

test('order confirmation links use tracking tokens without exposing emails in URLs', () => {
  const links = buildOrderTrackingLinks('SB-ABCD', 'x'.repeat(43), 'https://store.example/');
  assert.match(links.tracking, /^https:\/\/store\.example\/track-order\?id=SB-ABCD&token=/);
  assert.match(links.invoice, /^https:\/\/store\.example\/api\/orders\/SB-ABCD\/invoice\?token=/);
  assert.doesNotMatch(`${links.tracking} ${links.invoice}`, /email=/);
});
