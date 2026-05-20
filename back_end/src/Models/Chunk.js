const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');
const Documento = require('./Documento');

const Chunk = sequelize.define('Chunk', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  documentoId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: Documento,
      key: 'id'
    },
    onDelete: 'CASCADE'
  },
  contenido: {
    type: DataTypes.TEXT,
    allowNull: false
  },
  embedding: {
    type: DataTypes.TEXT('long'),
    allowNull: false,
    get() {
      const rawValue = this.getDataValue('embedding');
      return rawValue ? JSON.parse(rawValue) : [];
    },
    set(value) {
      this.setDataValue('embedding', JSON.stringify(value));
    }
  }
}, {
  tableName: 'chunks',
  timestamps: true
});

// Establecer relaciones
Documento.hasMany(Chunk, { foreignKey: 'documentoId', onDelete: 'CASCADE' });
Chunk.belongsTo(Documento, { foreignKey: 'documentoId' });

module.exports = Chunk;
