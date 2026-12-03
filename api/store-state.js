import { isAuthConfigured, sendJson } from './_lib/auth.js';
import { getStorageInfo, readStoreState } from './_lib/store.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return sendJson(res, 405, { error: 'Method not allowed.' });
  }

  try {
    const state = await readStoreState();
    const storage = getStorageInfo();
    return sendJson(res, 200, {
      state,
      storageConfigured: storage.configured,
      storageMode: storage.mode,
      authConfigured: isAuthConfigured(),
    });
  } catch (err) {
    return sendJson(res, 500, {
      error: 'Unable to load store availability and status.',
      details: process.env.NODE_ENV === 'development' ? err.message : undefined,
    });
  }
}
