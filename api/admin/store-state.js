import {
  isAuthConfigured,
  readJsonBody,
  sendJson,
  verifyAdminSession,
} from '../_lib/auth.js';
import { writeStoreState } from '../_lib/store.js';

export default async function handler(req, res) {
  if (req.method !== 'PUT' && req.method !== 'POST') {
    res.setHeader('Allow', 'PUT, POST');
    return sendJson(res, 405, { error: 'Method not allowed.' });
  }

  if (!isAuthConfigured()) {
    return sendJson(res, 503, {
      error:
        'Owner authentication is not configured. Set OWNER_PASSWORD and SESSION_SECRET in environment variables.',
    });
  }

  if (!verifyAdminSession(req)) {
    return sendJson(res, 401, {
      error: 'Authentication required. Please log in as the Sweet Cravings owner.',
    });
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch {
    return sendJson(res, 400, { error: 'Invalid JSON request body.' });
  }

  try {
    const savedState = await writeStoreState(body);
    return sendJson(res, 200, {
      ok: true,
      state: savedState,
    });
  } catch (err) {
    if (err && err.code === 'STORAGE_UNCONFIGURED') {
      return sendJson(res, 503, { error: err.message });
    }
    return sendJson(res, 500, {
      error: 'Failed to save changes to persistent storage.',
      details: process.env.NODE_ENV === 'development' ? err.message : undefined,
    });
  }
}
