import nodemailer from 'nodemailer';

let cachedTransporter = null;
let cachedKey = '';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getSiteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL || 'https://sasta-bazar-xi.vercel.app').replace(/\/+$/, '');
}

export function getMailTransporter() {
  const smtpHost = String(process.env.SMTP_HOST || '').trim();
  const smtpUser = String(process.env.SMTP_USER || '').trim();
  const smtpPass = String(process.env.SMTP_PASS || '').trim();

  if (smtpHost && smtpUser && smtpPass) {
    const port = Number(process.env.SMTP_PORT || 587);
    const key = `smtp:${smtpHost}:${port}:${smtpUser}`;
    if (!cachedTransporter || cachedKey !== key) {
      cachedTransporter = nodemailer.createTransport({
        host: smtpHost,
        port,
        secure: port === 465,
        auth: { user: smtpUser, pass: smtpPass }
      });
      cachedKey = key;
    }
    return { transporter: cachedTransporter, defaultFrom: `SASTA BAZAAR <${smtpUser}>` };
  }

  return { transporter: null, defaultFrom: 'SASTA BAZAAR <orders@sastabazaarclothing.com>' };
}

export function buildOrderTrackingLinks(orderRef, trackingToken, siteUrl = getSiteUrl()) {
  const tokenQuery = `token=${encodeURIComponent(trackingToken || '')}`;
  return {
    tracking: `${siteUrl.replace(/\/+$/, '')}/track-order?id=${encodeURIComponent(orderRef)}&${tokenQuery}`,
    invoice: `${siteUrl.replace(/\/+$/, '')}/api/orders/${encodeURIComponent(orderRef)}/invoice?${tokenQuery}`
  };
}

export async function sendEmail({ to, subject, html, mailTransporter }) {
  const { transporter: configuredTransporter, defaultFrom } = getMailTransporter();
  const transporter = mailTransporter || configuredTransporter;
  const from = process.env.EMAIL_FROM || defaultFrom;
  if (!transporter || !to) {
    console.info(`[email:skipped] to=${to || 'none'} subject="${subject}" (configure Gmail SMTP or another SMTP provider to enable email)`);
    return { sent: false, skipped: true };
  }

  try {
    const info = await transporter.sendMail({
      from,
      to: Array.isArray(to) ? to.join(', ') : to,
      subject,
      html
    });
    return { sent: true, messageId: info.messageId };
  } catch (error) {
    console.error('[email:error]', error.message);
    return { sent: false, error: error.message };
  }
}

