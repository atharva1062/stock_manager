/**
 * db.js — Dual-mode database layer
 * - If DATABASE_URL env var is set → uses PostgreSQL (cloud/Railway)
 * - Otherwise → uses SQLite (local/offline)
 * All controllers use ? placeholders; this layer converts to $1,$2... for PostgreSQL.
 */

import bcrypt from 'bcryptjs';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const USE_PG = !!process.env.DATABASE_URL;

// ─── PostgreSQL ─────────────────────────────────────────────────────────────
let pgPool = null;
if (USE_PG) {
  const { default: pkg } = await import('pg');
  const { Pool } = pkg;
  pgPool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
  });
  console.log('Using PostgreSQL database.');
}

// Convert SQLite ? placeholders → PostgreSQL $1,$2... placeholders
const toPgParams = (sql) => {
  let i = 0;
  return sql.replace(/\?/g, () => `$${++i}`);
};

// ─── SQLite ──────────────────────────────────────────────────────────────────
let sqliteDb = null;
if (!USE_PG) {
  const { default: sqlite3 } = await import('sqlite3');

  let dbPath;
  if (process.env.SQLITE_DB_PATH) {
    dbPath = process.env.SQLITE_DB_PATH;
    const dbDir = path.dirname(dbPath);
    if (!fs.existsSync(dbDir)) {
      try { fs.mkdirSync(dbDir, { recursive: true }); } catch (e) { console.error(e.message); }
    }
  } else {
    const dbDir = process.platform === 'win32'
      ? 'C:\\stock_manager_db'
      : path.resolve(__dirname, '../data');
    if (!fs.existsSync(dbDir)) {
      try { fs.mkdirSync(dbDir, { recursive: true }); } catch (e) { /* fallback */ }
    }
    dbPath = fs.existsSync(dbDir)
      ? path.join(dbDir, 'database.sqlite')
      : path.resolve(__dirname, '../database.sqlite');
  }

  sqliteDb = new sqlite3.Database(dbPath, (err) => {
    if (err) console.error('Error opening SQLite database:', err);
    else {
      console.log('Connected to the SQLite database.');
      initializeDatabase();
    }
  });
}

// ─── Unified Query Helpers ───────────────────────────────────────────────────

/** Run INSERT/UPDATE/DELETE — returns { id, changes } */
export const dbRun = async (sql, params = []) => {
  if (USE_PG) {
    let pgSql = toPgParams(sql);
    // For INSERT statements, append RETURNING id so we can get the new row's ID
    const isInsert = /^\s*INSERT/i.test(pgSql);
    if (isInsert && !/RETURNING/i.test(pgSql)) pgSql += ' RETURNING id';
    const result = await pgPool.query(pgSql, params);
    return {
      id: result.rows[0]?.id ?? null,
      changes: result.rowCount
    };
  } else {
    return new Promise((resolve, reject) => {
      sqliteDb.run(sql, params, function (err) {
        if (err) reject(err);
        else resolve({ id: this.lastID, changes: this.changes });
      });
    });
  }
};

/** Get a single row */
export const dbGet = async (sql, params = []) => {
  if (USE_PG) {
    const result = await pgPool.query(toPgParams(sql), params);
    return result.rows[0] || null;
  } else {
    return new Promise((resolve, reject) => {
      sqliteDb.get(sql, params, (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  }
};

/** Get all rows */
export const dbAll = async (sql, params = []) => {
  if (USE_PG) {
    const result = await pgPool.query(toPgParams(sql), params);
    return result.rows;
  } else {
    return new Promise((resolve, reject) => {
      sqliteDb.all(sql, params, (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  }
};

// ─── Schema Init (PostgreSQL) ────────────────────────────────────────────────
if (USE_PG) {
  await initializePg();
}

async function initializePg() {
  try {
    await pgPool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS categories (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        description TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        UNIQUE(user_id, name)
      );
      CREATE TABLE IF NOT EXISTS items (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        category TEXT NOT NULL,
        quantity INTEGER NOT NULL DEFAULT 0,
        unit_cost REAL NOT NULL,
        selling_price REAL DEFAULT 0,
        supplier TEXT DEFAULT '',
        description TEXT DEFAULT '',
        min_stock_level INTEGER DEFAULT 5,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS transactions (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        item_id INTEGER REFERENCES items(id) ON DELETE SET NULL,
        item_name TEXT NOT NULL,
        type TEXT CHECK(type IN ('PURCHASE','SALE','ADJUSTMENT')) NOT NULL,
        quantity INTEGER NOT NULL,
        unit_price REAL NOT NULL,
        total_price REAL NOT NULL,
        supplier_name TEXT DEFAULT '',
        invoice_ref TEXT DEFAULT '',
        notes TEXT,
        date TIMESTAMPTZ DEFAULT NOW()
      );
    `);
    console.log('PostgreSQL tables verified/created successfully.');
    await seedDefaultData();
  } catch (err) {
    console.error('PostgreSQL init error:', err.message);
  }
}

// ─── Schema Init (SQLite) ────────────────────────────────────────────────────
async function initializeDatabase() {
  try {
    const schemaPath = path.resolve(__dirname, '../schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');
    sqliteDb.exec(schema, async (err) => {
      if (err) { console.error('Schema error:', err); return; }
      console.log('Database tables verified/created successfully.');

      // Incremental migrations (safe to run every time)
      const migrations = [
        "ALTER TABLE transactions ADD COLUMN supplier_name TEXT DEFAULT ''",
        "ALTER TABLE transactions ADD COLUMN invoice_ref TEXT DEFAULT ''",
        "ALTER TABLE items ADD COLUMN selling_price REAL DEFAULT 0",
      ];
      for (const sql of migrations) {
        await new Promise(resolve => {
          sqliteDb.run(sql, (e) => { resolve(); }); // ignore duplicate column errors
        });
      }
      await seedDefaultData();
    });
  } catch (err) {
    console.error('DB init error:', err);
  }
}

// ─── Seed Default Data ────────────────────────────────────────────────────────
async function seedDefaultData() {
  try {
    let admin = await dbGet('SELECT * FROM users WHERE username = ?', ['admin']);
    let adminId;
    if (!admin) {
      const hashedPassword = await bcrypt.hash('admin123', 10);
      const res = await dbRun('INSERT INTO users (username, password) VALUES (?, ?)', ['admin', hashedPassword]);
      adminId = res.id;
      console.log('Default admin user created: admin / admin123');
    } else {
      adminId = admin.id;
    }

    const catCount = await dbGet('SELECT COUNT(*) as count FROM categories WHERE user_id = ?', [adminId]);
    const count = parseInt(catCount?.count ?? 0);
    if (count === 0) {
      const defaults = [
        ['Raw Materials', 'Base ingredients or materials'],
        ['Finished Goods', 'Products ready for sale'],
        ['Office Items', 'Stationery and office needs'],
        ['Tools', 'Equipment and hand tools'],
        ['General', 'Miscellaneous items'],
      ];
      for (const [name, desc] of defaults) {
        await dbRun('INSERT INTO categories (user_id, name, description) VALUES (?, ?, ?)', [adminId, name, desc]);
      }
      console.log('Default categories seeded.');
    }
    console.log('Database initialized. Ready for custom stocks.');
  } catch (err) {
    console.error('Seed error:', err);
  }
}

export default USE_PG ? pgPool : sqliteDb;
