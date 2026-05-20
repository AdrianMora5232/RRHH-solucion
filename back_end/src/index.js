const express = require('express');
const fs = require('fs');
const path = require('path');
const sequelize = require('./config/db');
const empleadoRoutes = require('./Routes/EmpleadoRoutes');
const documentoRoutes = require('./Routes/DocumentoRoutes');
const chatRoutes = require('./Routes/ChatRoutes');
const driveRoutes = require('./Routes/DriveRoutes');
const { sincronizarDrive } = require('./Services/driveService');
require('dotenv').config();

// Asegurar directorio para subidas temporales
if (!fs.existsSync('uploads')) {
  fs.mkdirSync('uploads');
}

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// CORS
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

// Rutas
app.use('/api/empleados', empleadoRoutes);
app.use('/api/documentos', documentoRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/drive', driveRoutes);

// Ruta de estado
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Servidor RRHH en funcionamiento.' });
});

// Inicialización
async function startServer() {
  try {
    await sequelize.authenticate();
    console.log('✅ Conexión establecida con la base de datos (MySQL).');

    await sequelize.sync({ alter: true });
    console.log('✅ Base de datos sincronizada.');

    app.listen(PORT, () => {
      console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
    });

    // Sincronizar documentos de Drive al iniciar (en background, no bloquea el servidor)
    console.log('📂 Iniciando sincronización automática con Google Drive...');
    sincronizarDrive()
      .then(resultado => {
        console.log(`✅ Drive sync: ${resultado.procesados} nuevos, ${resultado.omitidos} omitidos, ${resultado.errores.length} errores.`);
      })
      .catch(err => {
        console.warn('⚠️  Drive sync falló (el chat seguirá funcionando con docs ya indexados):', err.message);
      });

  } catch (error) {
    console.error('❌ Error al iniciar la aplicación:', error);
    process.exit(1);
  }
}

startServer();
