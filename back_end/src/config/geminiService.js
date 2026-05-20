const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

// Inicializar la API de Gemini
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

/**
 * Genera el vector de embedding para un fragmento de texto usando text-embedding-004.
 * @param {string} texto El texto a vectorizar.
 * @returns {Promise<number[]>} Array de floats que representa el embedding.
 */
async function generarEmbedding(texto) {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('Falta la variable de entorno GEMINI_API_KEY.');
  }
  try {
    const model = genAI.getGenerativeModel({ model: "text-embedding-004" });
    const result = await model.embedContent(texto);
    return result.embedding.values;
  } catch (error) {
    console.error('Error generating embedding:', error);
    throw new Error('Error al conectar con el servicio de embeddings de Gemini: ' + error.message);
  }
}

/**
 * Genera una respuesta basada estrictamente en el contexto recuperado de los documentos.
 * @param {string} contexto Texto consolidador de los fragmentos recuperados.
 * @param {string} pregunta Pregunta del usuario.
 * @returns {Promise<string>} Respuesta de la IA.
 */
async function generarRespuestaConContexto(contexto, pregunta) {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('Falta la variable de entorno GEMINI_API_KEY.');
  }
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    const prompt = `Eres un asistente de Inteligencia Artificial para el departamento de Recursos Humanos (RRHH). Tu objetivo es responder la pregunta del usuario utilizando exclusivamente la documentación interna de la empresa proporcionada en la sección "Contexto".

REGLAS CRÍTICAS DE RESPUESTA:
1. Responde UNICAMENTE basándote en la información provista en el Contexto.
2. Si la respuesta no está presente de forma explícita o no se deduce directamente del Contexto, debes responder exactamente con esta frase: "Lo siento, no encontré esa información en la documentación de la empresa."
3. NO inventes información, no asumas nada fuera de lo provisto, y no utilices conocimiento externo general que no esté respaldado por el Contexto.
4. Mantén un tono formal, servicial y profesional.

---
Contexto de la empresa:
${contexto}
---

Pregunta del colaborador:
${pregunta}

Respuesta:`;

    const result = await model.generateContent(prompt);
    return result.response.text();
  } catch (error) {
    console.error('Error generating content with Gemini:', error);
    throw new Error('Error al procesar la respuesta con el asistente de IA: ' + error.message);
  }
}

module.exports = {
  generarEmbedding,
  generarRespuestaConContexto
};
