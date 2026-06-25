# JAX Designer — Setup Guide

## What you're deploying

A custom BigCommerce app with:
- **Admin panel** — assign products, upload images, draw print zones, view orders + PDFs
- **Storefront widget** — customer-facing designer modal injected into product pages
- **PDF generation** — automatic production artwork sheet on every personalised order

---

## Step 1 — Cloudflare R2 (file storage)

R2 stores all uploaded images, canvases and PDFs.

1. Go to https://dash.cloudflare.com → **R2 Object Storage**
2. Create a bucket named `jax-designer`
3. Under **Settings → Public Access**, enable public access and note the public URL
4. Under **Manage R2 API Tokens**, create a token with **Object Read & Write** permissions
5. Note: Account ID, Access Key ID, Secret Access Key, Public URL

---

## Step 2 — Railway (hosting + database)

1. Go to https://railway.app and create a new project
2. Add a **PostgreSQL** service — Railway gives you a `DATABASE_URL` automatically
3. Add a **GitHub** service pointing at this repo (or deploy via CLI: `npm i -g @railway/cli && railway up`)
4. In Railway → your service → **Variables**, add:

```
BC_CLIENT_ID         = (from Step 3)
BC_CLIENT_SECRET     = (from Step 3)
BC_APP_URL           = https://your-app.railway.app
DATABASE_URL         = (auto-filled by Railway PostgreSQL)
SESSION_SECRET       = (any random 32-char string)
R2_ACCOUNT_ID        = (from Step 1)
R2_ACCESS_KEY_ID     = (from Step 1)
R2_SECRET_ACCESS_KEY = (from Step 1)
R2_BUCKET_NAME       = jax-designer
R2_PUBLIC_URL        = (from Step 1)
NODE_ENV             = production
```

5. Note your Railway app URL — e.g. `https://jax-designer-production.railway.app`

---

## Step 3 — BigCommerce App Registration

1. Go to https://developer.bigcommerce.com → **My Apps → Create an App**
2. Fill in:
   - **App Name**: JAX Designer
   - **Auth Callback URL**: `https://your-app.railway.app/auth/callback`
   - **Load URL**: `https://your-app.railway.app/load`
   - **Uninstall URL**: `https://your-app.railway.app/uninstall`
3. Under **OAuth Scopes**, enable:
   - Products → Read-only
   - Orders → Read-only
   - Store Content → Modify (for Script Manager)
4. Save and note your **Client ID** and **Client Secret**
5. Add these to Railway variables (Step 2)

---

## Step 4 — Install the App on Your Store

1. In BigCommerce admin → **Apps → My Apps**
2. Click **Install** on JAX Designer
3. Approve the OAuth permissions
4. You'll be redirected to the admin panel at `https://your-app.railway.app/admin`

---

## Step 5 — Stencil Theme Integration

**Option A — Custom Field method (no theme editing required):**

1. In BC admin → **Products** → open a product → **Custom Fields**
2. Add a field: Name = `designer_enabled`, Value = `true`
3. In your Stencil theme, edit `templates/pages/product.html`
4. Find the Add to Cart button section and paste the contents of `stencil-snippet.html` above it
5. Update `JAX_DESIGNER_API` in the snippet to your Railway URL
6. Push theme changes via Stencil CLI

**Option B — Script Manager (no theme editing):**

Once installed, the app can inject itself via BC Script Manager on product pages where designer is enabled. This is handled automatically after install.

---

## Step 6 — Add Your First Product

1. Open the admin panel → **Products**
2. Search for a product (e.g. "Hi-Vis Vest")
3. Click **Add** — it appears in your designer products list
4. Click **Setup Images & Zones**
5. Add colour variants (e.g. Yellow, Orange) with their hex codes
6. Upload front and back product photos for each colour
7. Click **Left Chest** and **Upper Rear** to place print zone boxes on the images
8. Drag/resize the zones to match the actual print area on the garment
9. Click **Save zones**
10. Set pricing and surcharges

The "Design Your Hi-Vis" button will now appear on that product page.

---

## Order Flow

1. Customer clicks **Design Your Hi-Vis** on a product page
2. Completes the 5-step guided designer
3. Clicks **Add to Cart** — design data is saved, PDF is generated
4. Customer checks out normally via BigCommerce
5. BigCommerce fires an order webhook → our app links the BC order ID to the design
6. In admin → **Orders** — you see the order with front/back mockups, logo, text, all specs
7. Click **PDF** to download the production artwork sheet

---

## Local Development

```bash
# Install all dependencies
npm run install:all

# Copy and fill in env vars
cp server/.env.example server/.env

# Run everything (3 terminals)
npm run dev:server    # API on :3000
npm run dev:admin     # Admin UI on :5173
npm run dev:widget    # Widget build watcher on :5174
```

Admin panel: http://localhost:5173/admin

---

## File Structure

```
jax-designer/
├── server/          Express API + PDF generation
│   ├── src/
│   │   ├── index.js          App entry point
│   │   ├── routes/
│   │   │   ├── auth.js       BigCommerce OAuth
│   │   │   ├── products.js   Product + zone management
│   │   │   ├── upload.js     File uploads (R2)
│   │   │   └── orders.js     Orders + PDF + webhook
│   │   ├── db/
│   │   │   ├── index.js      PostgreSQL connection
│   │   │   └── schema.sql    Database schema
│   │   └── lib/
│   │       ├── bigcommerce.js BC API helpers
│   │       ├── pdf.js         PDF generation
│   │       └── storage.js     Cloudflare R2
│   └── package.json
├── admin/           React admin panel
│   └── src/
│       ├── pages/
│       │   ├── Products.jsx   Product list + search
│       │   ├── ProductSetup.jsx  Image upload + zone editor
│       │   └── Orders.jsx     Order list + PDF download
│       └── components/
│           ├── Layout.jsx
│           └── PrintZoneEditor.jsx  Drag-to-draw zone tool
├── widget/          Storefront customer designer
│   └── src/
│       └── index.js  Fabric.js visualiser modal
├── stencil-snippet.html  Paste into product.html
├── railway.json          Railway deployment config
└── SETUP.md              This file
```
