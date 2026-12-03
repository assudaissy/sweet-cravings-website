import { buildClearCookieHeader, sendJson } from '../_lib/auth.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return sendJson(res, 405, { error: 'Method not allowed.' });
  }

  res.setHeader('Set-Cookie', buildClearCookieHeader(req));
  return sendJson(res, 200, { authenticated: false });
}
