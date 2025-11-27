import express from 'express';
import upload from '../middleware/upload.js';
import {
  uploadModel,
  getAllModels,
  getModelById,
  getModelFile,
  deleteModel,
  updateModel
} from '../controllers/modelController.js';

const router = express.Router();

// POST /api/models/upload - Upload a new model
router.post('/upload', upload.single('file'), uploadModel);

// GET /api/models - Get all models
router.get('/', getAllModels);

// GET /api/models/:id - Get a single model
router.get('/:id', getModelById);

// GET /api/models/:id/file - Download/stream model file
router.get('/:id/file', getModelFile);

// PUT /api/models/:id - Update model metadata
router.put('/:id', updateModel);

// DELETE /api/models/:id - Delete a model
router.delete('/:id', deleteModel);

export default router;

