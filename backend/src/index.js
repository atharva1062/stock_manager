import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import os from 'os';
import fs from 'fs';
import { fileURLToPath } from 'url';

// Import routes
import authRoutes from './routes/auth.js';
import itemRoutes from './routes/items.js';
import transactionRoutes from './routes/transactions.js';
import categoryRoutes from './routes/categories.js';
import { initDb } from './db.js';

// Load environment variables
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS for all origins (needed for LAN + internet tunnel access)
app.use(cors({ origin: '*' }));
app.use(express.json());

// Mount API routes
app.use('/api/auth', authRoutes);
app.use('/api/items', itemRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/categories', categoryRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Stock Manager API is running smoothly.', timestamp: new Date() });
});

// Tunnel URL endpoint — reads .tunnel-url written by start-public.js
app.get('/api/tunnel-url', (req, res) => {
  const tunnelFile = path.resolve(__dirname, '../../.tunnel-url');
  const localIP    = getLocalNetworkIP();
  const localUrl   = `http://${localIP}:5173`;
  try {
    if (fs.existsSync(tunnelFile)) {
      const publicUrl = fs.readFileSync(tunnelFile, 'utf8').trim();
      res.json({ publicUrl, localUrl, mode: 'public' });
    } else {
      res.json({ publicUrl: null, localUrl, mode: 'local' });
    }
  } catch {
    res.json({ publicUrl: null, localUrl, mode: 'local' });
  }
});

// Serve compiled frontend static files (production)
const frontendDistPath = path.resolve(__dirname, '../../frontend/dist');
app.use(express.static(frontendDistPath));

// Fallback to React SPA index.html for non-API client routes
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) {
    return next();
  }
  res.sendFile(path.resolve(frontendDistPath, 'index.html'), (err) => {
    if (err) {
      res.status(200).send('Stock Manager API is active. Frontend is running in dev mode separately.');
    }
  });
});

// Helper: get local network IP
function getLocalNetworkIP() {
  const ifaces = os.networkInterfaces();
  for (const name of Object.keys(ifaces)) {
    for (const iface of ifaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) return iface.address;
    }
  }
  return 'localhost';
}

// Initialize database then start server
initDb()
  .then(() => {
    app.listen(PORT, '0.0.0.0', () => {
      const localIP = getLocalNetworkIP();
      console.log(`==================================================`);
      console.log(` Stock Manager Backend`);
      console.log(`  Local:   http://localhost:${PORT}`);
      console.log(`  Network: http://${localIP}:${PORT}`);
      console.log(`==================================================`);
      console.log(`  Open on mobile/network: http://${localIP}:${PORT}\n`);
    });
  })
  .catch((err) => {
    console.error('Failed to initialize database:', err);
    process.exit(1);
  });
