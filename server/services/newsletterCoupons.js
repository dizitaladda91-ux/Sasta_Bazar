import crypto from 'node:crypto';

export async function issueSubscriberCoupon(client, email) {
  const normalizedEmail = String(email).trim().toLowerCase();
  const subscriber = await client.query(
    `SELECT id, coupon_id, coupon_code, verified_at FROM subscribers
     WHERE LOWER(email)=LOWER($1) FOR UPDATE`,
    [normalizedEmail]
  );
  const row = subscriber.rows[0];
  if (!row || !row.verified_at) return null;
  if (row.coupon_id && row.coupon_code) return row.coupon_code;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const code = `SB10-${crypto.randomBytes(8).toString('hex').toUpperCase()}`;
    const coupon = await client.query(
      `INSERT INTO coupons
         (code, discount_type, discount_value, max_redemptions, restricted_email, starts_at, expires_at, is_active)
       VALUES ($1,'percent',10,1,$2,NOW(),NOW() + INTERVAL '14 days',TRUE)
       ON CONFLICT (code) DO NOTHING RETURNING id`,
      [code, normalizedEmail]
    );
    if (!coupon.rowCount) continue;
    await client.query(
      'UPDATE subscribers SET coupon_id=$2,coupon_code=$3 WHERE id=$1',
      [row.id, coupon.rows[0].id, code]
    );
    return code;
  }
  throw new Error('Could not issue a unique subscriber coupon.');
}
