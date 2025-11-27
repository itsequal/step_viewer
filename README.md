# STEP 3D Viewer

Aplicación web para visualizar archivos CAD STEP (.stp, .step) en 3D directamente en el navegador.

![STEP 3D Viewer](https://img.shields.io/badge/STEP-3D%20Viewer-00d4ff?style=for-the-badge)

## Características

- **Carga de archivos STEP** - Soporte para archivos .stp y .step
- **Visualización 3D** - Renderizado WebGL con Three.js
- **Controles interactivos** - Rotación, zoom y pan
- **Modo wireframe** - Ver la estructura del modelo
- **Grid de referencia** - Ayuda visual para escala
- **Almacenamiento** - Guarda modelos en servidor con MySQL
- **Interfaz oscura** - Tema profesional estilo CAD

## Stack Tecnológico

| Capa | Tecnología |
|------|------------|
| Frontend | Vanilla JS + Vite |
| 3D Engine | Three.js + occt-import-js (WASM) |
| Backend | Node.js + Express |
| Base de Datos | MySQL |

## Requisitos Previos

- Node.js 18+
- MySQL 8.0+

## Instalación

### 1. Clonar el repositorio

```bash
cd STEP
```

### 2. Configurar la base de datos

Ejecuta el script SQL para crear la base de datos:

```bash
mysql -u root -p < database/schema.sql
```

### 2.5. Utilizar Schema.sql en base de datos

-- STEP 3D Viewer Database Schema
-- Run this script to create the database and tables

CREATE DATABASE IF NOT EXISTS step_viewer;

USE step_viewer;

-- Main models table
CREATE TABLE IF NOT EXISTS models (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    original_filename VARCHAR(255) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    file_size BIGINT DEFAULT 0,
    description TEXT,
    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_name (name),
    INDEX idx_uploaded_at (uploaded_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Model metadata table for storing 3D properties
CREATE TABLE IF NOT EXISTS model_metadata (
    id INT AUTO_INCREMENT PRIMARY KEY,
    model_id INT NOT NULL,
    vertices_count INT DEFAULT 0,
    faces_count INT DEFAULT 0,
    bounding_box JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (model_id) REFERENCES models(id) ON DELETE CASCADE,
    INDEX idx_model_id (model_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;



### 3. Configurar el backend

```bash
cd server

# Instalar dependencias
npm install

# Crear archivo .env (copia de .env.example)
# Edita el archivo con tus credenciales de MySQL
cp .env.example .env
```

Edita `server/.env` con tus credenciales:

```env
PORT=3000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=tu_password
DB_NAME=step_viewer
```

### 4. Configurar el frontend

```bash
cd ../client

# Instalar dependencias
npm install
```

## Ejecución

### Desarrollo

Abre dos terminales:

**Terminal 1 - Backend:**
```bash
cd server
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd client
npm run dev
```

El frontend estará disponible en: `http://localhost:5173`
El backend API en: `http://localhost:3000`

### Producción

```bash
# Backend
cd server
npm start

# Frontend (build)
cd client
npm run build
```

## API Endpoints

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/models` | Listar todos los modelos |
| GET | `/api/models/:id` | Obtener un modelo |
| GET | `/api/models/:id/file` | Descargar archivo STEP |
| POST | `/api/models/upload` | Subir nuevo modelo |
| PUT | `/api/models/:id` | Actualizar metadata |
| DELETE | `/api/models/:id` | Eliminar modelo |

## Estructura del Proyecto

```
STEP/
├── client/                # Frontend
│   ├── css/
│   │   └── styles.css     # Estilos tema oscuro
│   ├── js/
│   │   ├── main.js        # Entry point
│   │   ├── api.js         # Cliente API
│   │   ├── viewer.js      # Visor Three.js
│   │   ├── stepLoader.js  # Parser STEP
│   │   └── upload.js      # Lógica de carga
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── server/                # Backend
│   ├── config/
│   │   └── database.js    # Conexión MySQL
│   ├── controllers/
│   │   └── modelController.js
│   ├── middleware/
│   │   └── upload.js      # Multer config
│   ├── routes/
│   │   └── modelRoutes.js
│   ├── uploads/           # Archivos STEP
│   ├── app.js
│   └── package.json
├── database/
│   └── schema.sql         # Schema MySQL
└── README.md
```

## Controles del Visor 3D

| Acción | Control |
|--------|---------|
| Rotar | Click izquierdo + arrastrar |
| Zoom | Rueda del ratón |
| Pan | Click derecho + arrastrar |
| Reset vista | Botón de reset en toolbar |

## Formatos Soportados

- `.stp` - STEP File
- `.step` - STEP File

Tamaño máximo de archivo: **100 MB**

## Licencia

MIT

