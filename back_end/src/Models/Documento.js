const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Documento = sequelize.define('Documento', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  nombreArchivo: {
    type: DataTypes.STRING(255),
    allowNull: false
  },
  ruta: {
    type: DataTypes.STRING(500),
    allowNull: false
  }
}, {
  tableName: 'documentos',
  timestamps: true
});

module.exports = Documento;
