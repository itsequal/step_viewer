import pool from '../config/database.js';
import path from 'path';
import fs from 'fs/promises';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Upload a new model
export async function uploadModel(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No se proporcionó ningún archivo' });
    }

    const { originalname, filename, size } = req.file;
    const name = req.body.name || path.parse(originalname).name;
    const description = req.body.description || '';
    const filePath = filename;

    const [result] = await pool.execute(
      'INSERT INTO models (name, original_filename, file_path, file_size, description) VALUES (?, ?, ?, ?, ?)',
      [name, originalname, filePath, size, description]
    );

    const [rows] = await pool.execute('SELECT * FROM models WHERE id = ?', [result.insertId]);

    res.status(201).json({
      message: 'Modelo subido exitosamente',
      model: rows[0]
    });
  } catch (error) {
    console.error('Error uploading model:', error);
    res.status(500).json({ error: 'Error al subir el modelo' });
  }
}

// Get all models
export async function getAllModels(req, res) {
  try {
    const [rows] = await pool.execute(
      'SELECT id, name, original_filename, file_size, description, uploaded_at FROM models ORDER BY uploaded_at DESC'
    );
    res.json(rows);
  } catch (error) {
    console.error('Error fetching models:', error);
    res.status(500).json({ error: 'Error al obtener los modelos' });
  }
}

// Get a single model by ID
export async function getModelById(req, res) {
  try {
    const { id } = req.params;
    const [rows] = await pool.execute('SELECT * FROM models WHERE id = ?', [id]);

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Modelo no encontrado' });
    }

    res.json(rows[0]);
  } catch (error) {
    console.error('Error fetching model:', error);
    res.status(500).json({ error: 'Error al obtener el modelo' });
  }
}

// Get model file (download/stream)
export async function getModelFile(req, res) {
  try {
    const { id } = req.params;
    const [rows] = await pool.execute('SELECT * FROM models WHERE id = ?', [id]);

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Modelo no encontrado' });
    }

    const model = rows[0];
    const filePath = path.join(__dirname, '..', 'uploads', model.file_path);

    // Check if file exists
    try {
      await fs.access(filePath);
    } catch {
      return res.status(404).json({ error: 'Archivo no encontrado en el servidor' });
    }

    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${model.original_filename}"`);
    res.sendFile(filePath);
  } catch (error) {
    console.error('Error serving file:', error);
    res.status(500).json({ error: 'Error al servir el archivo' });
  }
}

// Delete a model
export async function deleteModel(req, res) {
  try {
    const { id } = req.params;
    
    // Get model info first
    const [rows] = await pool.execute('SELECT * FROM models WHERE id = ?', [id]);
    
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Modelo no encontrado' });
    }

    const model = rows[0];
    const filePath = path.join(__dirname, '..', 'uploads', model.file_path);

    // Delete from database
    await pool.execute('DELETE FROM models WHERE id = ?', [id]);

    // Delete file from disk
    try {
      await fs.unlink(filePath);
    } catch (err) {
      console.warn('Could not delete file:', err.message);
    }

    res.json({ message: 'Modelo eliminado exitosamente' });
  } catch (error) {
    console.error('Error deleting model:', error);
    res.status(500).json({ error: 'Error al eliminar el modelo' });
  }
}

// Update model metadata
export async function updateModel(req, res) {
  try {
    const { id } = req.params;
    const { name, description } = req.body;

    const [result] = await pool.execute(
      'UPDATE models SET name = COALESCE(?, name), description = COALESCE(?, description) WHERE id = ?',
      [name, description, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Modelo no encontrado' });
    }

    const [rows] = await pool.execute('SELECT * FROM models WHERE id = ?', [id]);
    res.json(rows[0]);
  } catch (error) {
    console.error('Error updating model:', error);
    res.status(500).json({ error: 'Error al actualizar el modelo' });
  }
}

