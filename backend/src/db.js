import sqlite3 from 'sqlite3';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let dbPath;

if (process.env.SQLITE_DB_PATH) {
  dbPath = process.env.SQLITE_DB_PATH;
  const dbDir = path.dirname(dbPath);
  if (!fs.existsSync(dbDir)) {
    try {
      fs.mkdirSync(dbDir, { recursive: true });
    } catch (err) {
      console.error(`Failed to create custom database directory at ${dbDir}:`, err.message);
    }
  }
} else {
  // Database directory (Cross-platform: Windows C drive or local data directory for Linux/Render)
  const dbDir = process.platform === 'win32' ? 'C:\\stock_manager_db' : path.resolve(__dirname, '../data');
  if (!fs.existsSync(dbDir)) {
    try {
      fs.mkdirSync(dbDir, { recursive: true });
      console.log(`Created database directory at: ${dbDir}`);
    } catch (err) {
      console.error(`Failed to create database directory at ${dbDir}, falling back to project folder:`, err.message);
    }
  }

  dbPath = fs.existsSync(dbDir)
    ? path.join(dbDir, 'database.sqlite')
    : path.resolve(__dirname, '../database.sqlite');
}

const schemaPath = path.resolve(__dirname, '../schema.sql');

// Initialize database
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database:', err);
  } else {
    console.log('Connected to the SQLite database.');
    initializeDatabase();
  }
});

// Helper to run query and return Promise
export const dbRun = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve({ id: this.lastID, changes: this.changes });
    });
  });
};

// Helper to get single row
export const dbGet = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
};

// Helper to get all rows
export const dbAll = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
};

async function initializeDatabase() {
  try {
    // Check if user_id column exists by running a simple query
    let needsFullRebuild = false;
    try {
      await new Promise((resolve) => {
        db.get('SELECT user_id FROM items LIMIT 1', (err) => {
          if (err && err.message.includes('no such column')) {
            needsFullRebuild = true;
          }
          resolve();
        });
      });
    } catch (e) {
      // If table doesn't exist, it's fine, schema will handle it
    }

    if (needsFullRebuild) {
      console.log('Old schema detected. Rebuilding database tables to support account isolation...');
      await new Promise((resolve, reject) => {
        db.serialize(() => {
          db.run('DROP TABLE IF EXISTS transactions');
          db.run('DROP TABLE IF EXISTS items');
          db.run('DROP TABLE IF EXISTS categories');
          db.run('DROP TABLE IF EXISTS users', (err) => {
            if (err) reject(err);
            else resolve();
          });
        });
      });
      console.log('Old tables dropped successfully.');
    }

    const schema = fs.readFileSync(schemaPath, 'utf8');
    db.exec(schema, async (err) => {
      if (err) {
        console.error('Error running schema:', err);
        return;
      }
      console.log('Database tables verified/created successfully.');

      // Run incremental column migrations (safe to run every time - SQLite ignores errors for existing columns)
      const columnMigrations = [
        "ALTER TABLE transactions ADD COLUMN supplier_name TEXT DEFAULT ''",
        "ALTER TABLE transactions ADD COLUMN invoice_ref TEXT DEFAULT ''",
        "ALTER TABLE items ADD COLUMN selling_price REAL DEFAULT 0",
      ];
      for (const sql of columnMigrations) {
        await new Promise((resolve) => {
          db.run(sql, (migrErr) => {
            // Ignore "duplicate column" errors - expected if column already exists
            if (migrErr && !migrErr.message.includes('duplicate column name')) {
              console.warn('Migration warning:', migrErr.message);
            }
            resolve();
          });
        });
      }

      await seedDefaultData();
    });
  } catch (error) {
    console.error('Failed to read schema or initialize database:', error);
  }
}


async function seedDefaultData() {
  try {
    // Check if admin user exists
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

    // Check if we have categories for admin, seed default if empty
    const categoriesCount = await dbGet('SELECT COUNT(*) as count FROM categories WHERE user_id = ?', [adminId]);
    if (categoriesCount.count === 0) {
      const defaultCategories = [
        ['Raw Materials', 'Base ingredients or materials for production'],
        ['Finished Goods', 'Products ready for sale to customers'],
        ['Office Items', 'Stationery, paper, and general office needs'],
        ['Tools', 'Equipment and hand tools used in operations'],
        ['Custom', 'General miscellaneous items']
      ];
      for (const [name, desc] of defaultCategories) {
        await dbRun('INSERT INTO categories (user_id, name, description) VALUES (?, ?, ?)', [adminId, name, desc]);
      }
      console.log('Default categories seeded for admin.');
    }

    // Seeding of items and transactions removed to allow users to create their own stocks from scratch.
    console.log('Database initialized empty (no mock products seeded). Ready for custom stocks.');
  } catch (err) {
    console.error('Error seeding default data:', err);
  }
}

export default db;
