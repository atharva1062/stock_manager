import { dbAll, dbGet, dbRun } from '../db.js';

// Get all items with optional search, filter, and sort
export const getItems = async (req, res) => {
  try {
    const { category, search, sortBy, order } = req.query;
    let sql = 'SELECT * FROM items WHERE user_id = ?';
    const params = [req.user.id];

    if (category) {
      sql += ' AND category = ?';
      params.push(category);
    }

    if (search) {
      sql += ' AND (name LIKE ? OR supplier LIKE ? OR description LIKE ?)';
      const searchParam = `%${search}%`;
      params.push(searchParam, searchParam, searchParam);
    }

    // Sorting
    const allowedSortFields = ['name', 'category', 'quantity', 'unit_cost', 'selling_price', 'created_at'];
    const sortField = allowedSortFields.includes(sortBy) ? sortBy : 'name';
    const sortOrder = order === 'desc' ? 'DESC' : 'ASC';
    sql += ` ORDER BY ${sortField} ${sortOrder}`;

    const items = await dbAll(sql, params);
    res.json(items);
  } catch (error) {
    console.error('Get items error:', error);
    res.status(500).json({ error: 'Failed to retrieve stock items.' });
  }
};

// Get single item
export const getItemById = async (req, res) => {
  const { id } = req.params;
  try {
    const item = await dbGet('SELECT * FROM items WHERE user_id = ? AND id = ?', [req.user.id, id]);
    if (!item) {
      return res.status(404).json({ error: 'Stock item not found.' });
    }
    res.json(item);
  } catch (error) {
    console.error('Get item by ID error:', error);
    res.status(500).json({ error: 'Failed to retrieve stock item.' });
  }
};

// Create a new stock item
export const createItem = async (req, res) => {
  const { name, category, quantity, unit_cost, selling_price, supplier, description, min_stock_level } = req.body;

  // Validation
  if (!name || !category || unit_cost === undefined) {
    return res.status(400).json({ error: 'Name, category, and unit cost are required.' });
  }

  const initialQuantity = parseInt(quantity) !== undefined ? parseInt(quantity) : 0;
  const cost = parseFloat(unit_cost);
  const price = selling_price !== undefined ? parseFloat(selling_price) : 0;
  const minStock = min_stock_level !== undefined ? parseInt(min_stock_level) : 5;

  if (isNaN(initialQuantity) || initialQuantity < 0 || isNaN(cost) || cost < 0 || isNaN(minStock) || minStock < 0) {
    return res.status(400).json({ error: 'Quantity, cost, and minimum stock level must be non-negative numbers.' });
  }

  try {
    // Insert item
    const result = await dbRun(
      `INSERT INTO items (user_id, name, category, quantity, unit_cost, selling_price, supplier, description, min_stock_level)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.user.id, name, category, initialQuantity, cost, price, supplier || '', description || '', minStock]
    );

    const itemId = result.id;

    // Create automatic PURCHASE transaction if initial stock is > 0
    if (initialQuantity > 0) {
      await dbRun(
        `INSERT INTO transactions (user_id, item_id, item_name, type, quantity, unit_price, total_price, notes)
         VALUES (?, ?, ?, 'PURCHASE', ?, ?, ?, ?)`,
        [req.user.id, itemId, name, initialQuantity, cost, initialQuantity * cost, 'Initial stock on item creation']
      );
    }

    const newItem = await dbGet('SELECT * FROM items WHERE user_id = ? AND id = ?', [req.user.id, itemId]);
    res.status(201).json(newItem);
  } catch (error) {
    console.error('Create item error:', error);
    res.status(500).json({ error: 'Failed to create stock item.' });
  }
};

// Update an existing item
export const updateItem = async (req, res) => {
  const { id } = req.params;
  const { name, category, quantity, unit_cost, selling_price, supplier, description, min_stock_level } = req.body;

  if (!name || !category || unit_cost === undefined) {
    return res.status(400).json({ error: 'Name, category, and unit cost are required.' });
  }

  const newQty = parseInt(quantity) !== undefined ? parseInt(quantity) : 0;
  const cost = parseFloat(unit_cost);
  const price = selling_price !== undefined ? parseFloat(selling_price) : 0;
  const minStock = min_stock_level !== undefined ? parseInt(min_stock_level) : 5;

  if (isNaN(newQty) || newQty < 0 || isNaN(cost) || cost < 0 || isNaN(minStock) || minStock < 0) {
    return res.status(400).json({ error: 'Quantity, cost, and minimum stock level must be non-negative numbers.' });
  }

  try {
    const existingItem = await dbGet('SELECT * FROM items WHERE user_id = ? AND id = ?', [req.user.id, id]);
    if (!existingItem) {
      return res.status(404).json({ error: 'Stock item not found.' });
    }

    // Update item
    await dbRun(
      `UPDATE items 
       SET name = ?, category = ?, quantity = ?, unit_cost = ?, selling_price = ?, supplier = ?, description = ?, min_stock_level = ?, updated_at = CURRENT_TIMESTAMP
       WHERE user_id = ? AND id = ?`,
      [name, category, newQty, cost, price, supplier || '', description || '', minStock, req.user.id, id]
    );

    // If quantity was updated directly, record an ADJUSTMENT transaction in history
    const qtyDifference = newQty - existingItem.quantity;
    if (qtyDifference !== 0) {
      const type = 'ADJUSTMENT';
      const absQty = Math.abs(qtyDifference);
      const unitVal = qtyDifference > 0 ? cost : price;
      const direction = qtyDifference > 0 ? 'increased' : 'decreased';
      await dbRun(
        `INSERT INTO transactions (user_id, item_id, item_name, type, quantity, unit_price, total_price, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [req.user.id, id, name, type, absQty, unitVal, absQty * unitVal, `Manual quantity adjustment: ${direction} from ${existingItem.quantity} to ${newQty}`]
      );
    }

    const updatedItem = await dbGet('SELECT * FROM items WHERE user_id = ? AND id = ?', [req.user.id, id]);
    res.json(updatedItem);
  } catch (error) {
    console.error('Update item error:', error);
    res.status(500).json({ error: 'Failed to update stock item.' });
  }
};

// Delete item
export const deleteItem = async (req, res) => {
  const { id } = req.params;
  try {
    const item = await dbGet('SELECT * FROM items WHERE user_id = ? AND id = ?', [req.user.id, id]);
    if (!item) {
      return res.status(404).json({ error: 'Stock item not found.' });
    }

    // Delete item from db. Foreign keys handle setting item_id in transactions to NULL.
    await dbRun('DELETE FROM items WHERE user_id = ? AND id = ?', [req.user.id, id]);
    res.json({ message: 'Stock item deleted successfully.' });
  } catch (error) {
    console.error('Delete item error:', error);
    res.status(500).json({ error: 'Failed to delete stock item.' });
  }
};
