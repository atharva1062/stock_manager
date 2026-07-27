import { dbAll, dbGet, dbRun } from '../db.js';

// Get all categories
export const getCategories = async (req, res) => {
  try {
    const categories = await dbAll('SELECT * FROM categories WHERE user_id = ? ORDER BY name ASC', [req.user.id]);
    res.json(categories);
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({ error: 'Failed to retrieve categories.' });
  }
};

// Create a new category
export const createCategory = async (req, res) => {
  const { name, description } = req.body;

  if (!name) {
    return res.status(400).json({ error: 'Category name is required.' });
  }

  const trimmedName = name.trim();

  try {
    const existing = await dbGet('SELECT * FROM categories WHERE user_id = ? AND name = ?', [req.user.id, trimmedName]);
    if (existing) {
      return res.status(400).json({ error: 'Category already exists.' });
    }

    const result = await dbRun(
      'INSERT INTO categories (user_id, name, description) VALUES (?, ?, ?)',
      [req.user.id, trimmedName, description || '']
    );

    const newCategory = await dbGet('SELECT * FROM categories WHERE user_id = ? AND id = ?', [req.user.id, result.id]);
    res.status(201).json(newCategory);
  } catch (error) {
    console.error('Create category error:', error);
    res.status(500).json({ error: 'Failed to create category.' });
  }
};

// Delete a category
export const deleteCategory = async (req, res) => {
  const { id } = req.params;

  try {
    const category = await dbGet('SELECT * FROM categories WHERE user_id = ? AND id = ?', [req.user.id, id]);
    if (!category) {
      return res.status(404).json({ error: 'Category not found.' });
    }

    // Safety check: Prevent deleting categories that have active items associated with them
    const itemsCount = await dbGet('SELECT COUNT(*) as count FROM items WHERE user_id = ? AND category = ?', [req.user.id, category.name]);
    if (itemsCount.count > 0) {
      return res.status(400).json({
        error: `Cannot delete category. There are ${itemsCount.count} stock items belonging to this category. Please reassign those items first.`
      });
    }

    await dbRun('DELETE FROM categories WHERE user_id = ? AND id = ?', [req.user.id, id]);
    res.json({ message: 'Category deleted successfully.' });
  } catch (error) {
    console.error('Delete category error:', error);
    res.status(500).json({ error: 'Failed to delete category.' });
  }
};
