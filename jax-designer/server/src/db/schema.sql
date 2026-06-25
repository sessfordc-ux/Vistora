-- Run this once to set up the database

CREATE TABLE IF NOT EXISTS stores (
  id SERIAL PRIMARY KEY,
  store_hash VARCHAR(50) UNIQUE NOT NULL,
  access_token TEXT NOT NULL,
  store_name TEXT,
  domain TEXT,
  installed_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS designer_products (
  id SERIAL PRIMARY KEY,
  store_hash VARCHAR(50) NOT NULL REFERENCES stores(store_hash) ON DELETE CASCADE,
  bc_product_id BIGINT NOT NULL,
  product_name TEXT NOT NULL,
  enabled BOOLEAN DEFAULT true,
  base_price NUMERIC(10,2),
  print_positions JSONB DEFAULT '["left_chest","upper_rear","both"]',
  print_methods JSONB DEFAULT '["sublimation","dtf"]',
  surcharge_both_positions NUMERIC(10,2) DEFAULT 1.00,
  surcharge_dtf NUMERIC(10,2) DEFAULT 1.00,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(store_hash, bc_product_id)
);

-- One row per colour variant, per product
CREATE TABLE IF NOT EXISTS product_images (
  id SERIAL PRIMARY KEY,
  designer_product_id INT NOT NULL REFERENCES designer_products(id) ON DELETE CASCADE,
  colour_label TEXT NOT NULL,       -- e.g. "Yellow", "Orange"
  colour_hex VARCHAR(7),            -- e.g. "#FFD700"
  front_image_url TEXT,
  back_image_url TEXT,
  canvas_width INT DEFAULT 800,
  canvas_height INT DEFAULT 800,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Print zones defined on each image (drawn by admin)
CREATE TABLE IF NOT EXISTS print_zones (
  id SERIAL PRIMARY KEY,
  product_image_id INT NOT NULL REFERENCES product_images(id) ON DELETE CASCADE,
  side VARCHAR(10) NOT NULL CHECK (side IN ('front','back')),
  zone_name TEXT NOT NULL,          -- e.g. "Left Chest", "Upper Rear"
  zone_key TEXT NOT NULL,           -- e.g. "left_chest", "upper_rear"
  x NUMERIC(8,2) NOT NULL,
  y NUMERIC(8,2) NOT NULL,
  width NUMERIC(8,2) NOT NULL,
  height NUMERIC(8,2) NOT NULL
);

-- Orders with personalisation
CREATE TABLE IF NOT EXISTS personalised_orders (
  id SERIAL PRIMARY KEY,
  store_hash VARCHAR(50) NOT NULL,
  bc_order_id BIGINT,
  bc_product_id BIGINT NOT NULL,
  colour_label TEXT,
  sizes JSONB,                      -- e.g. {"S":2,"M":3,"L":1}
  print_position TEXT,              -- "left_chest" | "upper_rear" | "both"
  print_method TEXT,                -- "sublimation" | "dtf"
  customer_text TEXT,
  logo_url TEXT,                    -- stored in R2
  front_canvas_url TEXT,            -- final canvas PNG stored in R2
  back_canvas_url TEXT,
  pdf_url TEXT,                     -- generated PDF stored in R2
  unit_price NUMERIC(10,2),
  total_price NUMERIC(10,2),
  status VARCHAR(20) DEFAULT 'pending',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_personalised_orders_store ON personalised_orders(store_hash);
CREATE INDEX IF NOT EXISTS idx_personalised_orders_bc_order ON personalised_orders(bc_order_id);
CREATE INDEX IF NOT EXISTS idx_designer_products_store ON designer_products(store_hash);
