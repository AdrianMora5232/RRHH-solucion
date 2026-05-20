const API_URL = 'http://localhost:3000/api/chat';

export const chatService = {
  // Enviar pregunta al agente de IA
  async preguntar(pregunta) {
    try {
      const response = await fetch(`${API_URL}/ask`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ pregunta })
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Error en la comunicación con el agente.');
      }
      return data; // { respuesta, fuentes }
    } catch (error) {
      console.error('Chat Service Error:', error);
      throw error;
    }
  }
};
