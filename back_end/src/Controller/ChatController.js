const { GoogleGenerativeAI } = require('@google/generative-ai');
const { Op } = require('sequelize');
const Chunk = require('../Models/Chunk');
const Documento = require('../Models/Documento');
const geminiService = require('../config/geminiService');
require('dotenv').config();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

// ──────────────────────────────────────────────────────────────────
// Definición de la herramienta (tool) que Gemini podrá invocar
// ──────────────────────────────────────────────────────────────────
const herramientaBusqueda = {
  name: 'buscar_en_documentos',
  description:
    'Busca fragmentos de texto relevantes dentro de los manuales, reglamentos y políticas internas de Recursos Humanos. ' +
    'Usa esta herramienta siempre que necesites información para responder al colaborador. ' +
    'Proporciona palabras clave claras relacionadas con la consulta del usuario.',
  parameters: {
    type: 'OBJECT',
    properties: {
      palabras_clave: {
        type: 'STRING',
        description:
          'Lista de palabras clave separadas por comas para buscar en la documentación interna. ' +
          'Ejemplo: "vacaciones, días hábiles, solicitud" o "incapacidad médica, CCSS".'
      }
    },
    required: ['palabras_clave']
  }
};

// ──────────────────────────────────────────────────────────────────
// Función de búsqueda por palabras clave (TF-IDF simplificado)
// Complementa la búsqueda semántica con búsqueda léxica
// ──────────────────────────────────────────────────────────────────
async function buscarPorPalabrasClaveEnBD(palabrasClave) {
  const terminos = palabrasClave
    .split(',')
    .map(t => t.trim().toLowerCase())
    .filter(t => t.length > 1);

  if (terminos.length === 0) return [];

  // Buscar chunks que contengan al menos uno de los términos
  const condiciones = terminos.map(termino => ({
    contenido: { [Op.like]: `%${termino}%` }
  }));

  const chunks = await Chunk.findAll({
    where: { [Op.or]: condiciones },
    include: [{ model: Documento, attributes: ['nombreArchivo'] }],
    limit: 8
  });

  // Puntuar por cuántos términos contiene cada chunk
  const puntuados = chunks.map(chunk => {
    const texto = chunk.contenido.toLowerCase();
    const coincidencias = terminos.filter(t => texto.includes(t)).length;
    return {
      contenido: chunk.contenido,
      nombreArchivo: chunk.Documento ? chunk.Documento.nombreArchivo : 'Documento desconocido',
      puntuacion: coincidencias / terminos.length
    };
  });

  return puntuados
    .sort((a, b) => b.puntuacion - a.puntuacion)
    .slice(0, 4);
}

// ──────────────────────────────────────────────────────────────────
// Función de similitud coseno para búsqueda semántica
// ──────────────────────────────────────────────────────────────────
function similitudCoseno(vecA, vecB) {
  if (!vecA || !vecB || vecA.length !== vecB.length) return 0;
  let dot = 0, normaA = 0, normaB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dot += vecA[i] * vecB[i];
    normaA += vecA[i] * vecA[i];
    normaB += vecB[i] * vecB[i];
  }
  if (normaA === 0 || normaB === 0) return 0;
  return dot / (Math.sqrt(normaA) * Math.sqrt(normaB));
}

// ──────────────────────────────────────────────────────────────────
// Búsqueda semántica (embedding coseno)
// ──────────────────────────────────────────────────────────────────
async function buscarPorEmbedding(pregunta) {
  const embeddingPregunta = await geminiService.generarEmbedding(pregunta);
  const chunks = await Chunk.findAll({
    include: [{ model: Documento, attributes: ['nombreArchivo'] }]
  });

  const puntuados = chunks.map(chunk => ({
    contenido: chunk.contenido,
    nombreArchivo: chunk.Documento ? chunk.Documento.nombreArchivo : 'Documento desconocido',
    similitud: similitudCoseno(embeddingPregunta, chunk.embedding)
  }));

  return puntuados
    .filter(item => item.similitud >= 0.3)
    .sort((a, b) => b.similitud - a.similitud)
    .slice(0, 4);
}

