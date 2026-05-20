const { sincronizarDrive, listarPDFsEnDrive } = require('../Services/driveService');

/**
 * POST /api/drive/sync
 * Dispara la sincronización manual desde Google Drive.
 */
exports.sincronizar = async (req, res) => {
  try {
    const resultado = await sincronizarDrive();
    return res.json({
      mensaje: 'Sincronización completada.',
      ...resultado
    });
  } catch (error) {
    console.error('Error en sincronización Drive:', error);
    return res.status(500).json({
      message: 'Error al sincronizar con Google Drive.',
      error: error.message
    });
  }
};

/**
 * GET /api/drive/archivos
 * Lista los archivos disponibles en la carpeta de Drive (sin descargar).
 */
exports.listarArchivos = async (req, res) => {
  try {
    const archivos = await listarPDFsEnDrive();
    return res.json({ archivos });
  } catch (error) {
    console.error('Error listando archivos de Drive:', error);
    return res.status(500).json({
      message: 'Error al listar los archivos de Google Drive.',
      error: error.message
    });
  }
};
