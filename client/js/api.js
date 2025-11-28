// API Service - Communication with backend

const API_BASE = '/api';

/**
 * Fetch all models from the server
 * @returns {Promise<Array>} List of models
 */
export async function fetchModels() {
  const response = await fetch(`${API_BASE}/models`);
  if (!response.ok) {
    throw new Error('Error al cargar los modelos');
  }
  return response.json();
}

/**
 * Fetch a single model by ID
 * @param {number} id - Model ID
 * @returns {Promise<Object>} Model data
 */
export async function fetchModelById(id) {
  const response = await fetch(`${API_BASE}/models/${id}`);
  if (!response.ok) {
    throw new Error('Modelo no encontrado');
  }
  return response.json();
}

/**
 * Get the URL for downloading a model file
 * @param {number} id - Model ID
 * @returns {string} File URL
 */
export function getModelFileUrl(id) {
  return `${API_BASE}/models/${id}/file`;
}

/**
 * Upload a new model
 * @param {File} file - STEP file
 * @param {Object} metadata - Model metadata (name, description)
 * @param {Function} onProgress - Progress callback
 * @returns {Promise<Object>} Created model
 */
export async function uploadModel(file, metadata = {}, onProgress = null) {
  const formData = new FormData();
  formData.append('file', file);
  
  if (metadata.name) {
    formData.append('name', metadata.name);
  }
  if (metadata.description) {
    formData.append('description', metadata.description);
  }

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    
    xhr.open('POST', `${API_BASE}/models/upload`);
    
    // Progress tracking
    if (onProgress) {
      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable) {
          const percent = Math.round((e.loaded / e.total) * 100);
          onProgress(percent);
        }
      });
    }
    
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const response = JSON.parse(xhr.responseText);
          resolve(response);
        } catch {
          reject(new Error('Error al procesar respuesta'));
        }
      } else {
        try {
          const error = JSON.parse(xhr.responseText);
          reject(new Error(error.error || 'Error al subir el archivo'));
        } catch {
          reject(new Error('Error al subir el archivo'));
        }
      }
    };
    
    xhr.onerror = () => reject(new Error('Error de conexión'));
    xhr.send(formData);
  });
}

/**
 * Delete a model
 * @param {number} id - Model ID
 * @returns {Promise<Object>} Response
 */
export async function deleteModel(id) {
  const response = await fetch(`${API_BASE}/models/${id}`, {
    method: 'DELETE'
  });
  
  if (!response.ok) {
    throw new Error('Error al eliminar el modelo');
  }
  
  return response.json();
}

/**
 * Update model metadata
 * @param {number} id - Model ID
 * @param {Object} data - Updated data
 * @returns {Promise<Object>} Updated model
 */
export async function updateModel(id, data) {
  const response = await fetch(`${API_BASE}/models/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(data)
  });
  
  if (!response.ok) {
    throw new Error('Error al actualizar el modelo');
  }
  
  return response.json();
}

/**
 * Fetch model file as ArrayBuffer (for 3D loading)
 * @param {number} id - Model ID
 * @returns {Promise<ArrayBuffer>} File data
 */
export async function fetchModelFile(id) {
  const response = await fetch(getModelFileUrl(id));
  
  if (!response.ok) {
    throw new Error('Error al cargar el archivo del modelo');
  }
  
  return response.arrayBuffer();
}

// =============================================
// Face Colors API
// =============================================

/**
 * Get all face colors for a model
 * @param {number} modelId - Model ID
 * @returns {Promise<Object>} Object with faceIndex: color pairs
 */
export async function fetchFaceColors(modelId) {
  const response = await fetch(`${API_BASE}/models/${modelId}/colors`);
  
  if (!response.ok) {
    throw new Error('Error al cargar los colores');
  }
  
  return response.json();
}

/**
 * Set color for a specific face
 * @param {number} modelId - Model ID
 * @param {number} faceIndex - Face index
 * @param {string} color - Hex color (#RRGGBB)
 * @returns {Promise<Object>} Response
 */
export async function setFaceColor(modelId, faceIndex, color) {
  const response = await fetch(`${API_BASE}/models/${modelId}/faces/${faceIndex}/color`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ color })
  });
  
  if (!response.ok) {
    throw new Error('Error al guardar el color');
  }
  
  return response.json();
}

/**
 * Delete color for a specific face
 * @param {number} modelId - Model ID
 * @param {number} faceIndex - Face index
 * @returns {Promise<Object>} Response
 */
export async function deleteFaceColor(modelId, faceIndex) {
  const response = await fetch(`${API_BASE}/models/${modelId}/faces/${faceIndex}/color`, {
    method: 'DELETE'
  });
  
  if (!response.ok) {
    throw new Error('Error al eliminar el color');
  }
  
  return response.json();
}

/**
 * Reset all face colors for a model
 * @param {number} modelId - Model ID
 * @returns {Promise<Object>} Response
 */
export async function resetAllFaceColors(modelId) {
  const response = await fetch(`${API_BASE}/models/${modelId}/colors`, {
    method: 'DELETE'
  });
  
  if (!response.ok) {
    throw new Error('Error al restablecer los colores');
  }
  
  return response.json();
}

