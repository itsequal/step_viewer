import express from 'express';
import upload from '../middleware/upload.js';
import {
  uploadModel,
  getAllModels,
  getModelById,
  getModelFile,
  deleteModel,
  updateModel,
  getFaceColors,
  setFaceColor,
  deleteFaceColor,
  resetFaceColors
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

// =============================================
// Face Colors Routes
// =============================================

// GET /api/models/:id/colors - Get all face colors for a model
router.get('/:id/colors', getFaceColors);

// PUT /api/models/:id/faces/:faceIndex/color - Set color for a face
router.put('/:id/faces/:faceIndex/color', setFaceColor);

// DELETE /api/models/:id/faces/:faceIndex/color - Reset a face color
router.delete('/:id/faces/:faceIndex/color', deleteFaceColor);

// DELETE /api/models/:id/colors - Reset all face colors
router.delete('/:id/colors', resetFaceColors);

export default router;

