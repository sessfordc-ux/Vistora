import { Router } from 'express';
import { exchangeToken, extractStoreHash } from '../lib/bigcommerce.js';
import { query } from '../db/index.js';

const router = Router();

// Step 1 — BC redirects here when merchant installs the app
router.get('/auth/callback', async (req, res) => {
  const { code, scope, context } = req.query;

  if (!code || !context) {
    return res.status(400).send('Missing OAuth parameters');
  }

  const tokenData = await exchangeToken({ code, scope, context });
  const storeHash = extractStoreHash(tokenData.context);

  await query(`
    INSERT INTO stores (store_hash, access_token, store_name)
    VALUES ($1, $2, $3)
    ON CONFLICT (store_hash) DO UPDATE
      SET access_token = EXCLUDED.access_token,
          updated_at = NOW()
  `, [storeHash, tokenData.access_token, tokenData.user?.email || null]);

  // Set session
  req.session.storeHash = storeHash;
  req.session.accessToken = tokenData.access_token;

  res.redirect('/admin');
});

// Step 2 — BC loads this URL in the iframe when merchant opens the app
router.get('/load', async (req, res) => {
  const { signed_payload_jwt } = req.query;

  // For MVP: trust the payload and extract store hash from it (no JWT verify needed for iframe load)
  // In production you'd verify the JWT with your client secret
  if (signed_payload_jwt) {
    try {
      const [, payloadB64] = signed_payload_jwt.split('.');
      const payload = JSON.parse(Buffer.from(payloadB64, 'base64').toString());
      const storeHash = extractStoreHash(payload.sub || payload.context || '');

      if (storeHash) {
        const result = await query('SELECT access_token FROM stores WHERE store_hash = $1', [storeHash]);
        if (result.rows[0]) {
          req.session.storeHash = storeHash;
          req.session.accessToken = result.rows[0].access_token;
        }
      }
    } catch { /* proceed without session */ }
  }

  res.redirect('/admin');
});

// Uninstall webhook from BC
router.get('/uninstall', async (req, res) => {
  const { signed_payload_jwt } = req.query;
  if (signed_payload_jwt) {
    try {
      const [, payloadB64] = signed_payload_jwt.split('.');
      const payload = JSON.parse(Buffer.from(payloadB64, 'base64').toString());
      const storeHash = extractStoreHash(payload.sub || '');
      if (storeHash) await query('DELETE FROM stores WHERE store_hash = $1', [storeHash]);
    } catch { /* ignore */ }
  }
  res.status(200).send('OK');
});

// API: get current session info
router.get('/api/me', (req, res) => {
  if (!req.session.storeHash) return res.status(401).json({ error: 'Not authenticated' });
  res.json({ storeHash: req.session.storeHash });
});

export default router;
