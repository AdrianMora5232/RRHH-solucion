const express = require('express');
const router = express.Router();
const driveController = require('../Controller/DriveController');

// Sincronizar todos los PDFs del Drive hacia la BD
router.post('/sync', driveController.sincronizar);

// Listar archivos disponibles en la carpeta de Drive
router.get('/archivos', driveController.listarArchivos);

module.exports = router;
