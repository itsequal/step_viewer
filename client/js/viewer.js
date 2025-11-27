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
    
    // Handle resize
    window.addEventListener('resize', () => this.onResize());
    
    // Start animation loop
    this.animate();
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

