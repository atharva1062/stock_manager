-- Database schema for Stock/Inventory Manager

-- Users Table (for Authentication)
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Categories Table (Isolated by User)
CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, name),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Items (Inventory Stocks) Table (Isolated by User)
CREATE TABLE IF NOT EXISTS items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 0,
  unit_cost REAL NOT NULL,
  selling_price REAL DEFAULT 0,
  supplier TEXT,
  description TEXT,
  min_stock_level INTEGER DEFAULT 5,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Transactions Ledger Table (Purchases, Sales, Manual Adjustments - Isolated by User)
CREATE TABLE IF NOT EXISTS transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  item_id INTEGER,
  item_name TEXT NOT NULL,
  type TEXT CHECK(type IN ('PURCHASE', 'SALE', 'ADJUSTMENT')) NOT NULL,
  quantity INTEGER NOT NULL, -- Positive change count
  unit_price REAL NOT NULL,
  total_price REAL NOT NULL,
  supplier_name TEXT DEFAULT '',  -- Supplier for this specific purchase
  invoice_ref TEXT DEFAULT '',    -- Invoice / Reference number
  notes TEXT,
  date DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (item_id) REFERENCES items(id) ON DELETE SET NULL
);
