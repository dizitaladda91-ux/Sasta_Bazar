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

function getMailTransporter() {
  const gmailUser = String(process.env.GMAIL_USER || '').trim();
  const gmailPass = String(process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');
  const smtpHost = String(process.env.SMTP_HOST || '').trim();
  const smtpUser = String(process.env.SMTP_USER || gmailUser).trim();
  const smtpPass = String(process.env.SMTP_PASS || gmailPass).trim();

  if (gmailUser && gmailPass) {
    const key = `gmail:${gmailUser}:${gmailPass.length}`;
    if (!cachedTransporter || cachedKey !== key) {
      cachedTransporter = nodemailer.createTransport({
        service: 'gmail',
        auth: { user: gmailUser, pass: gmailPass }
      });
      cachedKey = key;
    }
    return { transporter: cachedTransporter, defaultFrom: `SASTA BAZAAR <${gmailUser}>` };
  }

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

export async function sendEmail({ to, subject, html }) {
  const resendApiKey = String(process.env.RESEND_API_KEY || '').trim();
  if (resendApiKey && to) {
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM || 'SASTA BAZAAR <orders@sastabazaarclothing.com>',
          to: Array.isArray(to) ? to : [to],
          subject,
          html
        }),
        signal: AbortSignal.timeout(8000)
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || `Resend returned HTTP ${response.status}`);
      return { sent: true, messageId: result.id };
    } catch (error) {
      console.error('[email:error] Resend delivery failed:', error.message);
      return { sent: false, error: error.message };
    }
  }
  const { transporter, defaultFrom } = getMailTransporter();
  const from = process.env.EMAIL_FROM || defaultFrom;
  if (!transporter || !to) {
    console.info(`[email:skipped] to=${to || 'none'} subject="${subject}" (set GMAIL_USER and GMAIL_APP_PASSWORD to enable live emails)`);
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
  const siteUrl = getSiteUrl();
  const tokenQuery = `token=${encodeURIComponent(trackingToken || '')}`;
  const trackUrl = `${siteUrl}/track-order?id=${encodeURIComponent(orderRef)}&${tokenQuery}`;
  const invoiceUrl = `${siteUrl}/api/orders/${encodeURIComponent(orderRef)}/invoice?${tokenQuery}`;
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#FFFDF5;border:1px solid #EDE3B8;border-radius:12px;color:#1F1F1F;">
      <p style="font-size:11px;font-weight:700;letter-spacing:2px;color:#C69214;text-transform:uppercase;margin:0 0 8px;">SASTA BAZAAR - Everyday Luxury</p>
      <h1 style="font-size:22px;margin:0 0 12px;">Order Confirmed: ${escapeHtml(orderRef)}</h1>
      <p style="font-size:14px;line-height:1.6;color:#555555;">Hi ${escapeHtml(customerName || 'Customer')},</p>
      <p style="font-size:14px;line-height:1.6;color:#555555;">Thank you for shopping with Sasta Bazaar! Your order <strong>${escapeHtml(orderRef)}</strong> (${escapeHtml(paymentMethod)}) for <strong>£${Number(total || 0).toFixed(2)}</strong> is confirmed and now being prepared.</p>
      <p style="margin:20px 0;">
        <a href="${escapeHtml(trackUrl)}" style="display:inline-block;background:#F2C94C;color:#1F1F1F;font-weight:700;font-size:13px;padding:12px 22px;border-radius:999px;text-decoration:none;margin-right:8px;">Track Your Order</a>
        <a href="${escapeHtml(invoiceUrl)}" style="display:inline-block;background:#0F1E36;color:#FFFFFF;font-weight:700;font-size:13px;padding:12px 22px;border-radius:999px;text-decoration:none;">Download Tax Invoice</a>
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

export async function sendAdminNewOrderAlert({ orderRef, customerName, customerEmail, total, paymentMethod = 'Stripe' }) {
  const adminTo = process.env.ORDER_ALERT_EMAIL || process.env.ADMIN_EMAIL;
  if (!adminTo) return { sent: false, skipped: true };
  return sendEmail({
    to: adminTo,
    subject: `New Order ${orderRef} (£${Number(total || 0).toFixed(2)} • ${paymentMethod})`,
    html: `<p>New order <strong>${escapeHtml(orderRef)}</strong> placed by ${escapeHtml(customerName)} (${escapeHtml(customerEmail)}). Total: <strong>£${Number(total || 0).toFixed(2)}</strong> via ${escapeHtml(paymentMethod)}.</p>`
  });
}

export async function sendOrderDispatchedEmail({ orderRef, customerName, customerEmail, orderStatus, trackingNumber, courier, trackingToken }) {
  const trackUrl = `${getSiteUrl()}/track-order?id=${encodeURIComponent(orderRef)}&token=${encodeURIComponent(trackingToken || '')}`;
  return sendEmail({
    to: customerEmail,
    subject: `Order ${orderStatus}: ${orderRef} — SASTA BAZAAR`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#FFFDF5;border:1px solid #EDE3B8;border-radius:12px;color:#1F1F1F;">
        <h1 style="font-size:20px;margin:0 0 12px;">Your Order is ${escapeHtml(orderStatus)}!</h1>
        <p style="font-size:14px;color:#555555;">Hi ${escapeHtml(customerName || 'Customer')},</p>
        <p style="font-size:14px;color:#555555;">Your order <strong>${escapeHtml(orderRef)}</strong> has been updated to <strong>${escapeHtml(orderStatus)}</strong>.</p>
        ${courier ? `<p style="font-size:14px;color:#555555;">Courier: <strong>${escapeHtml(courier)}</strong></p>` : ''}
        ${trackingNumber ? `<p style="font-size:14px;color:#555555;">Tracking Number: <strong>${escapeHtml(trackingNumber)}</strong></p>` : ''}
        <p style="margin:20px 0;">
          <a href="${escapeHtml(trackUrl)}" style="display:inline-block;background:#0F1E36;color:#FFFFFF;font-weight:700;font-size:13px;padding:12px 22px;border-radius:999px;text-decoration:none;">View Live Tracking</a>
        </p>
      </div>
    `
  });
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
