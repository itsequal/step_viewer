import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import modelRoutes from './routes/modelRoutes.js';
import { testConnection } from './config/database.js';

// Load environment variables
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files statically (for direct access if needed)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// API Routes
app.use('/api/models', modelRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ error: 'El archivo es demasiado grande' });
  }
  
  if (err.message.includes('Solo se permiten archivos STEP')) {
    return res.status(400).json({ error: err.message });
  }
  
  res.status(500).json({ error: 'Error interno del servidor' });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint no encontrado' });
});

// Start server
async function startServer() {
  // Test database connection
  const dbConnected = await testConnection();
  
  if (!dbConnected) {
    console.warn('⚠ Starting server without database connection');
    console.warn('  Make sure MySQL is running and credentials are correct');
  }
  
  app.listen(PORT, () => {
    console.log(`
╔════════════════════════════════════════════╗
║     STEP 3D Viewer - Backend Server        ║
╠════════════════════════════════════════════╣
║  Server running on: http://localhost:${PORT}  ║
║  API endpoint: /api/models                 ║
╚════════════════════════════════════════════╝
    `);
  });
}

startServer();