export async function sendOrderConfirmationEmail({ orderRef, customerName, customerEmail, total, paymentMethod = 'Stripe', trackingToken }) {
  const { tracking: trackUrl, invoice: invoiceUrl } = buildOrderTrackingLinks(orderRef, trackingToken);
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#FFFDF5;border:1px solid #EDE3B8;border-radius:12px;color:#1F1F1F;">
      <p style="font-size:11px;font-weight:700;letter-spacing:2px;color:#C69214;text-transform:uppercase;margin:0 0 8px;">SASTA BAZAAR - Everyday Luxury</p>
      <h1 style="font-size:22px;margin:0 0 12px;">Order Confirmed: ${escapeHtml(orderRef)}</h1>
      <p style="font-size:14px;line-height:1.6;color:#555555;">Hi ${escapeHtml(customerName || 'Customer')},</p>
      <p style="font-size:14px;line-height:1.6;color:#555555;">Thank you for shopping with Sasta Bazaar! Your order <strong>${escapeHtml(orderRef)}</strong> (${escapeHtml(paymentMethod)}) for <strong>£${Number(total || 0).toFixed(2)}</strong> is confirmed and now being prepared.</p>
      <p style="margin:20px 0;">
        <a href="${escapeHtml(trackUrl)}" style="display:inline-block;background:#F2C94C;color:#1F1F1F;font-weight:700;font-size:13px;padding:12px 22px;border-radius:999px;text-decoration:none;margin-right:8px;">Track Your Order</a>
        <a href="${escapeHtml(invoiceUrl)}" style="display:inline-block;background:#0F1E36;color:#FFFFFF;font-weight:700;font-size:13px;padding:12px 22px;border-radius:999px;text-decoration:none;">Download Invoice</a>
      </p>
      <p style="font-size:12px;color:#888888;margin:0;">Questions? Reply to this email or contact support@sastabazaarclothing.com.</p>
    </div>
  `;
  return sendEmail({
    to: customerEmail,
    subject: `Order Confirmed (${orderRef}) — SASTA BAZAAR`,
    html
  });
}

export async function sendAdminNewOrderAlert({
  orderRef,
  customerName,
  customerEmail,
  customerPhone = '',
  shippingAddress = '',
  shippingCity = '',
  shippingPostcode = '',
  subtotal = null,
  discount = 0,
  shipping = 0,
  total = 0,
  paymentMethod = 'Stripe',
  trackingToken = '',
  createdAt = null,
  items = []
}) {
  const adminTo = process.env.ORDER_ALERT_EMAIL || process.env.ADMIN_EMAIL;
  if (!adminTo) return { sent: false, skipped: true };

  const { invoice: invoiceUrl } = buildOrderTrackingLinks(orderRef, trackingToken);
  const orderDate = createdAt
    ? new Date(createdAt).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : new Date().toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const totalNum = Number(total || 0);
  const discountNum = Number(discount || 0);
  const shippingNum = Number(shipping || 0);
  const subtotalNum = subtotal != null
    ? Number(subtotal)
    : items.reduce((sum, item) => sum + Number(item.unitPrice ?? item.price ?? 0) * Number(item.quantity || 1), 0) || totalNum;

  const addressParts = [shippingAddress, shippingCity, shippingPostcode].map((v) => String(v || '').trim()).filter(Boolean);
  const itemsRowsHtml = items.length > 0
    ? items.map((item, idx) => {
        const qty = Number(item.quantity || 1);
        const unitPrice = Number(item.unitPrice ?? item.price ?? 0);
        const lineTotal = Number(item.lineTotal ?? unitPrice * qty);
        const meta = [item.size, item.color, item.variantTitle].filter(Boolean).join(' / ');
        return `
          <tr>
            <td style="padding:10px 8px;border:1px solid #EDE3B8;font-size:12px;color:#555555;">${idx + 1}</td>
            <td style="padding:10px 8px;border:1px solid #EDE3B8;font-size:12px;color:#1F1F1F;">
              <strong>${escapeHtml(item.title || item.productTitle || 'Item')}</strong>
              ${meta ? `<div style="font-size:11px;color:#777777;margin-top:2px;">${escapeHtml(meta)}</div>` : ''}
            </td>
            <td style="padding:10px 8px;border:1px solid #EDE3B8;font-size:12px;text-align:right;white-space:nowrap;">${qty}</td>
            <td style="padding:10px 8px;border:1px solid #EDE3B8;font-size:12px;text-align:right;white-space:nowrap;">£${unitPrice.toFixed(2)}</td>
            <td style="padding:10px 8px;border:1px solid #EDE3B8;font-size:12px;text-align:right;white-space:nowrap;"><strong>£${lineTotal.toFixed(2)}</strong></td>
          </tr>
        `;
      }).join('')
    : `
      <tr>
        <td colspan="5" style="padding:12px 8px;border:1px solid #EDE3B8;font-size:12px;color:#666666;text-align:center;">
          Order item details available on the full invoice.
        </td>
      </tr>
    `;

  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;max-width:680px;margin:0 auto;padding:24px;background:#FFFDF5;border:1px solid #EDE3B8;border-radius:12px;color:#1F1F1F;">
      <div style="border-bottom:2px solid #0F1E36;padding-bottom:14px;margin-bottom:18px;">
        <p style="font-size:11px;font-weight:700;letter-spacing:2px;color:#C69214;text-transform:uppercase;margin:0 0 6px;">SASTA BAZAAR &bull; NEW ORDER INVOICE</p>
        <h1 style="font-size:20px;margin:0;color:#0F1E36;">Order ${escapeHtml(orderRef)} &mdash; £${totalNum.toFixed(2)}</h1>
        <p style="font-size:12px;color:#666666;margin:4px 0 0;">Invoice No: <strong>INV-${escapeHtml(orderRef)}</strong> &bull; Placed: ${escapeHtml(orderDate)} &bull; Paid via <strong>${escapeHtml(paymentMethod)}</strong></p>
      </div>

      <div style="background:#FFFFFF;border:1px solid #EDE3B8;border-radius:8px;padding:14px;margin-bottom:18px;font-size:13px;line-height:1.6;">
        <p style="margin:0 0 6px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:#0F1E36;">Customer Details</p>
        <div><strong>Name:</strong> ${escapeHtml(customerName || 'Customer')}</div>
        <div><strong>Email:</strong> ${escapeHtml(customerEmail || 'N/A')}</div>
        <div><strong>Phone:</strong> ${escapeHtml(customerPhone || 'N/A')}</div>
        ${addressParts.length ? `<div><strong>Address:</strong> ${escapeHtml(addressParts.join(', '))}</div>` : ''}
      </div>

      <table style="width:100%;border-collapse:collapse;background:#FFFFFF;">
        <thead>
          <tr>
            <th style="background:#FFF8DC;color:#1F1F1F;text-align:left;padding:10px 8px;border:1px solid #EDE3B8;font-size:11px;text-transform:uppercase;">#</th>
            <th style="background:#FFF8DC;color:#1F1F1F;text-align:left;padding:10px 8px;border:1px solid #EDE3B8;font-size:11px;text-transform:uppercase;">Item</th>
            <th style="background:#FFF8DC;color:#1F1F1F;text-align:right;padding:10px 8px;border:1px solid #EDE3B8;font-size:11px;text-transform:uppercase;">Qty</th>
            <th style="background:#FFF8DC;color:#1F1F1F;text-align:right;padding:10px 8px;border:1px solid #EDE3B8;font-size:11px;text-transform:uppercase;">Unit</th>
            <th style="background:#FFF8DC;color:#1F1F1F;text-align:right;padding:10px 8px;border:1px solid #EDE3B8;font-size:11px;text-transform:uppercase;">Total</th>
          </tr>
        </thead>
        <tbody>
          ${itemsRowsHtml}
        </tbody>
      </table>

      <table style="width:280px;margin:16px 0 0 auto;border-collapse:collapse;background:#FFFFFF;font-size:12px;">
        <tr>
          <td style="padding:7px 10px;border:1px solid #EDE3B8;">Subtotal</td>
          <td style="padding:7px 10px;border:1px solid #EDE3B8;text-align:right;">£${subtotalNum.toFixed(2)}</td>
        </tr>
        ${discountNum > 0 ? `
        <tr>
          <td style="padding:7px 10px;border:1px solid #EDE3B8;color:#047857;">Discount</td>
          <td style="padding:7px 10px;border:1px solid #EDE3B8;text-align:right;color:#047857;">-£${discountNum.toFixed(2)}</td>
        </tr>` : ''}
        <tr>
          <td style="padding:7px 10px;border:1px solid #EDE3B8;">Delivery</td>
          <td style="padding:7px 10px;border:1px solid #EDE3B8;text-align:right;">${shippingNum === 0 ? 'FREE' : `£${shippingNum.toFixed(2)}`}</td>
        </tr>
        <tr>
          <td style="padding:9px 10px;border:1px solid #0F1E36;background:#0F1E36;color:#FFFFFF;font-weight:700;font-size:13px;">Grand Total</td>
          <td style="padding:9px 10px;border:1px solid #0F1E36;background:#0F1E36;color:#FFFFFF;font-weight:700;font-size:13px;text-align:right;">£${totalNum.toFixed(2)}</td>
        </tr>
      </table>

      <p style="margin:20px 0 0;">
        <a href="${escapeHtml(invoiceUrl)}" style="display:inline-block;background:#F2C94C;color:#1F1F1F;font-weight:700;font-size:13px;padding:11px 22px;border-radius:999px;text-decoration:none;">View / Print Full Invoice</a>
      </p>
    </div>
  `;

  return sendEmail({
    to: adminTo,
    subject: `New Order ${orderRef} (£${totalNum.toFixed(2)} • ${paymentMethod})`,
    html
  });
}