// ──────────────────────────────────────────────────────────────────
// Handler principal: RAG con Tool Calling (patrón MCP)
// ──────────────────────────────────────────────────────────────────
exports.preguntarAgente = async (req, res) => {
  const { pregunta } = req.body;

  if (!pregunta || pregunta.trim().length === 0) {
    return res.status(400).json({ message: 'Por favor, proporciona una pregunta válida.' });
  }

  try {
    // 1. Verificar si hay documentos indexados
    const totalChunks = await Chunk.count();
    if (totalChunks === 0) {
      return res.json({
        respuesta:
          'Aún no tengo documentación de la empresa cargada. El sistema está intentando sincronizar con Google Drive. Por favor, intenta nuevamente en unos momentos.',
        fuentes: []
      });
    }

    // 2. Inicializar modelo con la herramienta de búsqueda
    const model = genAI.getGenerativeModel({
      model: 'gemini-2.5-flash',
      tools: [{ functionDeclarations: [herramientaBusqueda] }],
      systemInstruction:
        'Eres un asistente de Recursos Humanos. SIEMPRE debes usar la herramienta "buscar_en_documentos" ' +
        'antes de responder. Responde ÚNICAMENTE con información encontrada en los documentos internos. ' +
        'Si no encuentras la información, di exactamente: "Lo siento, no encontré esa información en la documentación de la empresa." ' +
        'No inventes información. Mantén un tono formal y profesional.'
    });

    const chat = model.startChat();

    // 3. Primer turno: enviar la pregunta del usuario
    let resultado = await chat.sendMessage(pregunta);
    let respuesta = resultado.response;

    let contextoFinal = '';
    let fuentesFinales = [];

    // 4. Bucle de tool calling: si Gemini decide llamar a la herramienta, la ejecutamos
    const MAX_ITERACIONES = 3;
    let iteraciones = 0;

    while (iteraciones < MAX_ITERACIONES) {
      const llamadas = respuesta.functionCalls();

      if (!llamadas || llamadas.length === 0) break; // Gemini ya tiene su respuesta

      // Ejecutar cada herramienta solicitada
      const resultadosHerramientas = [];

      for (const llamada of llamadas) {
        if (llamada.name === 'buscar_en_documentos') {
          const palabrasClave = llamada.args.palabras_clave || pregunta;
          console.log(`🔍 Tool llamada con palabras clave: "${palabrasClave}"`);

          // Búsqueda combinada: semántica + por palabras clave
          let chunksSemánticos = [];
          let chunksLexicos = [];

          try {
            chunksSemánticos = await buscarPorEmbedding(pregunta);
          } catch (e) {
            console.warn('Búsqueda semántica falló, usando solo léxica:', e.message);
          }

          chunksLexicos = await buscarPorPalabrasClaveEnBD(palabrasClave);

          // Combinar y deduplicar por contenido
          const mapaChunks = new Map();
          [...chunksSemánticos, ...chunksLexicos].forEach(c => {
            if (!mapaChunks.has(c.contenido)) {
              mapaChunks.set(c.contenido, c);
            }
          });

          const chunksFinales = Array.from(mapaChunks.values()).slice(0, 5);

          if (chunksFinales.length > 0) {
            contextoFinal = chunksFinales
              .map((c, i) => `[Fragmento ${i + 1} de ${c.nombreArchivo}]:\n${c.contenido}`)
              .join('\n\n');

            fuentesFinales = [...new Set(chunksFinales.map(c => c.nombreArchivo))];
          } else {
            contextoFinal = 'No se encontraron documentos relevantes para esa consulta.';
          }

          resultadosHerramientas.push({
            functionResponse: {
              name: 'buscar_en_documentos',
              response: {
                contexto: contextoFinal,
                fuentes_encontradas: fuentesFinales.join(', ') || 'ninguna'
              }
            }
          });
        }
      }

      // 5. Enviar resultados de la herramienta al modelo para que genere la respuesta final
      resultado = await chat.sendMessage(resultadosHerramientas);
      respuesta = resultado.response;
      iteraciones++;
    }

    // 6. Obtener texto final
    const textoRespuesta = respuesta.text().trim();

    return res.json({
      respuesta: textoRespuesta || 'No pude generar una respuesta. Por favor intenta de nuevo.',
      fuentes: fuentesFinales
    });

  } catch (error) {
    console.error('Error en el agente conversacional RAG:', error);
    res.status(500).json({
      message: 'Error interno en el procesamiento de la IA.',
      error: error.message
    });
  }
};
