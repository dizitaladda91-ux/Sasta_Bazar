import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { query } from '../db.js';
import { sessionStore } from '../services/sessionStore.js';

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  throw new Error('JWT_SECRET must be set before starting the API server.');
}

const tokenOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/'
};

export async function setAuthCookie(res, user) {
  const jti = crypto.randomUUID();
  await sessionStore.createSession({
    jti,
    userId: user.id,
    role: user.role,
    email: user.email
  });
  const token = jwt.sign(
    { sub: String(user.id), role: user.role, email: user.email, jti },
    JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
  res.cookie('sb_token', token, { ...tokenOptions, maxAge: 7 * 24 * 60 * 60 * 1000 });
}

export function signTwoFactorChallenge(user) {
  return jwt.sign(
    { sub: String(user.id), purpose: '2fa' },
    JWT_SECRET,
    { expiresIn: '5m' }
  );
}

export function verifyTwoFactorChallenge(token) {
  const payload = jwt.verify(token, JWT_SECRET);
  if (!payload || typeof payload !== 'object' || payload.purpose !== '2fa' || !payload.sub) {
    throw Object.assign(new Error('Invalid or expired 2FA challenge.'), { status: 401 });
  }
  return payload;
}

export function signPasswordResetToken(user) {
  return jwt.sign(
    { sub: String(user.id), purpose: 'password_reset' },
    `${JWT_SECRET}:${user.password_hash}`,
    { expiresIn: '15m' }
  );
}

export function verifyPasswordResetToken(token, passwordHash) {
  const payload = jwt.verify(token, `${JWT_SECRET}:${passwordHash}`);
  if (!payload || typeof payload !== 'object' || payload.purpose !== 'password_reset' || !payload.sub) {
    throw Object.assign(new Error('Invalid or expired password reset link.'), { status: 400 });
  }
  return payload;
}

export function signEmailVerifyToken(user) {
  return jwt.sign(
    { sub: String(user.id), email: user.email, purpose: 'email_verify' },
    JWT_SECRET,
    { expiresIn: '24h' }
  );
}

export function verifyEmailVerifyToken(token) {
  const payload = jwt.verify(token, JWT_SECRET);
  if (!payload || typeof payload !== 'object' || payload.purpose !== 'email_verify' || !payload.sub) {
    throw Object.assign(new Error('Invalid or expired verification link.'), { status: 400 });
  }
  return payload;
}

export async function clearAuthCookie(res, req = null) {
  const token = req?.cookies?.sb_token;
  if (token) {
    try {
      const payload = jwt.verify(token, JWT_SECRET);
      if (payload?.jti) await sessionStore.revokeSession(payload.jti, payload.sub);
    } catch {
      // Token may already be expired or invalid.
    }
  }
  res.clearCookie('sb_token', tokenOptions);
}

export async function optionalAuth(req, _res, next) {
  const token = req.cookies?.sb_token;
  if (!token) {
    req.user = null;
    req.sessionJti = null;
    return next();
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    if (!payload || typeof payload !== 'object' || !payload.sub) {
      req.user = null;
      req.sessionJti = null;
      return next();
    }

    if (payload.jti && sessionStore.backendKind !== 'memory') {
      const session = await sessionStore.getSession(payload.jti);
      if (!session) {
        req.user = null;
        req.sessionJti = null;
        return next();
      }
    }

    const result = await query(
      'SELECT id, public_id, name, email, phone, role FROM users WHERE id = $1',
      [payload.sub]
    );
    req.user = result.rows[0] || null;
    req.sessionJti = payload.jti || null;
    return next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      req.user = null;
      req.sessionJti = null;
      return next();
    }
    return next(error);
  }
}

export function requireAuth(req, res, next) {
  optionalAuth(req, res, (error) => {
    if (error) return next(error);
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Authentication is required.' });
    }
    return next();
  });
}

export function requireAdmin(req, res, next) {
  requireAuth(req, res, async (error) => {
    if (error) return next(error);
    if (res.headersSent) return;
    try {
      const result = await query('SELECT role FROM users WHERE id = $1', [req.user.id]);
      if (!result.rowCount || result.rows[0].role !== 'admin') {
        return res.status(403).json({ success: false, message: 'Administrator access is required.' });
      }
      req.user.role = result.rows[0].role;
      return next();
    } catch (queryError) {
      return next(queryError);
    }
  });
}