export async function sendLatePaymentRefundNotice({ orderRef, customerName, customerEmail, total }) {
  const adminTo = process.env.ORDER_ALERT_EMAIL || process.env.ADMIN_EMAIL;
  const amount = Number(total || 0).toFixed(2);
  const safeOrderRef = escapeHtml(orderRef);
  const customerHtml = `<p>Hello ${escapeHtml(customerName || 'Customer')},</p><p>Payment for cancelled order <strong>${safeOrderRef}</strong> arrived after the order was closed. We have automatically issued a full refund of GBP ${amount} to your original payment method. Your bank may take several working days to show it.</p>`;
  const adminHtml = `<p>A late payment for cancelled order <strong>${safeOrderRef}</strong> was automatically refunded in full.</p><p>Customer: ${escapeHtml(customerEmail)}; amount: GBP ${amount}.</p>`;
  return Promise.allSettled([
    sendEmail({ to: customerEmail, subject: `Refund issued for cancelled order ${orderRef}`, html: customerHtml }),
    sendEmail({ to: adminTo, subject: `Late payment refunded: ${orderRef}`, html: adminHtml })
  ]);
}

const STATUS_COPY = {
  Processing: {
    headline: 'Your Order is Being Prepared',
    body: 'We have started preparing your garments for dispatch. You will receive another update with tracking details once your parcel leaves our facility.'
  },
  Dispatched: {
    headline: 'Your Order Has Been Dispatched!',
    body: 'Great news! Your parcel has been handed over to our courier partner and is on its way to you.'
  },
  Shipped: {
    headline: 'Your Order Has Been Shipped!',
    body: 'Great news! Your parcel is on the way. You can follow its journey using the tracking link below.'
  },
  Delivered: {
    headline: 'Your Order Has Been Delivered',
    body: 'Your Sasta Bazaar parcel has been marked as delivered. We hope you love your new outfit!'
  },
  Cancelled: {
    headline: 'Order Cancelled',
    body: 'Your order has been cancelled. If a payment was captured, our team will process any eligible refund shortly.'
  }
};

