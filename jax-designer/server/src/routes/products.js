import { Router } from 'express';
import { bcApi } from '../lib/bigcommerce.js';
import { query } from '../db/index.js';

const router = Router();

function requireAuth(req, res, next) {
  if (!req.session.storeHash) return res.status(401).json({ error: 'Not authenticated' });
  next();
}

// Search BC product catalogue
router.get('/api/products/search', requireAuth, async (req, res) => {
  const { q, page = 1 } = req.query;
  const api = bcApi(req.session.storeHash, req.session.accessToken);
  const result = await api.getProducts({ keyword: q, limit: 20, page, include: 'images' });
  res.json(result.data);
});

// List products configured in designer
router.get('/api/products', requireAuth, async (req, res) => {
  const result = await query(
    'SELECT * FROM designer_products WHERE store_hash = $1 ORDER BY product_name',
    [req.session.storeHash]
  );
  res.json(result.rows);
});

// Add or update a product in the designer
router.post('/api/products', requireAuth, async (req, res) => {
  const {
    bc_product_id, product_name, enabled, base_price,
    surcharge_both_positions, surcharge_dtf
  } = req.body;

  const result = await query(`
    INSERT INTO designer_products
      (store_hash, bc_product_id, product_name, enabled, base_price, surcharge_both_positions, surcharge_dtf)
    VALUES ($1,$2,$3,$4,$5,$6,$7)
    ON CONFLICT (store_hash, bc_product_id) DO UPDATE SET
      product_name = EXCLUDED.product_name,
      enabled = EXCLUDED.enabled,
      base_price = EXCLUDED.base_price,
      surcharge_both_positions = EXCLUDED.surcharge_both_positions,
      surcharge_dtf = EXCLUDED.surcharge_dtf
    RETURNING *
  `, [req.session.storeHash, bc_product_id, product_name, enabled ?? true, base_price, surcharge_both_positions ?? 1.00, surcharge_dtf ?? 1.00]);

  res.json(result.rows[0]);
});

// Toggle enabled
router.patch('/api/products/:id', requireAuth, async (req, res) => {
  const { enabled } = req.body;
  const result = await query(
    'UPDATE designer_products SET enabled = $1 WHERE id = $2 AND store_hash = $3 RETURNING *',
    [enabled, req.params.id, req.session.storeHash]
  );
  if (!result.rows[0]) return res.status(404).json({ error: 'Not found' });
  res.json(result.rows[0]);
});

// Delete from designer
router.delete('/api/products/:id', requireAuth, async (req, res) => {
  await query(
    'DELETE FROM designer_products WHERE id = $1 AND store_hash = $2',
    [req.params.id, req.session.storeHash]
  );
  res.json({ ok: true });
});

// Get full product setup (images + zones)
router.get('/api/products/:id/setup', requireAuth, async (req, res) => {
  const product = await query(
    'SELECT * FROM designer_products WHERE id = $1 AND store_hash = $2',
    [req.params.id, req.session.storeHash]
  );
  if (!product.rows[0]) return res.status(404).json({ error: 'Not found' });

  const images = await query(
    'SELECT * FROM product_images WHERE designer_product_id = $1 ORDER BY id',
    [req.params.id]
  );

  const imageIds = images.rows.map(i => i.id);
  let zones = [];
  if (imageIds.length) {
    const zonesResult = await query(
      `SELECT * FROM print_zones WHERE product_image_id = ANY($1::int[]) ORDER BY id`,
      [imageIds]
    );
    zones = zonesResult.rows;
  }

  const imagesWithZones = images.rows.map(img => ({
    ...img,
    zones: zones.filter(z => z.product_image_id === img.id),
  }));

  res.json({ product: product.rows[0], images: imagesWithZones });
});

// Add a colour variant image set
router.post('/api/products/:id/images', requireAuth, async (req, res) => {
  const { colour_label, colour_hex, front_image_url, back_image_url } = req.body;
  const result = await query(`
    INSERT INTO product_images (designer_product_id, colour_label, colour_hex, front_image_url, back_image_url)
    VALUES ($1,$2,$3,$4,$5) RETURNING *
  `, [req.params.id, colour_label, colour_hex, front_image_url, back_image_url]);
  res.json(result.rows[0]);
});

// Update a product image
router.patch('/api/products/images/:imageId', requireAuth, async (req, res) => {
  const { colour_label, colour_hex, front_image_url, back_image_url } = req.body;
  const result = await query(`
    UPDATE product_images SET
      colour_label = COALESCE($1, colour_label),
      colour_hex = COALESCE($2, colour_hex),
      front_image_url = COALESCE($3, front_image_url),
      back_image_url = COALESCE($4, back_image_url)
    WHERE id = $5 RETURNING *
  `, [colour_label, colour_hex, front_image_url, back_image_url, req.params.imageId]);
  res.json(result.rows[0]);
});

// Delete a colour variant
router.delete('/api/products/images/:imageId', requireAuth, async (req, res) => {
  await query('DELETE FROM product_images WHERE id = $1', [req.params.imageId]);
  res.json({ ok: true });
});

// Save print zones for an image (replaces all zones for that image+side)
router.post('/api/products/images/:imageId/zones', requireAuth, async (req, res) => {
  const { side, zones } = req.body; // zones: [{zone_name, zone_key, x, y, width, height}]

  await query('DELETE FROM print_zones WHERE product_image_id = $1 AND side = $2', [req.params.imageId, side]);

  const inserted = [];
  for (const z of zones) {
    const r = await query(`
      INSERT INTO print_zones (product_image_id, side, zone_name, zone_key, x, y, width, height)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *
    `, [req.params.imageId, side, z.zone_name, z.zone_key, z.x, z.y, z.width, z.height]);
    inserted.push(r.rows[0]);
  }

  res.json(inserted);
});

// Public endpoint: get product config for storefront widget (no auth — keyed by bc_product_id)
router.get('/api/public/product/:storeHash/:bcProductId', async (req, res) => {
  const { storeHash, bcProductId } = req.params;

  const product = await query(
    'SELECT * FROM designer_products WHERE store_hash = $1 AND bc_product_id = $2 AND enabled = true',
    [storeHash, bcProductId]
  );
  if (!product.rows[0]) return res.status(404).json({ error: 'Not found' });

  const images = await query(
    'SELECT * FROM product_images WHERE designer_product_id = $1 ORDER BY id',
    [product.rows[0].id]
  );

  const imageIds = images.rows.map(i => i.id);
  let zones = [];
  if (imageIds.length) {
    const zonesResult = await query(
      'SELECT * FROM print_zones WHERE product_image_id = ANY($1::int[]) ORDER BY id',
      [imageIds]
    );
    zones = zonesResult.rows;
  }

  const imagesWithZones = images.rows.map(img => ({
    ...img,
    zones: zones.filter(z => z.product_image_id === img.id),
  }));

  res.json({ product: product.rows[0], images: imagesWithZones });
});

export default router;
