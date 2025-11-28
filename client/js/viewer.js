// 3D Viewer - Three.js implementation

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

class Viewer3D {
  constructor(canvas, container) {
    this.canvas = canvas;
    this.container = container;
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.controls = null;
    this.currentModel = null;
    this.grid = null;
    this.isWireframe = false;
    this.showGrid = true;
    
    // Face selection
    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();
    this.hoveredMesh = null;
    this.selectedMesh = null;
    this.faceSelectionEnabled = false;
    this.onFaceClick = null;
    this.onFaceHover = null;
    
    // Highlight colors
    this.highlightColor = new THREE.Color(0xffff00);
    this.selectColor = new THREE.Color(0xff9900);
    
    this.init();
  }
  
  init() {
    // Scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0d0d14);
    
    // Camera
    const aspect = this.container.clientWidth / this.container.clientHeight;
    this.camera = new THREE.PerspectiveCamera(45, aspect, 0.1, 10000);
    this.camera.position.set(50, 50, 50);
    
    // Renderer
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: true
    });
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1;
    
    // Controls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.screenSpacePanning = true;
    this.controls.minDistance = 1;
    this.controls.maxDistance = 5000;
    
    // Lighting
    this.setupLighting();
    
    // Grid
    this.setupGrid();
    
    // Mouse events for face selection
    this.setupMouseEvents();
    
    // Handle resize
    window.addEventListener('resize', () => this.onResize());
    
    // Start animation loop
    this.animate();
  }
  
  setupMouseEvents() {
    // Track mouse position
    this.canvas.addEventListener('mousemove', (e) => this.onMouseMove(e));
    this.canvas.addEventListener('click', (e) => this.onMouseClick(e));
    this.canvas.addEventListener('mouseleave', () => this.clearHover());
  }
  
  onMouseMove(event) {
    if (!this.faceSelectionEnabled || !this.currentModel) return;
    
    // Calculate mouse position in normalized device coordinates
    const rect = this.canvas.getBoundingClientRect();
    this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    
    // Update raycaster
    this.raycaster.setFromCamera(this.mouse, this.camera);
    
    // Find intersections with model meshes
    const meshes = [];
    this.currentModel.traverse((child) => {
      if (child.isMesh) meshes.push(child);
    });
    
    const intersects = this.raycaster.intersectObjects(meshes, false);
    
    if (intersects.length > 0) {
      const mesh = intersects[0].object;
      
      if (this.hoveredMesh !== mesh) {
        // Unhighlight previous
        this.clearHover();
        
        // Highlight new (only if not selected)
        this.hoveredMesh = mesh;
        if (mesh !== this.selectedMesh) {
          mesh.userData.preHoverColor = mesh.material.color.getHex();
          mesh.material.emissive.setHex(0x333333);
        }
        
        // Callback
        if (this.onFaceHover) {
          this.onFaceHover(mesh.userData.faceIndex, mesh);
        }
      }
      
      this.canvas.style.cursor = 'pointer';
    } else {
      this.clearHover();
      this.canvas.style.cursor = 'default';
    }
  }
  
  onMouseClick(event) {
    if (!this.faceSelectionEnabled || !this.currentModel) return;
    
    // Calculate mouse position
    const rect = this.canvas.getBoundingClientRect();
    this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    
    // Update raycaster
    this.raycaster.setFromCamera(this.mouse, this.camera);
    
    // Find intersections
    const meshes = [];
    this.currentModel.traverse((child) => {
      if (child.isMesh) meshes.push(child);
    });
    
    const intersects = this.raycaster.intersectObjects(meshes, false);
    
    if (intersects.length > 0) {
      const mesh = intersects[0].object;
      const faceIndex = mesh.userData.faceIndex;
      
      // Clear previous selection highlight
      if (this.selectedMesh && this.selectedMesh !== mesh) {
        this.selectedMesh.material.emissive.setHex(0x000000);
      }
      
      // Set new selection
      this.selectedMesh = mesh;
      mesh.material.emissive.setHex(0x222222);
      
      // Get click position for popup
      const clickPosition = {
        x: event.clientX,
        y: event.clientY
      };
      
      // Callback with face info
      if (this.onFaceClick) {
        this.onFaceClick(faceIndex, mesh, clickPosition);
      }
    }
  }
  
  clearHover() {
    if (this.hoveredMesh && this.hoveredMesh !== this.selectedMesh) {
      this.hoveredMesh.material.emissive.setHex(0x000000);
    }
    this.hoveredMesh = null;
  }
  
  clearSelection() {
    if (this.selectedMesh) {
      this.selectedMesh.material.emissive.setHex(0x000000);
      this.selectedMesh = null;
    }
  }
  
  setupLighting() {
    // Ambient light
    const ambient = new THREE.AmbientLight(0xffffff, 0.4);
    this.scene.add(ambient);
    
    // Main directional light
    const mainLight = new THREE.DirectionalLight(0xffffff, 0.8);
    mainLight.position.set(50, 100, 50);
    mainLight.castShadow = true;
    mainLight.shadow.mapSize.width = 2048;
    mainLight.shadow.mapSize.height = 2048;
    this.scene.add(mainLight);
    
    // Fill light
    const fillLight = new THREE.DirectionalLight(0x00d4ff, 0.3);
    fillLight.position.set(-50, 50, -50);
    this.scene.add(fillLight);
    
    // Hemisphere light for ambient variation
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x1a1a2e, 0.3);
    this.scene.add(hemiLight);
  }
  
  setupGrid() {
    // Grid helper
    this.grid = new THREE.GridHelper(200, 40, 0x2a2a45, 0x1a1a30);
    this.grid.material.opacity = 0.5;
    this.grid.material.transparent = true;
    this.scene.add(this.grid);
  }
  
  /**
   * Load a model into the scene
   * @param {THREE.Group} model - Three.js group containing the model
   */
  loadModel(model) {
    // Remove existing model
    if (this.currentModel) {
      this.scene.remove(this.currentModel);
      this.disposeModel(this.currentModel);
    }
    
    this.currentModel = model;
    this.scene.add(model);
    
    // Fit camera to model
    this.fitCameraToModel(model);
    
    // Update grid size based on model
    this.updateGridSize(model);
    
    // Apply current wireframe state
    if (this.isWireframe) {
      this.setWireframe(true);
    }
    
    return {
      vertices: model.userData.vertexCount,
      faces: model.userData.faceCount,
      size: model.userData.size
    };
  }
  
  /**
   * Fit camera to show entire model
   * @param {THREE.Group} model - Model to fit
   */
  fitCameraToModel(model) {
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    
    const maxDim = Math.max(size.x, size.y, size.z);
    const fov = this.camera.fov * (Math.PI / 180);
    let cameraZ = Math.abs(maxDim / Math.sin(fov / 2));
    cameraZ *= 1.5; // Add some padding
    
    this.camera.position.set(cameraZ * 0.7, cameraZ * 0.5, cameraZ * 0.7);
    
    // Update controls target
    this.controls.target.copy(center);
    this.controls.update();
    
    // Update near/far planes
    this.camera.near = maxDim / 100;
    this.camera.far = maxDim * 100;
    this.camera.updateProjectionMatrix();
  }
  
  /**
   * Update grid size based on model
   * @param {THREE.Group} model - Model reference
   */
  updateGridSize(model) {
    const size = model.userData.size;
    const maxDim = Math.max(size.x, size.y, size.z);
    const gridSize = Math.ceil(maxDim * 2 / 10) * 10; // Round to nearest 10
    
    // Remove old grid
    if (this.grid) {
      this.scene.remove(this.grid);
      this.grid.geometry.dispose();
      this.grid.material.dispose();
    }
    
    // Create new grid
    this.grid = new THREE.GridHelper(
      Math.max(gridSize, 100),
      Math.max(gridSize / 5, 20),
      0x2a2a45,
      0x1a1a30
    );
    this.grid.material.opacity = 0.5;
    this.grid.material.transparent = true;
    this.grid.visible = this.showGrid;
    this.scene.add(this.grid);
  }
  
  /**
   * Reset camera to default view
   */
  resetView() {
    if (this.currentModel) {
      this.fitCameraToModel(this.currentModel);
    } else {
      this.camera.position.set(50, 50, 50);
      this.controls.target.set(0, 0, 0);
      this.controls.update();
    }
  }
  
  /**
   * Toggle wireframe mode
   * @param {boolean} enabled - Enable wireframe
   */
  setWireframe(enabled) {
    this.isWireframe = enabled;
    
    if (this.currentModel) {
      this.currentModel.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.material.wireframe = enabled;
        }
      });
    }
  }
  
  /**
   * Toggle grid visibility
   * @param {boolean} visible - Show grid
   */
  setGridVisible(visible) {
    this.showGrid = visible;
    if (this.grid) {
      this.grid.visible = visible;
    }
  }
  
  /**
   * Set the color of all meshes in the current model
   * @param {string} color - Hex color (e.g., "#ff0000")
   */
  setModelColor(color) {
    if (this.currentModel) {
      const threeColor = new THREE.Color(color);
      this.currentModel.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.material.color.copy(threeColor);
        }
      });
    }
  }
  
  /**
   * Reset model to original colors
   */
  resetModelColor() {
    if (this.currentModel) {
      this.currentModel.traverse((child) => {
        if (child instanceof THREE.Mesh && child.userData.originalColor) {
          child.material.color.set(child.userData.originalColor);
        }
      });
    }
  }
  
  // =============================================
  // Face Selection Methods
  // =============================================
  
  /**
   * Enable face selection mode
   * @param {Function} onClick - Callback when face is clicked (faceIndex, mesh, position)
   * @param {Function} onHover - Callback when face is hovered (faceIndex, mesh)
   */
  enableFaceSelection(onClick, onHover = null) {
    this.faceSelectionEnabled = true;
    this.onFaceClick = onClick;
    this.onFaceHover = onHover;
  }
  
  /**
   * Disable face selection mode
   */
  disableFaceSelection() {
    this.faceSelectionEnabled = false;
    this.onFaceClick = null;
    this.onFaceHover = null;
    this.clearHover();
    this.clearSelection();
    this.canvas.style.cursor = 'default';
  }
  
  /**
   * Set color for a specific face by index
   * @param {number} faceIndex - Face index
   * @param {string} color - Hex color
   */
  setFaceColor(faceIndex, color) {
    if (!this.currentModel) return;
    
    this.currentModel.traverse((child) => {
      if (child.isMesh && child.userData.faceIndex === faceIndex) {
        child.material.color.set(color);
      }
    });
  }
  
  /**
   * Get the current color of a face
   * @param {number} faceIndex - Face index
   * @returns {string|null} Hex color or null if not found
   */
  getFaceColor(faceIndex) {
    if (!this.currentModel) return null;
    
    let color = null;
    this.currentModel.traverse((child) => {
      if (child.isMesh && child.userData.faceIndex === faceIndex) {
        color = '#' + child.material.color.getHexString();
      }
    });
    return color;
  }
  
  /**
   * Apply saved colors to the model
   * @param {Object} colors - Object with faceIndex: color pairs
   */
  applySavedColors(colors) {
    if (!this.currentModel || !colors) return;
    
    this.currentModel.traverse((child) => {
      if (child.isMesh && child.userData.faceIndex !== undefined) {
        const savedColor = colors[child.userData.faceIndex];
        if (savedColor) {
          child.material.color.set(savedColor);
        }
      }
    });
  }
  
  /**
   * Reset a specific face to its original color
   * @param {number} faceIndex - Face index
   */
  resetFaceColor(faceIndex) {
    if (!this.currentModel) return;
    
    this.currentModel.traverse((child) => {
      if (child.isMesh && child.userData.faceIndex === faceIndex) {
        if (child.userData.originalColor) {
          child.material.color.set(child.userData.originalColor);
        }
      }
    });
  }
  
  /**
   * Get the total number of faces in the current model
   * @returns {number} Number of faces
   */
  getFaceCount() {
    if (!this.currentModel) return 0;
    
    let count = 0;
    this.currentModel.traverse((child) => {
      if (child.isMesh && child.userData.faceIndex !== undefined) {
        count++;
      }
    });
    return count;
  }
  
  /**
   * Clear the current model
   */
  clearModel() {
    if (this.currentModel) {
      this.scene.remove(this.currentModel);
      this.disposeModel(this.currentModel);
      this.currentModel = null;
    }
  }
  
  /**
   * Dispose of a model and its resources
   * @param {THREE.Object3D} model - Model to dispose
   */
  disposeModel(model) {
    model.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        if (child.geometry) {
          child.geometry.dispose();
        }
        if (child.material) {
          if (Array.isArray(child.material)) {
            child.material.forEach(m => m.dispose());
          } else {
            child.material.dispose();
          }
        }
      }
    });
  }
  
  /**
   * Handle window resize
   */
  onResize() {
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    
    this.renderer.setSize(width, height);
  }
  
  /**
   * Animation loop
   */
  animate() {
    requestAnimationFrame(() => this.animate());
    
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }
  
  /**
   * Dispose of the viewer
   */
  dispose() {
    this.clearModel();
    
    if (this.grid) {
      this.grid.geometry.dispose();
      this.grid.material.dispose();
    }
    
    this.controls.dispose();
    this.renderer.dispose();
    
    window.removeEventListener('resize', this.onResize);
  }
}

export default Viewer3D;

