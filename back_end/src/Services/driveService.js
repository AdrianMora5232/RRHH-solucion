const { google } = require('googleapis');
const { PDFParse } = require('pdf-parse');
const Documento = require('../Models/Documento');
const Chunk = require('../Models/Chunk');
const geminiService = require('../config/geminiService');
require('dotenv').config();

const DRIVE_FOLDER_ID = process.env.DRIVE_FOLDER_ID || '1gVQwNQCBLTC4SRekTYT9wUVPHYI5dpCz';

// Cliente Drive con acceso público o Cuenta de Servicio
function getDriveClient() {
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    const auth = new google.auth.GoogleAuth({
      scopes: [
        'https://www.googleapis.com/auth/drive.readonly',
        'https://www.googleapis.com/auth/drive.metadata.readonly'
      ],
    });
    return google.drive({ version: 'v3', auth });
  } else {
    return google.drive({
      version: 'v3',
      auth: process.env.GOOGLE_API_KEY || undefined
    });
  }
}

/**
 * Lista todos los archivos PDF en la carpeta de Drive configurada.
 * La carpeta debe estar compartida públicamente ("cualquiera con el enlace").
 */
async function listarPDFsEnDrive() {
  const drive = getDriveClient();
  const response = await drive.files.list({
    q: `'${DRIVE_FOLDER_ID}' in parents and mimeType='application/pdf' and trashed=false`,
    fields: 'files(id, name, modifiedTime)',
    supportsAllDrives: true,
    includeItemsFromAllDrives: true,
  });
  return response.data.files || [];
}

/**
 * Descarga el contenido binario de un archivo de Drive y retorna un Buffer.
 */
async function descargarArchivoDrive(fileId) {
  const drive = getDriveClient();
  const response = await drive.files.get(
    { fileId, alt: 'media', supportsAllDrives: true },
    { responseType: 'arraybuffer' }
  );
  return Buffer.from(response.data);
}

/**
 * Divide el texto completo en fragmentos de ~500 palabras con solapamiento de 50 palabras.
 */
function dividirEnChunks(texto, tamanoChunk = 500, solapamiento = 50) {
  const palabras = texto.split(/\s+/).filter(p => p.length > 0);
  const chunks = [];
  let inicio = 0;
  while (inicio < palabras.length) {
    const fin = Math.min(inicio + tamanoChunk, palabras.length);
    chunks.push(palabras.slice(inicio, fin).join(' '));
    if (fin === palabras.length) break;
    inicio += tamanoChunk - solapamiento;
  }
  return chunks;
}

/**
 * Proceso completo: lista PDFs del Drive, descarga, parsea, genera embeddings y guarda en la BD.
 * Evita duplicados comparando el nombre del archivo.
 * @returns {{ procesados: number, omitidos: number, errores: string[] }}
 */
async function sincronizarDrive() {
  console.log('🔄 Iniciando sincronización con Google Drive...');
  const resultado = { procesados: 0, omitidos: 0, errores: [] };

  let archivos;
  try {
    archivos = await listarPDFsEnDrive();
  } catch (err) {
    console.error('❌ No se pudo listar los archivos de Drive:', err.message);
    resultado.errores.push(`Error listando archivos: ${err.message}`);
    return resultado;
  }

  console.log(`📂 Archivos encontrados en Drive: ${archivos.length}`);

  for (const archivo of archivos) {
    try {
      // ¿Ya existe en la BD?
      const existe = await Documento.findOne({ where: { nombreArchivo: archivo.name } });
      if (existe) {
        console.log(`⏭️  Omitido (ya indexado): ${archivo.name}`);
        resultado.omitidos++;
        continue;
      }

      console.log(`⬇️  Descargando: ${archivo.name}`);
      const buffer = await descargarArchivoDrive(archivo.id);

      console.log(`📄 Parseando PDF: ${archivo.name}`);
      const path = require('path');
      const pdfParser = new PDFParse(new Uint8Array(buffer), {
        standardFontDataUrl: path.join(process.cwd(), 'node_modules', 'pdfjs-dist', 'standard_fonts') + path.sep
      });
      let textoCompleto = await pdfParser.getText();

      // Log para diagnosticar la estructura
      console.log(`Estructura devuelta por getText: ${typeof textoCompleto}, esArray: ${Array.isArray(textoCompleto)}`);
      
      // Si es un arreglo, lo unimos. Si es un objeto, intentamos extraer la propiedad text.
      if (Array.isArray(textoCompleto)) {
         textoCompleto = textoCompleto.map(t => typeof t === 'string' ? t : (t.text || '')).join('\\n');
      } else if (typeof textoCompleto === 'object' && textoCompleto !== null) {
         textoCompleto = textoCompleto.text || JSON.stringify(textoCompleto);
      }


      if (!textoCompleto || textoCompleto.trim().length === 0) {
        console.warn(`⚠️  El PDF ${archivo.name} no tiene texto extraíble (posiblemente escaneado).`);
        resultado.errores.push(`${archivo.name}: sin texto extraíble`);
        continue;
      }

      // Guardar el Documento en la BD
      const doc = await Documento.create({
        nombreArchivo: archivo.name,
        ruta: `drive://${archivo.id}`
      });

      // Dividir en chunks y generar embeddings
      const fragmentos = dividirEnChunks(textoCompleto);
      console.log(`🔢 Generando embeddings para ${fragmentos.length} fragmentos de "${archivo.name}"...`);

      for (const fragmento of fragmentos) {
        const embedding = await geminiService.generarEmbedding(fragmento);
        await Chunk.create({
          documentoId: doc.id,
          contenido: fragmento,
          embedding: embedding
        });
      }

      console.log(`✅ Indexado: ${archivo.name} (${fragmentos.length} chunks)`);
      resultado.procesados++;

    } catch (err) {
      console.error(`❌ Error procesando ${archivo.name}:`, err.message);
      resultado.errores.push(`${archivo.name}: ${err.message}`);
    }
  }

  console.log(`🏁 Sincronización completada. Procesados: ${resultado.procesados}, Omitidos: ${resultado.omitidos}, Errores: ${resultado.errores.length}`);
  return resultado;
}

module.exports = { sincronizarDrive, listarPDFsEnDrive };
