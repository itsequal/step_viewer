// Main Application Entry Point

import { fetchModels, fetchModelFile, deleteModel, getModelFileUrl, fetchFaceColors, setFaceColor as saveFaceColor, resetAllFaceColors } from './api.js';
import { initUpload, formatFileSize } from './upload.js';
import Viewer3D from './viewer.js';
import { loadSTEPFile, preloadOCCT } from './stepLoader.js';

// State
let models = [];
let selectedModelId = null;
let viewer = null;
let faceSelectionMode = false;
let currentSelectedFaceIndex = null;

// DOM Elements
const modelList = document.getElementById('modelList');
const modelCount = document.getElementById('modelCount');
const searchInput = document.getElementById('searchInput');
const viewerContainer = document.getElementById('viewerContainer');
const viewerPlaceholder = document.getElementById('viewerPlaceholder');
const viewer3DCanvas = document.getElementById('viewer3D');
const loadingOverlay = document.getElementById('loadingOverlay');
const modelInfo = document.getElementById('modelInfo');
const toastContainer = document.getElementById('toastContainer');

// Toolbar buttons
const resetViewBtn = document.getElementById('resetViewBtn');
const toggleWireframeBtn = document.getElementById('toggleWireframeBtn');
const toggleGridBtn = document.getElementById('toggleGridBtn');
const modelColorPicker = document.getElementById('modelColorPicker');
const resetColorBtn = document.getElementById('resetColorBtn');
const presetColors = document.querySelectorAll('.preset-color');
const toggleFaceSelectBtn = document.getElementById('toggleFaceSelectBtn');

// Face color popup elements
const faceColorPopup = document.getElementById('faceColorPopup');
const faceIndexDisplay = document.getElementById('faceIndexDisplay');
const faceColorInput = document.getElementById('faceColorInput');
const closeFacePopupBtn = document.getElementById('closeFacePopupBtn');
const resetFaceColorBtn = document.getElementById('resetFaceColorBtn');
const applyFaceColorBtn = document.getElementById('applyFaceColorBtn');
const facePresetColors = document.querySelectorAll('.face-preset');

/**
 * Initialize the application
 */
async function init() {
  // Initialize 3D viewer
  viewer = new Viewer3D(viewer3DCanvas, viewerContainer);
  
  // Preload OCCT module
  preloadOCCT();
  
  // Initialize upload module
  initUpload(handleUploadComplete, showToast);
  
  // Load models list
  await loadModels();
  
  // Setup search
  searchInput.addEventListener('input', handleSearch);
  
  // Setup toolbar
  resetViewBtn.addEventListener('click', () => viewer.resetView());
  
  toggleWireframeBtn.addEventListener('click', () => {
    toggleWireframeBtn.classList.toggle('active');
    viewer.setWireframe(toggleWireframeBtn.classList.contains('active'));
  });
  
  toggleGridBtn.addEventListener('click', () => {
    toggleGridBtn.classList.toggle('active');
    viewer.setGridVisible(toggleGridBtn.classList.contains('active'));
  });
  
  // Color picker - custom color
  modelColorPicker.addEventListener('input', (e) => {
    viewer.setModelColor(e.target.value);
  });
  
  // Reset color button
  resetColorBtn.addEventListener('click', () => {
    viewer.resetModelColor();
    modelColorPicker.value = '#00d4ff';
  });
  
  // Preset color buttons
  presetColors.forEach(btn => {
    btn.addEventListener('click', () => {
      const color = btn.dataset.color;
      viewer.setModelColor(color);
      modelColorPicker.value = color;
    });
  });
  
  // Face selection mode toggle
  toggleFaceSelectBtn.addEventListener('click', toggleFaceSelectionMode);
  
  // Face color popup events
  closeFacePopupBtn.addEventListener('click', closeFaceColorPopup);
  applyFaceColorBtn.addEventListener('click', applyFaceColor);
  resetFaceColorBtn.addEventListener('click', resetCurrentFaceColor);
  
  // Face color input change
  faceColorInput.addEventListener('input', (e) => {
    if (currentSelectedFaceIndex !== null) {
      viewer.setFaceColor(currentSelectedFaceIndex, e.target.value);
    }
  });
  
  // Face preset colors
  facePresetColors.forEach(btn => {
    btn.addEventListener('click', () => {
      const color = btn.dataset.color;
      faceColorInput.value = color;
      if (currentSelectedFaceIndex !== null) {
        viewer.setFaceColor(currentSelectedFaceIndex, color);
      }
    });
  });
  
  // Close popup when clicking outside
  document.addEventListener('click', (e) => {
    if (!faceColorPopup.contains(e.target) && 
        !e.target.closest('#viewer3D') &&
        !faceColorPopup.classList.contains('hidden')) {
      closeFaceColorPopup();
    }
  });
}

// =============================================
// Face Selection Mode Functions
// =============================================

