import crypto from 'node:crypto';

const COOKIE_NAME = 'sc_owner_session';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const MAX_LOGIN_ATTEMPTS = 5;
const ATTEMPT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

const failedAttemptsByIp = new Map();

export const isAuthConfigured = () => {
  const hasPassword = Boolean(
    (process.env.OWNER_PASSWORD && process.env.OWNER_PASSWORD.trim()) ||
      (process.env.OWNER_PASSWORD_HASH && process.env.OWNER_PASSWORD_HASH.trim())
  );
  const hasSecret = Boolean(
    process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
  );
  return hasPassword && hasSecret;
};

export const getClientIp = (req) => {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
};

export const checkLoginRateLimit = (ip) => {
  const now = Date.now();
  const entry = failedAttemptsByIp.get(ip);
  if (!entry) return { allowed: true };

  if (now - entry.windowStart > ATTEMPT_WINDOW_MS) {
    failedAttemptsByIp.delete(ip);
    return { allowed: true };
  }

  if (entry.count >= MAX_LOGIN_ATTEMPTS) {
    const retryAfterSec = Math.ceil((ATTEMPT_WINDOW_MS - (now - entry.windowStart)) / 1000);
    return { allowed: false, retryAfterSec };
  }

  return { allowed: true };
};

export const recordFailedLogin = (ip) => {
  const now = Date.now();
  const entry = failedAttemptsByIp.get(ip);
  if (!entry || now - entry.windowStart > ATTEMPT_WINDOW_MS) {
    failedAttemptsByIp.set(ip, { count: 1, windowStart: now });
  } else {
    entry.count += 1;
  }
};

export const clearFailedLogins = (ip) => {
  failedAttemptsByIp.delete(ip);
};

export const verifyOwnerPassword = (candidatePassword) => {
  if (typeof candidatePassword !== 'string' || !candidatePassword) {
    return false;
  }

  const hashEnv = (process.env.OWNER_PASSWORD_HASH || '').trim();
  if (hashEnv.startsWith('scrypt:')) {
    const parts = hashEnv.split(':');
    if (parts.length !== 3) return false;
    const [, salt, expectedHex] = parts;
    try {
      const derived = crypto.scryptSync(candidatePassword, salt, 64);
      const expected = Buffer.from(expectedHex, 'hex');
      if (derived.length !== expected.length) return false;
      return crypto.timingSafeEqual(derived, expected);
    } catch {
      return false;
    }
  }

  const plainEnv = (process.env.OWNER_PASSWORD || '').trim();
  if (!plainEnv) return false;

  const candidateDigest = crypto.createHash('sha256').update(candidatePassword).digest();
  const expectedDigest = crypto.createHash('sha256').update(plainEnv).digest();
  return crypto.timingSafeEqual(candidateDigest, expectedDigest);
};

const signPayload = (payloadB64, secret) =>
  crypto.createHmac('sha256', secret).update(payloadB64).digest('base64url');

export const createSessionToken = () => {
  const secret = (process.env.SESSION_SECRET || '').trim();
  if (!secret) {
    throw new Error('SESSION_SECRET is not configured.');
  }
  const now = Date.now();
  const payload = {
    role: 'owner',
    iat: now,
    exp: now + SESSION_TTL_MS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = signPayload(payloadB64, secret);
  return `${payloadB64}.${signature}`;
};

export const parseCookies = (cookieHeader = '') => {
  const result = {};
  if (!cookieHeader || typeof cookieHeader !== 'string') return result;
  cookieHeader.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx > -1) {
      const key = part.slice(0, idx).trim();
      const val = part.slice(idx + 1).trim();
      try {
        result[key] = decodeURIComponent(val);
      } catch {
        result[key] = val;
      }
    }
  });
  return result;
};

export const verifyAdminSession = (req) => {
  if (!isAuthConfigured()) return false;
  const secret = (process.env.SESSION_SECRET || '').trim();
  const cookies = parseCookies(req.headers.cookie || '');
  const token = cookies[COOKIE_NAME];
  if (!token || typeof token !== 'string') return false;

  const parts = token.split('.');
  if (parts.length !== 2) return false;

  const [payloadB64, signature] = parts;
  const expectedSig = signPayload(payloadB64, secret);

  const sigBuf = Buffer.from(signature);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return false;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return false;

  try {
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (payload.role !== 'owner') return false;
    if (typeof payload.exp !== 'number' || Date.now() > payload.exp) return false;
    return true;
  } catch {
    return false;
  }
};

export const buildSessionCookieHeader = (req, token) => {
  const isSecure =
    process.env.VERCEL === '1' ||
    process.env.NODE_ENV === 'production' ||
    req.headers['x-forwarded-proto'] === 'https';

  const parts = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`,
  ];
  if (isSecure) {
    parts.push('Secure');
  }
  return parts.join('; ');
};

export const buildClearCookieHeader = (req) => {
  const isSecure =
    process.env.VERCEL === '1' ||
    process.env.NODE_ENV === 'production' ||
    req.headers['x-forwarded-proto'] === 'https';

  const parts = [
    `${COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    'Max-Age=0',
  ];
  if (isSecure) {
    parts.push('Secure');
  }
  return parts.join('; ');
};

export const readJsonBody = async (req) => {
  if (req.body && typeof req.body === 'object') {
    return req.body;
  }
  if (typeof req.body === 'string') {
    return JSON.parse(req.body || '{}');
  }

  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1024 * 1024) {
        reject(new Error('Request body too large'));
      }
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
};

export const sendJson = (res, statusCode, data) => {
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(statusCode).json(data);
  }
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
};
