import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { query } from '../db.js';
import { sessionStore } from '../services/sessionStore.js';

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  throw new Error('JWT_SECRET must be set before starting the API server.');
}
if (JWT_SECRET.length < 32) {
  const msg = 'JWT_SECRET should be at least 32 characters long for cryptographic strength.';
  if (process.env.NODE_ENV === 'production') {
    throw new Error(msg);
  }
  console.warn(`[security:warn] ${msg}`);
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
  const payload = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
  if (!payload || typeof payload !== 'object' || payload.purpose !== '2fa' || !payload.sub) {
    throw Object.assign(new Error('Invalid or expired 2FA challenge.'), { status: 401 });
  }
  return payload;
}

export async function verifyAdminFromToken(token, {
  secret = JWT_SECRET,
  sessions = sessionStore,
  queryFn = query
} = {}) {
  if (!token || !secret) throw Object.assign(new Error('Unauthorized'), { status: 401 });
  let payload;
  try {
    payload = jwt.verify(token, secret, { algorithms: ['HS256'] });
  } catch {
    throw Object.assign(new Error('Unauthorized'), { status: 401 });
  }
  if (!payload || typeof payload !== 'object' || !payload.sub || payload.role !== 'admin' || !payload.jti) {
    throw Object.assign(new Error('Forbidden'), { status: 403 });
  }
  const session = await sessions.getSession(payload.jti);
  if (!session) throw Object.assign(new Error('Unauthorized'), { status: 401 });
  const { rows } = await queryFn(
    'SELECT role, tokens_valid_after FROM users WHERE id = $1 LIMIT 1',
    [payload.sub]
  );
  if (!rows.length || rows[0].role !== 'admin') throw Object.assign(new Error('Forbidden'), { status: 403 });
  if (rows[0].tokens_valid_after && payload.iat) {
    const validAfterSec = Math.floor(new Date(rows[0].tokens_valid_after).getTime() / 1000);
    if (payload.iat <= validAfterSec) throw Object.assign(new Error('Unauthorized'), { status: 401 });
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
  const payload = jwt.verify(token, `${JWT_SECRET}:${passwordHash}`, { algorithms: ['HS256'] });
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
  const payload = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
  if (!payload || typeof payload !== 'object' || payload.purpose !== 'email_verify' || !payload.sub) {
    throw Object.assign(new Error('Invalid or expired verification link.'), { status: 400 });
  }
  return payload;
}

export async function revokeAllUserTokensInDb(userId) {
  if (!userId) return;
  await query('UPDATE users SET tokens_valid_after = NOW() WHERE id = $1', [userId]).catch(() => {});
}

export async function clearAuthCookie(res, req = null) {
  const token = req?.cookies?.sb_token;
  if (token) {
    try {
      const payload = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
      if (payload?.jti) {
        await sessionStore.revokeSession(payload.jti, payload.sub);
        if (sessionStore.backendKind === 'memory') {
          const expiresAt = payload.exp ? new Date(payload.exp * 1000) : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
          await query(
            'INSERT INTO revoked_tokens (jti, expires_at) VALUES ($1, $2) ON CONFLICT (jti) DO NOTHING',
            [payload.jti, expiresAt]
          ).catch(() => {});
        }
      }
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
    const payload = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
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
    } else if (payload.jti) {
      const revoked = await query(
        'SELECT 1 FROM revoked_tokens WHERE jti = $1 AND expires_at > NOW() LIMIT 1',
        [payload.jti]
      ).catch(() => ({ rowCount: 0 }));
      if (revoked.rowCount > 0) {
        req.user = null;
        req.sessionJti = null;
        return next();
      }
    }

    const result = await query(
      'SELECT id, public_id, name, email, phone, role, tokens_valid_after FROM users WHERE id = $1',
      [payload.sub]
    ).catch(async () => {
      // Fallback if tokens_valid_after column has not been migrated yet
      return query('SELECT id, public_id, name, email, phone, role FROM users WHERE id = $1', [payload.sub]);
    });
    const userRow = result.rows[0] || null;
    if (userRow?.tokens_valid_after && payload.iat) {
      const validAfterSec = Math.floor(new Date(userRow.tokens_valid_after).getTime() / 1000);
      if (payload.iat <= validAfterSec) {
        req.user = null;
        req.sessionJti = null;
        return next();
      }
    }
    req.user = userRow;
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

export function setSeoCookie(res, email) {
  const jti = crypto.randomUUID();
  const token = jwt.sign(
    { sub: 'seo-portal', role: 'seo', email, jti },
    JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
  res.cookie('sb_seo_token', token, { ...tokenOptions, maxAge: 7 * 24 * 60 * 60 * 1000 });
}

export function clearSeoCookie(res) {
  res.clearCookie('sb_seo_token', tokenOptions);
}

export function verifySeoFromToken(token, secret = JWT_SECRET) {
  if (!token || !secret) throw Object.assign(new Error('Unauthorized'), { status: 401 });
  let payload;
  try {
    payload = jwt.verify(token, secret, { algorithms: ['HS256'] });
  } catch {
    throw Object.assign(new Error('Unauthorized'), { status: 401 });
  }
  if (!payload || typeof payload !== 'object' || payload.sub !== 'seo-portal' || payload.role !== 'seo') {
    throw Object.assign(new Error('Forbidden'), { status: 403 });
  }
  return payload;
}

export function requireSeoAccess(req, res, next) {
  const token = req.cookies?.sb_seo_token;
  if (!token) {
    return res.status(401).json({ success: false, message: 'SEO Portal authentication is required.' });
  }
  try {
    const payload = verifySeoFromToken(token);
    req.seoUser = { email: payload.email, role: 'seo' };
    return next();
  } catch (error) {
    return res.status(error.status || 401).json({ success: false, message: error.message || 'Unauthorized' });
  }
}
