import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { dbGet, dbRun } from '../db.js';

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key-12345';

export const login = async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required.' });
  }

  try {
    const user = await dbGet('SELECT * FROM users WHERE username = ?', [username]);
    if (!user) {
      return res.status(401).json({ error: 'Invalid username or password.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid username or password.' });
    }

    const token = jwt.sign(
      { id: user.id, username: user.username },
      JWT_SECRET,
      { expiresIn: '30d' }
    );

    res.json({
      message: 'Login successful.',
      token,
      user: { id: user.id, username: user.username }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error during login.' });
  }
};

export const register = async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required.' });
  }

  const trimmedUsername = username.trim();
  if (trimmedUsername.length < 3) {
    return res.status(400).json({ error: 'Username must be at least 3 characters long.' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
  }

  try {
    const existingUser = await dbGet('SELECT * FROM users WHERE username = ?', [trimmedUsername]);
    if (existingUser) {
      return res.status(400).json({ error: 'Username is already taken.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await dbRun('INSERT INTO users (username, password) VALUES (?, ?)', [trimmedUsername, hashedPassword]);
    const userId = result.id;

    // Seed default categories for this user
    const defaultCategories = [
      ['Raw Materials', 'Base ingredients or materials for production'],
      ['Finished Goods', 'Products ready for sale to customers'],
      ['Office Items', 'Stationery, paper, and general office needs'],
      ['Tools', 'Equipment and hand tools used in operations'],
      ['Custom', 'General miscellaneous items']
    ];
    for (const [name, desc] of defaultCategories) {
      await dbRun('INSERT INTO categories (user_id, name, description) VALUES (?, ?, ?)', [userId, name, desc]);
    }

    // Sign token for immediate login
    const token = jwt.sign(
      { id: userId, username: trimmedUsername },
      JWT_SECRET,
      { expiresIn: '30d' }
    );

    res.status(201).json({
      message: 'Registration successful.',
      token,
      user: { id: result.id, username: trimmedUsername }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Internal server error during registration.' });
  }
};

