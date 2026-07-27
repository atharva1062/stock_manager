import { dbAll, dbGet, dbRun } from '../db.js';

// Get transaction history for a specific item
export const getItemHistory = async (req, res) => {
  const { id } = req.params;
  try {
    const item = await dbGet('SELECT * FROM items WHERE user_id = ? AND id = ?', [req.user.id, id]);
    if (!item) return res.status(404).json({ error: 'Item not found.' });
    const history = await dbAll(
      'SELECT * FROM transactions WHERE user_id = ? AND item_id = ? ORDER BY date DESC',
      [req.user.id, id]
    );
    res.json({ item, history });
  } catch (error) {
    console.error('Get item history error:', error);
    res.status(500).json({ error: 'Failed to retrieve item history.' });
  }
};

// Get all transactions
export const getTransactions = async (req, res) => {
  try {
    const transactions = await dbAll('SELECT * FROM transactions WHERE user_id = ? ORDER BY date DESC', [req.user.id]);
    res.json(transactions);
  } catch (error) {
    console.error('Get transactions error:', error);
    res.status(500).json({ error: 'Failed to retrieve transactions ledger.' });
  }
};

// Record a new transaction (SALE, PURCHASE, ADJUSTMENT)
export const createTransaction = async (req, res) => {
  const { item_id, type, quantity, unit_price, notes, direction, supplier_name, invoice_ref } = req.body;

  // Validation
  if (!item_id || !type || !quantity || unit_price === undefined) {
    return res.status(400).json({ error: 'Item ID, type (SALE, PURCHASE, ADJUSTMENT), quantity, and unit price are required.' });
  }

  const qty = parseInt(quantity);
  const price = parseFloat(unit_price);

  if (isNaN(qty) || qty <= 0) {
    return res.status(400).json({ error: 'Quantity must be a positive integer.' });
  }
  if (isNaN(price) || price < 0) {
    return res.status(400).json({ error: 'Unit price must be a non-negative number.' });
  }

  try {
    // Check if item exists (must belong to current user)
    const item = await dbGet('SELECT * FROM items WHERE user_id = ? AND id = ?', [req.user.id, item_id]);
    if (!item) {
      return res.status(404).json({ error: 'Stock item not found.' });
    }

    let newQty = item.quantity;
    const total_price = qty * price;

    if (type === 'SALE') {
      if (item.quantity < qty) {
        return res.status(400).json({ error: `Insufficient stock. Current stock is ${item.quantity}, but you attempted to sell ${qty}.` });
      }
      newQty = item.quantity - qty;
    } else if (type === 'PURCHASE') {
      newQty = item.quantity + qty;
    } else if (type === 'ADJUSTMENT') {
      const adjustDir = direction || 'increase'; // Default adjustment increases stock
      if (adjustDir === 'decrease') {
        if (item.quantity < qty) {
          return res.status(400).json({ error: `Insufficient stock for adjustment. Current stock is ${item.quantity}, but you attempted to decrease by ${qty}.` });
        }
        newQty = item.quantity - qty;
      } else {
        newQty = item.quantity + qty;
      }
    } else {
      return res.status(400).json({ error: 'Invalid transaction type. Must be SALE, PURCHASE, or ADJUSTMENT.' });
    }

    // Insert transaction
    await dbRun(
      `INSERT INTO transactions (user_id, item_id, item_name, type, quantity, unit_price, total_price, supplier_name, invoice_ref, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.user.id, item_id, item.name, type, qty, price, total_price, supplier_name || '', invoice_ref || '', notes || '']
    );

    // Update item quantity in database
    // If it's a PURCHASE, we also update the item's unit_cost to reflect the new purchase cost
    if (type === 'PURCHASE') {
      await dbRun(
        'UPDATE items SET quantity = ?, unit_cost = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ? AND id = ?',
        [newQty, price, req.user.id, item_id]
      );
    } else {
      await dbRun(
        'UPDATE items SET quantity = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ? AND id = ?',
        [newQty, req.user.id, item_id]
      );
    }

    const updatedItem = await dbGet('SELECT * FROM items WHERE user_id = ? AND id = ?', [req.user.id, item_id]);
    res.status(201).json({
      message: 'Transaction recorded successfully.',
      item: updatedItem
    });
  } catch (error) {
    console.error('Create transaction error:', error);
    res.status(500).json({ error: 'Failed to record transaction.' });
  }
};
