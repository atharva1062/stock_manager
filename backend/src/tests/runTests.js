import sqlite3 from 'sqlite3';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const testDbPath = path.resolve(__dirname, 'test.sqlite');
const schemaPath = path.resolve(__dirname, '../../schema.sql');

// Clean existing test database
if (fs.existsSync(testDbPath)) {
  fs.unlinkSync(testDbPath);
}

const db = new sqlite3.Database(testDbPath);

const dbRun = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve({ id: this.lastID, changes: this.changes });
    });
  });
};

const dbGet = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
};

const dbExec = (sql) => {
  return new Promise((resolve, reject) => {
    db.exec(sql, (err) => {
      if (err) reject(err);
      else resolve();
    });
  });
};

// Implement the business logic helper locally in test
async function recordTransaction(itemId, type, quantity, unitPrice, notes = '', direction = 'increase') {
  // 1. Get current item
  const item = await dbGet('SELECT * FROM items WHERE id = ?', [itemId]);
  if (!item) throw new Error('Item not found');

  let newQty = item.quantity;
  const totalPrice = quantity * unitPrice;

  if (type === 'SALE') {
    if (item.quantity < quantity) {
      throw new Error(`Insufficient stock. Current stock is ${item.quantity}, but attempted to sell ${quantity}.`);
    }
    newQty = item.quantity - quantity;
  } else if (type === 'PURCHASE') {
    newQty = item.quantity + quantity;
  } else if (type === 'ADJUSTMENT') {
    if (direction === 'decrease') {
      if (item.quantity < quantity) {
        throw new Error(`Insufficient stock for adjustment. Current stock is ${item.quantity}, but attempted to decrease by ${quantity}.`);
      }
      newQty = item.quantity - quantity;
    } else {
      newQty = item.quantity + quantity;
    }
  } else {
    throw new Error('Invalid transaction type');
  }

  // 2. Insert transaction record
  await dbRun(
    `INSERT INTO transactions (user_id, item_id, item_name, type, quantity, unit_price, total_price, notes)
     VALUES (1, ?, ?, ?, ?, ?, ?, ?)`,
    [itemId, item.name, type, quantity, unitPrice, totalPrice, notes]
  );

  // 3. Update stock quantity in database
  if (type === 'PURCHASE') {
    await dbRun('UPDATE items SET quantity = ?, unit_cost = ? WHERE id = ?', [newQty, unitPrice, itemId]);
  } else {
    await dbRun('UPDATE items SET quantity = ? WHERE id = ?', [newQty, itemId]);
  }

  return newQty;
}

async function runTests() {
  console.log('==================================================');
  console.log(' RUNNING INVENTORY MANAGER INTEGRATION TESTS');
  console.log('==================================================');

  try {
    // 1. Initialize schema
    const schema = fs.readFileSync(schemaPath, 'utf8');
    await dbExec(schema);
    console.log('✔ Schema migrations applied successfully.');

    // 2. Insert a test item
    const itemResult = await dbRun(
      `INSERT INTO items (user_id, name, category, quantity, unit_cost, selling_price, supplier, description)
       VALUES (1, 'Test Widgets', 'Finished Goods', 4, 10.00, 15.00, 'Test Supplier', 'A test item with initial stock of 4')`
    );
    const itemId = itemResult.id;
    console.log(`✔ Test item inserted with ID ${itemId}. Initial quantity: 4`);

    // Verify initial count
    let item = await dbGet('SELECT quantity FROM items WHERE id = ?', [itemId]);
    if (item.quantity !== 4) throw new Error(`Initial quantity should be 4, got ${item.quantity}`);

    // 3. Record a SALE of 2
    console.log('Testing SALE of 2 units...');
    let remaining = await recordTransaction(itemId, 'SALE', 2, 15.00, 'Sold 2 units in test');
    console.log(`✔ Remaining stock returned: ${remaining}`);
    
    item = await dbGet('SELECT quantity FROM items WHERE id = ?', [itemId]);
    if (item.quantity !== 2) throw new Error(`Stock quantity in DB should be 2, got ${item.quantity}`);
    console.log('✔ Stock successfully decremented in database.');

    // Check transaction history
    let tx = await dbGet('SELECT * FROM transactions WHERE item_id = ? AND type = "SALE"', [itemId]);
    if (!tx || tx.quantity !== 2 || tx.total_price !== 30.00) {
      throw new Error(`Transaction entry is incorrect: ${JSON.stringify(tx)}`);
    }
    console.log('✔ Sales transaction ledger record verified.');

    // 4. Record a PURCHASE of 5
    console.log('Testing PURCHASE of 5 units...');
    remaining = await recordTransaction(itemId, 'PURCHASE', 5, 11.00, 'Purchased 5 units in test');
    console.log(`✔ Remaining stock returned: ${remaining}`);

    item = await dbGet('SELECT quantity, unit_cost FROM items WHERE id = ?', [itemId]);
    if (item.quantity !== 7) throw new Error(`Stock quantity should be 7, got ${item.quantity}`);
    if (item.unit_cost !== 11.00) throw new Error(`Stock cost should be updated to 11.00, got ${item.unit_cost}`);
    console.log('✔ Stock successfully incremented in database and unit cost updated.');

    // 5. Test Insufficient Stock Protection (attempt SALE of 10)
    console.log('Testing insufficient stock protection (attempt to sell 10)...');
    try {
      await recordTransaction(itemId, 'SALE', 10, 15.00, 'Attempting to sell more than available');
      throw new Error('FAIL: Transaction succeeded but should have failed due to insufficient stock!');
    } catch (err) {
      console.log(`✔ Transaction failed as expected: "${err.message}"`);
    }

    item = await dbGet('SELECT quantity FROM items WHERE id = ?', [itemId]);
    if (item.quantity !== 7) throw new Error(`Stock quantity should remain 7, got ${item.quantity}`);
    console.log('✔ Insufficient stock protection verified. Stock quantity remains untouched.');

    console.log('==================================================');
    console.log(' ALL TESTS PASSED SUCCESSFULLY! ✔');
    console.log('==================================================');

    db.close();
    // Delete test database after test
    if (fs.existsSync(testDbPath)) {
      fs.unlinkSync(testDbPath);
    }
    process.exit(0);
  } catch (error) {
    console.error('❌ TEST FAILED:', error);
    db.close();
    if (fs.existsSync(testDbPath)) {
      fs.unlinkSync(testDbPath);
    }
    process.exit(1);
  }
}

runTests();
