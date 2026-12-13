import test from 'node:test';
import assert from 'node:assert/strict';
import { issueSubscriberCoupon } from './newsletterCoupons.js';

test('issues one random single-use coupon only to a verified email', async () => {
  const calls = [];
  const client = {
    async query(sql, values) {
      calls.push({ sql, values });
      if (sql.includes('SELECT id, coupon_id')) {
        return { rows: [{ id: 7, coupon_id: null, coupon_code: '', verified_at: new Date() }] };
      }
      if (sql.includes('INSERT INTO coupons')) return { rowCount: 1, rows: [{ id: 19 }] };
      if (sql.includes('UPDATE subscribers')) return { rowCount: 1, rows: [] };
      throw new Error('Unexpected query');
    }
  };

  const code = await issueSubscriberCoupon(client, ' ShopPer@Example.com ');
  assert.match(code, /^SB10-[A-F0-9]{16}$/);
  const insert = calls.find((call) => call.sql.includes('INSERT INTO coupons'));
  assert.equal(insert.values[0], code);
  assert.equal(insert.values[1], 'shopper@example.com');
  assert.match(insert.sql, /VALUES \(\$1,'percent',10,1,\$2/);
  assert.match(insert.sql, /INTERVAL '14 days'/);
});

test('does not issue a coupon before email verification', async () => {
  const client = {
    async query() { return { rows: [{ id: 7, coupon_id: null, coupon_code: '', verified_at: null }] }; }
  };
  assert.equal(await issueSubscriberCoupon(client, 'shopper@example.com'), null);
});