function toggleFaceSelectionMode() {
  faceSelectionMode = !faceSelectionMode;
  toggleFaceSelectBtn.classList.toggle('face-select-active', faceSelectionMode);
  
  if (faceSelectionMode) {
    viewer.enableFaceSelection(handleFaceClick, handleFaceHover);
    showToast('Modo selección de caras activado', 'success');
  } else {
    viewer.disableFaceSelection();
    closeFaceColorPopup();
    showToast('Modo selección de caras desactivado', 'success');
  }
}

function handleFaceClick(faceIndex, mesh, position) {
  currentSelectedFaceIndex = faceIndex;
  
  // Get current color of the face
  const currentColor = viewer.getFaceColor(faceIndex) || '#00d4ff';
  faceColorInput.value = currentColor;
  faceIndexDisplay.textContent = faceIndex;
  
  // Position and show popup
  showFaceColorPopup(position.x, position.y);
}

function handleFaceHover(faceIndex, mesh) {
  // Optional: Update status bar or tooltip
}

function showFaceColorPopup(x, y) {
  // Position popup near click, but keep it on screen
  const popupWidth = 220;
  const popupHeight = 200;
  const padding = 10;
  
  let left = x + padding;
  let top = y + padding;
  
  // Adjust if would go off right edge
  if (left + popupWidth > window.innerWidth) {
    left = x - popupWidth - padding;
  }
  
  // Adjust if would go off bottom
  if (top + popupHeight > window.innerHeight) {
    top = y - popupHeight - padding;
  }
  
  faceColorPopup.style.left = `${left}px`;
  faceColorPopup.style.top = `${top}px`;
  faceColorPopup.classList.remove('hidden');
}

function closeFaceColorPopup() {
  faceColorPopup.classList.add('hidden');
  currentSelectedFaceIndex = null;
  viewer.clearSelection();
}

async function applyFaceColor() {
  if (currentSelectedFaceIndex === null || !selectedModelId) return;
  
  const color = faceColorInput.value;
  
  try {
    // Save to database
    await saveFaceColor(selectedModelId, currentSelectedFaceIndex, color);
    showToast('Color guardado', 'success');
    closeFaceColorPopup();
  } catch (error) {
    console.error('Error saving face color:', error);
    showToast('Error al guardar el color', 'error');
  }
}

async function resetCurrentFaceColor() {
  if (currentSelectedFaceIndex === null || !selectedModelId) return;
  
  try {
    // Reset in viewer
    viewer.resetFaceColor(currentSelectedFaceIndex);
    
    // Get the new color for the input
    const newColor = viewer.getFaceColor(currentSelectedFaceIndex) || '#00d4ff';
    faceColorInput.value = newColor;
    
    // Delete from database (we'll implement a delete endpoint or just save the original color)
    await saveFaceColor(selectedModelId, currentSelectedFaceIndex, newColor);
    showToast('Color restaurado', 'success');
  } catch (error) {
    console.error('Error resetting face color:', error);
    showToast('Error al restaurar el color', 'error');
  }
}

/**
 * Load models from the server
 */
async function loadModels() {
  try {
    models = await fetchModels();
    renderModelList(models);
    updateModelCount();
  } catch (error) {
    console.error('Error loading models:', error);
    showToast('Error al cargar los modelos', 'error');
  }
}

/**
 * Render the model list
 * @param {Array} modelsToRender - Models to display
 */
function renderModelList(modelsToRender) {
  // Clear empty state if there are models
  if (modelsToRender.length > 0) {
    modelList.innerHTML = modelsToRender.map(model => `
      <div class="model-item ${model.id === selectedModelId ? 'active' : ''}" data-id="${model.id}">
        <div class="model-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
            <polyline points="3.27 6.96 12 12.01 20.73 6.96"/>
            <line x1="12" y1="22.08" x2="12" y2="12"/>
          </svg>
        </div>
        <div class="model-info">
          <span class="model-name">${escapeHtml(model.name)}</span>
          <span class="model-meta">${formatFileSize(model.file_size)} · ${formatDate(model.uploaded_at)}</span>
        </div>
        <div class="model-actions">
          <button class="model-action-btn download" title="Descargar" data-action="download">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="7 10 12 15 17 10"/>
              <line x1="12" y1="15" x2="12" y2="3"/>
            </svg>
          </button>
          <button class="model-action-btn delete" title="Eliminar" data-action="delete">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="3 6 5 6 21 6"/>
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
            </svg>
          </button>
        </div>
      </div>
    `).join('');
    
    // Add click handlers
    modelList.querySelectorAll('.model-item').forEach(item => {
      item.addEventListener('click', (e) => {
        const action = e.target.closest('[data-action]')?.dataset.action;
        const id = parseInt(item.dataset.id);
        
        if (action === 'delete') {
          handleDeleteModel(id);
        } else if (action === 'download') {
          handleDownloadModel(id);
        } else {
          handleSelectModel(id);
        }
      });
    });
  } else {
    // Show empty state
    modelList.innerHTML = `
      <div class="empty-state">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
          <polyline points="3.27 6.96 12 12.01 20.73 6.96"/>
          <line x1="12" y1="22.08" x2="12" y2="12"/>
        </svg>
        <p>No hay modelos</p>
        <span>Sube tu primer archivo STEP</span>
      </div>
    `;
  }
}

