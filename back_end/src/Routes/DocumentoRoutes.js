const express = require('express');
const multer = require('multer');
const path = require('path');
const documentoController = require('../Controller/DocumentoController');

const router = express.Router();

// Configuración de almacenamiento temporal en carpeta 'uploads'
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

// Filtro para aceptar únicamente archivos PDF
const fileFilter = (req, file, cb) => {
  const filetypes = /pdf/;
  const mimetype = filetypes.test(file.mimetype);
  const extname = filetypes.test(path.extname(file.originalname).toLowerCase());

  if (mimetype && extname) {
    return cb(null, true);
  }
  cb(new Error('Error: Solo se aceptan archivos de tipo PDF.'));
};

const upload = multer({ 
  storage: storage,
  fileFilter: fileFilter,
  limits: { fileSize: 15 * 1024 * 1024 } // Límite de 15MB por archivo PDF
});

// Rutas de administración de documentos
router.post('/upload', upload.single('documento'), documentoController.subirDocumento);
router.get('/', documentoController.listarDocumentos);
router.delete('/:id', documentoController.eliminarDocumento);

module.exports = router;
