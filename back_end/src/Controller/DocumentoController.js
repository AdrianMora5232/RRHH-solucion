const fs = require('fs');
const pdf = require('pdf-parse');
const Documento = require('../Models/Documento');
const Chunk = require('../Models/Chunk');
const geminiService = require('../config/geminiService');

/**
 * Función auxiliar para dividir un texto en fragmentos (chunks) con solape (overlap)
 * para asegurar que no se corte información conceptual en los extremos de los bloques.
 */
function chunkearTexto(texto, size = 800, overlap = 150) {
  // Eliminar excesos de espacios y saltos de página del texto extraído
  const textoLimpio = texto.replace(/\s+/g, ' ').trim();
  const chunks = [];
  let i = 0;
  
  while (i < textoLimpio.length) {
    const chunk = textoLimpio.slice(i, i + size);
    chunks.push(chunk.trim());
    i += (size - overlap);
  }
  
  // Filtrar fragmentos demasiado cortos que no aporten contexto relevante
  return chunks.filter(c => c.length > 25);
}

// Subir e indexar un documento PDF
exports.subirDocumento = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'Por favor, sube un archivo PDF válido.' });
  }

  const filePath = req.file.path;
  const fileName = req.file.originalname;

  try {
    // 1. Leer el archivo PDF desde el disco
    const dataBuffer = fs.readFileSync(filePath);
    
    // 2. Extraer el texto
    const pdfData = await pdf(dataBuffer);
    const textoExtraido = pdfData.text;

    if (!textoExtraido || textoExtraido.trim().length === 0) {
      fs.unlinkSync(filePath); // Eliminar el archivo temporal
      return res.status(400).json({ message: 'El archivo PDF no contiene texto legible.' });
    }

    // 3. Crear el registro del documento en la BD
    const nuevoDocumento = await Documento.create({
      nombreArchivo: fileName,
      ruta: filePath
    });

    // 4. Generar fragmentos
    const fragmentos = chunkearTexto(textoExtraido);
    const chunksParaBD = [];

    // 5. Generar embeddings usando Gemini (secuencialmente para respetar rate limits)
    for (const fragmento of fragmentos) {
      const embedding = await geminiService.generarEmbedding(fragmento);
      chunksParaBD.push({
        documentoId: nuevoDocumento.id,
        contenido: fragmento,
        embedding: embedding
      });
    }

    // 6. Guardar masivamente todos los fragmentos vectorizados
    await Chunk.bulkCreate(chunksParaBD);

    // 7. Limpiar el archivo PDF temporal del disco (el contenido ya está indexado en la base de datos)
    fs.unlinkSync(filePath);

    res.status(201).json({
      message: 'Documento indexado con éxito.',
      documento: nuevoDocumento,
      chunksCreados: fragmentos.length
    });
  } catch (error) {
    console.error('Error al procesar e indexar PDF:', error);
    // Eliminar archivo temporal si existiera tras ocurrir un error
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    res.status(500).json({
      message: 'Ocurrió un error al procesar el archivo PDF.',
      error: error.message
    });
  }
};

// Listar todos los documentos indexados en la base de datos
exports.listarDocumentos = async (req, res) => {
  try {
    const documentos = await Documento.findAll({
      order: [['createdAt', 'DESC']]
    });
    res.json(documentos);
  } catch (error) {
    res.status(500).json({
      message: 'Error al obtener la lista de documentos.',
      error: error.message
    });
  }
};

// Eliminar un documento indexado (borra en cascada sus chunks)
exports.eliminarDocumento = async (req, res) => {
  try {
    const documento = await Documento.findByPk(req.params.id);
    if (!documento) {
      return res.status(404).json({ message: 'El documento no existe.' });
    }

    // La relación Sequelize CASCADE eliminará automáticamente todos los Chunks asociados en MySQL
    await documento.destroy();
    res.json({ message: 'El documento y su conocimiento vectorial se eliminaron correctamente.' });
  } catch (error) {
    res.status(500).json({
      message: 'Error al eliminar el documento.',
      error: error.message
    });
  }
};
