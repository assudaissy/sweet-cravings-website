import {
  buildSessionCookieHeader,
  checkLoginRateLimit,
  clearFailedLogins,
  createSessionToken,
  getClientIp,
  isAuthConfigured,
  readJsonBody,
  recordFailedLogin,
  sendJson,
  verifyOwnerPassword,
} from '../_lib/auth.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return sendJson(res, 405, { error: 'Method not allowed.' });
  }

  if (!isAuthConfigured()) {
    return sendJson(res, 503, {
      error:
        'Owner authentication is not configured yet. Please set OWNER_PASSWORD (or OWNER_PASSWORD_HASH) and SESSION_SECRET in your environment variables.',
    });
  }

  const ip = getClientIp(req);
  const limit = checkLoginRateLimit(ip);
  if (!limit.allowed) {
    return sendJson(res, 429, {
      error: `Too many login attempts. Please wait ${limit.retryAfterSec} seconds before trying again.`,
    });
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch {
    return sendJson(res, 400, { error: 'Invalid JSON request body.' });
  }

  const password = typeof body.password === 'string' ? body.password : '';
  if (!verifyOwnerPassword(password)) {
    recordFailedLogin(ip);
    return sendJson(res, 401, { error: 'Invalid owner password.' });
  }

  clearFailedLogins(ip);
  const token = createSessionToken();
  res.setHeader('Set-Cookie', buildSessionCookieHeader(req, token));
  return sendJson(res, 200, { authenticated: true });
}
