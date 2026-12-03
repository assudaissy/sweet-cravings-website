import { isAuthConfigured, sendJson, verifyAdminSession } from '../_lib/auth.js';
import { getStorageInfo } from '../_lib/store.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return sendJson(res, 405, { error: 'Method not allowed.' });
  }

  const storage = getStorageInfo();
  return sendJson(res, 200, {
    authenticated: verifyAdminSession(req),
    authConfigured: isAuthConfigured(),
    storageConfigured: storage.configured,
    storageMode: storage.mode,
  });
}
