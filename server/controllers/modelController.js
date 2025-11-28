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

// =============================================
// Face Colors - Persistent color per face
// =============================================

// Get all face colors for a model
export async function getFaceColors(req, res) {
  try {
    const { id } = req.params;
    
    // Check if model exists
    const [modelRows] = await pool.execute('SELECT id FROM models WHERE id = ?', [id]);
    if (modelRows.length === 0) {
      return res.status(404).json({ error: 'Modelo no encontrado' });
    }

    const [rows] = await pool.execute(
      'SELECT face_index, color FROM face_colors WHERE model_id = ?',
      [id]
    );

    // Convert to object for easier frontend use: { faceIndex: color }
    const colors = {};
    for (const row of rows) {
      colors[row.face_index] = row.color;
    }

    res.json(colors);
  } catch (error) {
    console.error('Error fetching face colors:', error);
    res.status(500).json({ error: 'Error al obtener los colores' });
  }
}

// Set color for a specific face
export async function setFaceColor(req, res) {
  try {
    const { id, faceIndex } = req.params;
    const { color } = req.body;

    // Validate color format
    if (!color || !/^#[0-9A-Fa-f]{6}$/.test(color)) {
      return res.status(400).json({ error: 'Formato de color inválido. Use formato hex (#RRGGBB)' });
    }

    // Check if model exists
    const [modelRows] = await pool.execute('SELECT id FROM models WHERE id = ?', [id]);
    if (modelRows.length === 0) {
      return res.status(404).json({ error: 'Modelo no encontrado' });
    }

    // Upsert face color
    await pool.execute(
      `INSERT INTO face_colors (model_id, face_index, color) 
       VALUES (?, ?, ?) 
       ON DUPLICATE KEY UPDATE color = VALUES(color)`,
      [id, parseInt(faceIndex), color]
    );

    res.json({ 
      message: 'Color guardado exitosamente',
      faceIndex: parseInt(faceIndex),
      color 
    });
  } catch (error) {
    console.error('Error setting face color:', error);
    res.status(500).json({ error: 'Error al guardar el color' });
  }
}

// Delete color for a specific face (reset to default)
export async function deleteFaceColor(req, res) {
  try {
    const { id, faceIndex } = req.params;

    await pool.execute(
      'DELETE FROM face_colors WHERE model_id = ? AND face_index = ?',
      [id, parseInt(faceIndex)]
    );

    res.json({ message: 'Color eliminado exitosamente' });
  } catch (error) {
    console.error('Error deleting face color:', error);
    res.status(500).json({ error: 'Error al eliminar el color' });
  }
}

// Reset all face colors for a model
export async function resetFaceColors(req, res) {
  try {
    const { id } = req.params;

    // Check if model exists
    const [modelRows] = await pool.execute('SELECT id FROM models WHERE id = ?', [id]);
    if (modelRows.length === 0) {
      return res.status(404).json({ error: 'Modelo no encontrado' });
    }

    await pool.execute('DELETE FROM face_colors WHERE model_id = ?', [id]);

    res.json({ message: 'Todos los colores han sido restablecidos' });
  } catch (error) {
    console.error('Error resetting face colors:', error);
    res.status(500).json({ error: 'Error al restablecer los colores' });
  }
}

