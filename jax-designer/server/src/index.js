import 'express-async-errors';
import express from 'express';
import cookieSession from 'cookie-session';
import cors from 'cors';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import 'dotenv/config';

import { initDb } from './db/index.js';
import authRoutes from './routes/auth.js';
import productRoutes from './routes/products.js';
import uploadRoutes from './routes/upload.js';
import orderRoutes from './routes/orders.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;

app.set('trust proxy', 1);

app.use(cors({
  origin: (origin, cb) => cb(null, true),
  credentials: true,
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

app.use(cookieSession({
  name: 'jax_session',
  secret: process.env.SESSION_SECRET || 'dev-secret-change-this',
  maxAge: 7 * 24 * 60 * 60 * 1000,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
}));

// Routes
app.use(authRoutes);
app.use(productRoutes);
app.use(uploadRoutes);
app.use(orderRoutes);

// Serve built admin React app
const adminDist = join(__dirname, '../../admin/dist');
app.use('/admin', express.static(adminDist));
app.get('/admin/*', (req, res) => res.sendFile(join(adminDist, 'index.html')));

// Serve built widget JS (for self-hosting fallback)
const widgetDist = join(__dirname, '../../widget/dist');
app.use('/widget', express.static(widgetDist));

// Health check
app.get('/health', (req, res) => res.json({ ok: true, ts: Date.now() }));

// Root
app.get('/', (req, res) => res.redirect('/admin'));

// Error handler
app.use((err, req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

await initDb();
app.listen(PORT, () => console.log(`JAX Designer running on port ${PORT}`));