/**
 * Handle model selection
 * @param {number} id - Model ID
 */
async function handleSelectModel(id) {
  if (selectedModelId === id) return;
  
  selectedModelId = id;
  
  // Close face popup if open
  closeFaceColorPopup();
  
  // Update UI
  modelList.querySelectorAll('.model-item').forEach(item => {
    item.classList.toggle('active', parseInt(item.dataset.id) === id);
  });
  
  // Show loading
  viewerPlaceholder.classList.add('hidden');
  loadingOverlay.classList.remove('hidden');
  
  try {
    // Fetch model file and saved colors in parallel
    const [fileBuffer, savedColors] = await Promise.all([
      fetchModelFile(id),
      fetchFaceColors(id).catch(() => ({})) // Return empty object if no colors saved
    ]);
    
    // Load STEP file
    const model3D = await loadSTEPFile(fileBuffer);
    
    // Load into viewer
    const info = viewer.loadModel(model3D);
    
    // Apply saved colors
    if (Object.keys(savedColors).length > 0) {
      viewer.applySavedColors(savedColors);
    }
    
    // Update model info
    const selectedModel = models.find(m => m.id === id);
    const faceCount = viewer.getFaceCount();
    modelInfo.textContent = `${selectedModel.name} · ${info.vertices.toLocaleString()} vértices · ${faceCount} caras`;
    
    // Hide loading
    loadingOverlay.classList.add('hidden');
    
    // Re-enable face selection if mode was active
    if (faceSelectionMode) {
      viewer.enableFaceSelection(handleFaceClick, handleFaceHover);
    }
    
  } catch (error) {
    console.error('Error loading model:', error);
    showToast('Error al cargar el modelo 3D', 'error');
    loadingOverlay.classList.add('hidden');
    viewerPlaceholder.classList.remove('hidden');
    selectedModelId = null;
  }
}

/**
 * Handle model deletion
 * @param {number} id - Model ID
 */
async function handleDeleteModel(id) {
  if (!confirm('¿Estás seguro de eliminar este modelo?')) return;
  
  try {
    await deleteModel(id);
    showToast('Modelo eliminado', 'success');
    
    // Clear viewer if deleted model was selected
    if (selectedModelId === id) {
      viewer.clearModel();
      viewerPlaceholder.classList.remove('hidden');
      modelInfo.textContent = 'Selecciona un modelo para visualizar';
      selectedModelId = null;
    }
    
    // Reload list
    await loadModels();
  } catch (error) {
    showToast('Error al eliminar el modelo', 'error');
  }
}

/**
 * Handle model download
 * @param {number} id - Model ID
 */
function handleDownloadModel(id) {
  const url = getModelFileUrl(id);
  window.open(url, '_blank');
}

/**
 * Handle upload completion
 * @param {Object} model - Uploaded model
 */
async function handleUploadComplete(model) {
  await loadModels();
  handleSelectModel(model.id);
}

/**
 * Handle search input
 */
function handleSearch() {
  const query = searchInput.value.toLowerCase().trim();
  
  if (!query) {
    renderModelList(models);
    return;
  }
  
  const filtered = models.filter(model => 
    model.name.toLowerCase().includes(query) ||
    model.original_filename.toLowerCase().includes(query)
  );
  
  renderModelList(filtered);
}

/**
 * Update model count badge
 */
function updateModelCount() {
  modelCount.textContent = models.length;
}

/**
 * Show toast notification
 * @param {string} message - Message to display
 * @param {string} type - Toast type (success, error, warning)
 */
export function showToast(message, type = 'success') {
  const icons = {
    success: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
    error: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
    warning: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>'
  };
  
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <span class="toast-icon">${icons[type]}</span>
    <span class="toast-message">${escapeHtml(message)}</span>
  `;
  
  toastContainer.appendChild(toast);
  
  // Remove after 4 seconds
  setTimeout(() => {
    toast.style.animation = 'toastIn 0.3s ease reverse forwards';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

/**
 * Escape HTML to prevent XSS
 * @param {string} text - Text to escape
 * @returns {string} Escaped text
 */
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

/**
 * Format date for display
 * @param {string} dateString - ISO date string
 * @returns {string} Formatted date
 */
function formatDate(dateString) {
  const date = new Date(dateString);
  const now = new Date();
  const diff = now - date;
  
  // Less than a minute
  if (diff < 60000) {
    return 'Ahora';
  }
  
  // Less than an hour
  if (diff < 3600000) {
    const mins = Math.floor(diff / 60000);
    return `Hace ${mins} min`;
  }
  
  // Less than a day
  if (diff < 86400000) {
    const hours = Math.floor(diff / 3600000);
    return `Hace ${hours}h`;
  }
  
  // Less than a week
  if (diff < 604800000) {
    const days = Math.floor(diff / 86400000);
    return `Hace ${days}d`;
  }
  
  // Format as date
  return date.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', init);

