// Upload Module - Handle file uploads

import { uploadModel } from './api.js';

let selectedFile = null;
let toastFn = null;

// DOM Elements (initialized in initUpload)
let uploadBtn, uploadModal, closeModalBtn, cancelUploadBtn, submitUploadBtn;
let dropZone, fileInput, filePreview, fileName, fileSize, removeFileBtn;
let modelName, modelDescription, uploadProgress, progressFill, progressText;

/**
 * Show toast notification (local wrapper)
 */
function showToast(message, type) {
  if (toastFn) {
    toastFn(message, type);
  } else {
    console.log(`[${type}] ${message}`);
  }
}

/**
 * Initialize upload functionality
 * @param {Function} onUploadComplete - Callback when upload completes
 * @param {Function} toastFunction - Toast notification function
 */
export function initUpload(onUploadComplete, toastFunction) {
  // Store toast function reference
  toastFn = toastFunction;
  
  // Get DOM elements
  uploadBtn = document.getElementById('uploadBtn');
  uploadModal = document.getElementById('uploadModal');
  closeModalBtn = document.getElementById('closeModalBtn');
  cancelUploadBtn = document.getElementById('cancelUploadBtn');
  submitUploadBtn = document.getElementById('submitUploadBtn');
  dropZone = document.getElementById('dropZone');
  fileInput = document.getElementById('fileInput');
  filePreview = document.getElementById('filePreview');
  fileName = document.getElementById('fileName');
  fileSize = document.getElementById('fileSize');
  removeFileBtn = document.getElementById('removeFileBtn');
  modelName = document.getElementById('modelName');
  modelDescription = document.getElementById('modelDescription');
  uploadProgress = document.getElementById('uploadProgress');
  progressFill = document.getElementById('progressFill');
  progressText = document.getElementById('progressText');
  
  // Open modal
  uploadBtn.addEventListener('click', openModal);
  
  // Close modal
  closeModalBtn.addEventListener('click', closeModal);
  cancelUploadBtn.addEventListener('click', closeModal);
  uploadModal.querySelector('.modal-backdrop').addEventListener('click', closeModal);
  
  // Drag and drop
  dropZone.addEventListener('dragover', handleDragOver);
  dropZone.addEventListener('dragleave', handleDragLeave);
  dropZone.addEventListener('drop', handleDrop);
  
  // File input
  fileInput.addEventListener('change', handleFileSelect);
  
  // Remove file
  removeFileBtn.addEventListener('click', clearFile);
  
  // Submit
  submitUploadBtn.addEventListener('click', () => handleSubmit(onUploadComplete));
  
  // Keyboard shortcut
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !uploadModal.classList.contains('hidden')) {
      closeModal();
    }
  });
}

function openModal() {
  uploadModal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  uploadModal.classList.add('hidden');
  document.body.style.overflow = '';
  resetForm();
}

function resetForm() {
  selectedFile = null;
  fileInput.value = '';
  modelName.value = '';
  modelDescription.value = '';
  dropZone.classList.remove('hidden');
  filePreview.classList.add('hidden');
  uploadProgress.classList.add('hidden');
  progressFill.style.width = '0%';
  progressText.textContent = '0%';
  submitUploadBtn.disabled = true;
}

function handleDragOver(e) {
  e.preventDefault();
  e.stopPropagation();
  dropZone.classList.add('dragover');
}

function handleDragLeave(e) {
  e.preventDefault();
  e.stopPropagation();
  dropZone.classList.remove('dragover');
}

function handleDrop(e) {
  e.preventDefault();
  e.stopPropagation();
  dropZone.classList.remove('dragover');
  
  const files = e.dataTransfer.files;
  if (files.length > 0) {
    handleFile(files[0]);
  }
}

function handleFileSelect(e) {
  const files = e.target.files;
  if (files.length > 0) {
    handleFile(files[0]);
  }
}

function handleFile(file) {
  // Validate file extension
  const ext = file.name.toLowerCase().split('.').pop();
  if (ext !== 'stp' && ext !== 'step') {
    showToast('Solo se permiten archivos STEP (.stp, .step)', 'error');
    return;
  }
  
  // Validate file size (100MB max)
  const maxSize = 100 * 1024 * 1024;
  if (file.size > maxSize) {
    showToast('El archivo es demasiado grande (máx. 100MB)', 'error');
    return;
  }
  
  selectedFile = file;
  
  // Update UI
  dropZone.classList.add('hidden');
  filePreview.classList.remove('hidden');
  fileName.textContent = file.name;
  fileSize.textContent = formatFileSize(file.size);
  
  // Set default name
  if (!modelName.value) {
    modelName.value = file.name.replace(/\.(stp|step)$/i, '');
  }
  
  submitUploadBtn.disabled = false;
}

function clearFile() {
  selectedFile = null;
  fileInput.value = '';
  dropZone.classList.remove('hidden');
  filePreview.classList.add('hidden');
  submitUploadBtn.disabled = true;
}

async function handleSubmit(onUploadComplete) {
  if (!selectedFile) return;
  
  const metadata = {
    name: modelName.value.trim() || selectedFile.name.replace(/\.(stp|step)$/i, ''),
    description: modelDescription.value.trim()
  };
  
  // Show progress
  uploadProgress.classList.remove('hidden');
  submitUploadBtn.disabled = true;
  cancelUploadBtn.disabled = true;
  
  try {
    const result = await uploadModel(selectedFile, metadata, (percent) => {
      progressFill.style.width = `${percent}%`;
      progressText.textContent = `${percent}%`;
    });
    
    showToast('Modelo subido exitosamente', 'success');
    closeModal();
    
    if (onUploadComplete) {
      onUploadComplete(result.model);
    }
  } catch (error) {
    showToast(error.message, 'error');
    uploadProgress.classList.add('hidden');
    submitUploadBtn.disabled = false;
    cancelUploadBtn.disabled = false;
  }
}

/**
 * Format file size for display
 * @param {number} bytes - File size in bytes
 * @returns {string} Formatted size
 */
function formatFileSize(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

export { formatFileSize };