export async function sendOrderStatusUpdateEmail({ orderRef, customerName, customerEmail, orderStatus, trackingNumber, courier, trackingToken }) {
  const { tracking: trackUrl, invoice: invoiceUrl } = buildOrderTrackingLinks(orderRef, trackingToken);
  const copy = STATUS_COPY[orderStatus] || {
    headline: `Order Update: ${orderStatus}`,
    body: `Your order status has been updated to ${orderStatus}.`
  };
  return sendEmail({
    to: customerEmail,
    subject: `Order ${orderStatus}: ${orderRef} — SASTA BAZAAR`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#FFFDF5;border:1px solid #EDE3B8;border-radius:12px;color:#1F1F1F;">
        <p style="font-size:11px;font-weight:700;letter-spacing:2px;color:#C69214;text-transform:uppercase;margin:0 0 8px;">SASTA BAZAAR - Everyday Luxury</p>
        <h1 style="font-size:20px;margin:0 0 12px;">${escapeHtml(copy.headline)}</h1>
        <p style="font-size:14px;color:#555555;">Hi ${escapeHtml(customerName || 'Customer')},</p>
        <p style="font-size:14px;color:#555555;line-height:1.6;">
          Your order <strong>${escapeHtml(orderRef)}</strong> status is now <strong>${escapeHtml(orderStatus)}</strong>.
        </p>
        <p style="font-size:14px;color:#555555;line-height:1.6;">${escapeHtml(copy.body)}</p>
        ${courier ? `<p style="font-size:14px;color:#555555;">Courier: <strong>${escapeHtml(courier)}</strong></p>` : ''}
        ${trackingNumber ? `<p style="font-size:14px;color:#555555;">Tracking Number: <strong>${escapeHtml(trackingNumber)}</strong></p>` : ''}
        <p style="margin:20px 0;">
          <a href="${escapeHtml(trackUrl)}" style="display:inline-block;background:#0F1E36;color:#FFFFFF;font-weight:700;font-size:13px;padding:12px 22px;border-radius:999px;text-decoration:none;margin-right:8px;">Track Order</a>
          <a href="${escapeHtml(invoiceUrl)}" style="display:inline-block;background:#F2C94C;color:#1F1F1F;font-weight:700;font-size:13px;padding:12px 22px;border-radius:999px;text-decoration:none;">View Invoice</a>
        </p>
      </div>
    `
  });
}

export async function sendOrderDispatchedEmail(params) {
  return sendOrderStatusUpdateEmail(params);
}

export async function sendPasswordResetEmail({ name, email, resetUrl }) {
  return sendEmail({
    to: email,
    subject: 'Reset Your Password — SASTA BAZAAR',
    html: `
      <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#FFFDF5;border:1px solid #EDE3B8;border-radius:12px;color:#1F1F1F;">
        <p style="font-size:11px;font-weight:700;letter-spacing:2px;color:#C69214;text-transform:uppercase;margin:0 0 8px;">SASTA BAZAAR - Everyday Luxury</p>
        <h1 style="font-size:20px;margin:0 0 12px;">Password Reset Request</h1>
        <p style="font-size:14px;line-height:1.6;color:#555555;">Hi ${escapeHtml(name || 'Customer')},</p>
        <p style="font-size:14px;line-height:1.6;color:#555555;">We received a request to reset your password. Click the button below within 15 minutes to choose a new password:</p>
        <p style="margin:20px 0;">
          <a href="${escapeHtml(resetUrl)}" style="display:inline-block;background:#F2C94C;color:#1F1F1F;font-weight:700;font-size:13px;padding:12px 22px;border-radius:999px;text-decoration:none;">Reset Password</a>
        </p>
        <p style="font-size:12px;color:#888888;margin:0;">If you did not request this, you can safely ignore this email.</p>
      </div>
    `
  });
}

export async function sendVerificationEmail({ name, email, verifyUrl }) {
  return sendEmail({
    to: email,
    subject: 'Verify Your Email — SASTA BAZAAR',
    html: `
      <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#FFFDF5;border:1px solid #EDE3B8;border-radius:12px;color:#1F1F1F;">
        <p style="font-size:11px;font-weight:700;letter-spacing:2px;color:#C69214;text-transform:uppercase;margin:0 0 8px;">SASTA BAZAAR - Everyday Luxury</p>
        <h1 style="font-size:20px;margin:0 0 12px;">Welcome to Sasta Bazaar!</h1>
        <p style="font-size:14px;line-height:1.6;color:#555555;">Hi ${escapeHtml(name || 'Customer')},</p>
        <p style="font-size:14px;line-height:1.6;color:#555555;">Please verify your email address to complete your account setup:</p>
        <p style="margin:20px 0;">
          <a href="${escapeHtml(verifyUrl)}" style="display:inline-block;background:#0F1E36;color:#FFFFFF;font-weight:700;font-size:13px;padding:12px 22px;border-radius:999px;text-decoration:none;">Verify Email Address</a>
        </p>
        <p style="font-size:12px;color:#888888;margin:0;">This link expires in 24 hours.</p>
      </div>
    `
  });
}

export async function sendLoginOtpEmail({ name, email, code }) {
  return sendEmail({
    to: email,
    subject: 'Your Sasta Bazaar sign-in code',
    html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#FFFDF5;border:1px solid #EDE3B8;border-radius:12px;color:#1F1F1F;"><p style="font-size:11px;font-weight:700;letter-spacing:2px;color:#C69214;text-transform:uppercase;margin:0 0 8px;">SASTA BAZAAR</p><h1 style="font-size:20px;margin:0 0 12px;">Your sign-in code</h1><p>Hi ${escapeHtml(name || 'Customer')}, enter this code to finish signing in:</p><p style="font-size:28px;font-weight:700;letter-spacing:8px;padding:16px;background:#fff;text-align:center;border-radius:8px;">${escapeHtml(code)}</p><p style="font-size:12px;color:#777;">This code expires in 10 minutes. If you did not try to sign in, you can ignore this email.</p></div>`
  });
}

export async function sendNewsletterVerificationEmail({ email, verifyUrl }) {
  return sendEmail({
    to: email,
    subject: 'Confirm your Sasta Bazaar subscription',
    html: `
      <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#FFFDF5;border:1px solid #EDE3B8;border-radius:12px;color:#1F1F1F;">
        <p style="font-size:11px;font-weight:700;letter-spacing:2px;color:#C69214;text-transform:uppercase;margin:0 0 8px;">SASTA BAZAAR - Everyday Luxury</p>
        <h1 style="font-size:20px;margin:0 0 12px;">Confirm your subscription</h1>
        <p style="font-size:14px;line-height:1.6;color:#555555;">Confirm your email to receive store news and your unique 10% discount code.</p>
        <p style="margin:20px 0;"><a href="${escapeHtml(verifyUrl)}" style="display:inline-block;background:#0F1E36;color:#FFFFFF;font-weight:700;font-size:13px;padding:12px 22px;border-radius:999px;text-decoration:none;">Confirm Subscription</a></p>
        <p style="font-size:12px;color:#888888;margin:0;">This link expires in 24 hours. If you did not request this, you can ignore the email.</p>
      </div>
    `
  });
}
