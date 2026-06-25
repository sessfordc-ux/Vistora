import { Router } from 'express';
import multer from 'multer';
import { uploadBuffer } from '../lib/storage.js';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

// Upload product image (admin — front/back photos)
router.post('/api/upload/product-image', upload.single('image'), async (req, res) => {
  if (!req.session.storeHash) return res.status(401).json({ error: 'Not authenticated' });
  if (!req.file) return res.status(400).json({ error: 'No file' });

  const ext = req.file.mimetype === 'image/png' ? 'png' : 'jpg';
  const url = await uploadBuffer(req.file.buffer, {
    folder: `products/${req.session.storeHash}`,
    ext,
    mimeType: req.file.mimetype,
  });

  res.json({ url });
});

// Upload customer logo (storefront — no session auth, rate limited by file size)
router.post('/api/upload/logo', upload.single('logo'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file' });

  const allowed = ['image/png', 'image/jpeg', 'image/svg+xml', 'image/webp'];
  if (!allowed.includes(req.file.mimetype)) {
    return res.status(400).json({ error: 'Please upload a PNG, JPG or SVG file' });
  }

  const ext = req.file.mimetype.split('/')[1].replace('svg+xml', 'svg');
  const url = await uploadBuffer(req.file.buffer, {
    folder: 'logos',
    ext,
    mimeType: req.file.mimetype,
  });

  // Warn on small logos
  const warnings = [];
  if (req.file.size < 20000 && !req.file.mimetype.includes('svg')) {
    warnings.push('Your logo appears to be low resolution. For best print results, please upload a high-resolution version (at least 300dpi / 1000px wide).');
  }

  res.json({ url, warnings });
});

// Upload canvas PNG (from visualiser — called when customer submits design)
router.post('/api/upload/canvas', upload.single('canvas'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file' });

  const url = await uploadBuffer(req.file.buffer, { folder: 'canvases', ext: 'png', mimeType: 'image/png' });
  res.json({ url });
});

export default router;
