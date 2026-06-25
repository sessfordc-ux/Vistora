import { Router } from 'express';
import { query } from '../db/index.js';
import { generateOrderPdf } from '../lib/pdf.js';
import { uploadBuffer } from '../lib/storage.js';

const router = Router();

function requireAuth(req, res, next) {
  if (!req.session.storeHash) return res.status(401).json({ error: 'Not authenticated' });
  next();
}

// Called by the storefront widget when customer clicks "Add to Cart"
// Saves the design data, generates PDF, returns order record id
router.post('/api/orders/design', async (req, res) => {
  const {
    store_hash, bc_product_id, product_name,
    colour_label, sizes, print_position, print_method,
    customer_text, logo_url, front_canvas_url, back_canvas_url,
    unit_price, total_price,
  } = req.body;

  if (!store_hash || !bc_product_id) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  // Insert pending order (bc_order_id comes later via webhook)
  const result = await query(`
    INSERT INTO personalised_orders
      (store_hash, bc_product_id, product_name, colour_label, sizes, print_position,
       print_method, customer_text, logo_url, front_canvas_url, back_canvas_url,
       unit_price, total_price, status)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,'pending')
    RETURNING *
  `, [store_hash, bc_product_id, product_name, colour_label, JSON.stringify(sizes),
      print_position, print_method, customer_text, logo_url,
      front_canvas_url, back_canvas_url, unit_price, total_price]);

  const order = result.rows[0];

  // Generate PDF in background
  generateOrderPdf(order).then(async (pdfBuffer) => {
    const pdfUrl = await uploadBuffer(pdfBuffer, { folder: 'pdfs', ext: 'pdf', mimeType: 'application/pdf' });
    await query('UPDATE personalised_orders SET pdf_url = $1 WHERE id = $2', [pdfUrl, order.id]);
  }).catch(err => console.error('PDF generation failed:', err));

  res.json({ orderId: order.id });
});

// BigCommerce order webhook — link BC order id to our design record
router.post('/api/webhook/order-created', async (req, res) => {
  // BC sends { scope, store_id, data: { type, id } }
  const { store_id, data } = req.body;
  if (!data?.id) return res.status(200).send('OK');

  // Find the most recent pending order for this store without a bc_order_id
  // (BC doesn't give us our custom reference in the webhook body)
  // In production you'd use BC cart metadata to link these properly
  const storeHash = store_id?.toString();
  if (storeHash) {
    await query(`
      UPDATE personalised_orders
      SET bc_order_id = $1, status = 'received'
      WHERE store_hash = $2 AND bc_order_id IS NULL
      ORDER BY created_at DESC
      LIMIT 1
    `, [data.id, storeHash]);
  }

  res.status(200).send('OK');
});

// Admin: list orders
router.get('/api/orders', requireAuth, async (req, res) => {
  const { status, page = 1 } = req.query;
  const offset = (page - 1) * 30;

  const where = status ? 'AND status = $2' : '';
  const params = status ? [req.session.storeHash, status, offset] : [req.session.storeHash, offset];

  const result = await query(`
    SELECT * FROM personalised_orders
    WHERE store_hash = $1 ${where}
    ORDER BY created_at DESC
    LIMIT 30 OFFSET ${status ? '$3' : '$2'}
  `, params);

  res.json(result.rows);
});

// Admin: download PDF for an order
router.get('/api/orders/:id/pdf', requireAuth, async (req, res) => {
  const result = await query(
    'SELECT * FROM personalised_orders WHERE id = $1 AND store_hash = $2',
    [req.params.id, req.session.storeHash]
  );
  if (!result.rows[0]) return res.status(404).json({ error: 'Not found' });

  const order = result.rows[0];

  if (order.pdf_url) {
    return res.redirect(order.pdf_url);
  }

  // Regenerate if missing
  const pdfBuffer = await generateOrderPdf(order);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="order-${order.id}.pdf"`);
  res.send(pdfBuffer);
});

// Admin: update order status/notes
router.patch('/api/orders/:id', requireAuth, async (req, res) => {
  const { status, notes } = req.body;
  const result = await query(`
    UPDATE personalised_orders SET
      status = COALESCE($1, status),
      notes = COALESCE($2, notes)
    WHERE id = $3 AND store_hash = $4 RETURNING *
  `, [status, notes, req.params.id, req.session.storeHash]);
  res.json(result.rows[0]);
});

export default router;
