// STEP Loader - Load and parse STEP files using occt-import-js (CDN)

import * as THREE from 'three';

let occt = null;
let occtLoadPromise = null;

// CDN URL for occt-import-js
const OCCT_CDN_URL = 'https://cdn.jsdelivr.net/npm/occt-import-js@0.0.23/dist/occt-import-js.js';

/**
 * Load script from CDN
 */
function loadScript(url) {
  return new Promise((resolve, reject) => {
    // Check if already loaded
    if (window.occtimportjs) {
      resolve(window.occtimportjs);
      return;
    }
    
    const script = document.createElement('script');
    script.src = url;
    script.async = true;
    
    script.onload = () => {
      if (window.occtimportjs) {
        resolve(window.occtimportjs);
      } else {
        reject(new Error('occt-import-js not found after script load'));
      }
    };
    
    script.onerror = () => reject(new Error('Failed to load occt-import-js from CDN'));
    
    document.head.appendChild(script);
  });
}

/**
 * Initialize the OCCT WASM module
 */
async function initOCCT() {
  if (occt) return occt;
  
  // Prevent multiple simultaneous loads
  if (occtLoadPromise) return occtLoadPromise;
  
  occtLoadPromise = (async () => {
    try {
      console.log('Loading OCCT from CDN...');
      
      // Load the script from CDN
      const occtimportjs = await loadScript(OCCT_CDN_URL);
      
      // Initialize the WASM module
      occt = await occtimportjs();
      console.log('OCCT WASM module loaded successfully');
      return occt;
    } catch (error) {
      console.error('Failed to load OCCT module:', error);
      occtLoadPromise = null;
      throw new Error('No se pudo cargar el módulo de visualización 3D');
    }
  })();
  
  return occtLoadPromise;
}

/**
 * Ensure data is a Float32Array
 */
function toFloat32Array(data) {
  if (data instanceof Float32Array) {
    return data;
  }
  return new Float32Array(data);
}

/**
 * Ensure data is a Uint32Array
 */
function toUint32Array(data) {
  if (data instanceof Uint32Array) {
    return data;
  }
  return new Uint32Array(data);
}

/**
 * Load a STEP file and convert it to Three.js geometry
 * @param {ArrayBuffer} buffer - STEP file data
 * @returns {Promise<THREE.Group>} Three.js group containing the model
 */
export async function loadSTEPFile(buffer) {
  await initOCCT();
  
  // Read the STEP file
  const fileBuffer = new Uint8Array(buffer);
  const result = occt.ReadStepFile(fileBuffer, null);
  
  if (!result.success) {
    throw new Error('Error al leer el archivo STEP');
  }
  
  // Create a group to hold all meshes
  const group = new THREE.Group();
  
  // Process each mesh in the result with unique face index
  for (let faceIndex = 0; faceIndex < result.meshes.length; faceIndex++) {
    const resultMesh = result.meshes[faceIndex];
    const geometry = new THREE.BufferGeometry();
    
    // Set vertices - ensure it's a Float32Array
    const positionArray = toFloat32Array(resultMesh.attributes.position.array);
    geometry.setAttribute(
      'position',
      new THREE.BufferAttribute(positionArray, 3)
    );
    
    // Set normals if available
    if (resultMesh.attributes.normal) {
      const normalArray = toFloat32Array(resultMesh.attributes.normal.array);
      geometry.setAttribute(
        'normal',
        new THREE.BufferAttribute(normalArray, 3)
      );
    }
    
    // Set indices if available
    if (resultMesh.index) {
      const indexArray = toUint32Array(resultMesh.index.array);
      geometry.setIndex(new THREE.BufferAttribute(indexArray, 1));
    }
    
    // Compute normals if not provided
    if (!resultMesh.attributes.normal) {
      geometry.computeVertexNormals();
    }
    
    // Get color from the mesh or use default
    let color = 0x00d4ff; // Default accent color
    if (resultMesh.color) {
      color = new THREE.Color(
        resultMesh.color[0] / 255,
        resultMesh.color[1] / 255,
        resultMesh.color[2] / 255
      );
    }
    
    // Create material
    const material = new THREE.MeshPhongMaterial({
      color: color,
      specular: 0x111111,
      shininess: 30,
      side: THREE.DoubleSide,
      flatShading: false
    });
    
    // Create mesh and add to group
    const mesh = new THREE.Mesh(geometry, material);
    mesh.userData.faceIndex = faceIndex;  // Unique face identifier
    mesh.userData.originalColor = color;
    mesh.name = `face_${faceIndex}`;
    group.add(mesh);
  }
  
  // Center the model
  const box = new THREE.Box3().setFromObject(group);
  const center = box.getCenter(new THREE.Vector3());
  group.position.sub(center);
  
  // Store bounding box info
  group.userData.boundingBox = box;
  group.userData.size = box.getSize(new THREE.Vector3());
  
  // Count vertices and faces
  let vertexCount = 0;
  let faceCount = 0;
  group.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      const geo = child.geometry;
      vertexCount += geo.attributes.position.count;
      if (geo.index) {
        faceCount += geo.index.count / 3;
      } else {
        faceCount += geo.attributes.position.count / 3;
      }
    }
  });
  
  group.userData.vertexCount = vertexCount;
  group.userData.faceCount = Math.round(faceCount);
  
  return group;
}

/**
 * Load STEP file from URL
 * @param {string} url - URL of the STEP file
 * @returns {Promise<THREE.Group>} Three.js group containing the model
 */
export async function loadSTEPFromURL(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('Error al descargar el archivo STEP');
  }
  
  const buffer = await response.arrayBuffer();
  return loadSTEPFile(buffer);
}

/**
 * Pre-initialize the OCCT module (call on app start)
 */
export async function preloadOCCT() {
  try {
    await initOCCT();
  } catch (error) {
    console.warn('OCCT preload failed:', error);
  }
}

/**
 * Apply saved colors to a model
 * @param {THREE.Group} model - The model group
 * @param {Object} colors - Object with faceIndex: color pairs
 */
export function applySavedColors(model, colors) {
  if (!model || !colors) return;
  
  model.traverse((child) => {
    if (child.isMesh && child.userData.faceIndex !== undefined) {
      const savedColor = colors[child.userData.faceIndex];
      if (savedColor) {
        child.material.color.set(savedColor);
      }
    }
  });
}

