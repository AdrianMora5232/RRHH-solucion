const API_URL = 'http://localhost:5000/api/documentos';

export const documentoService = {
  // Obtener lista de todos los PDFs indexados
  async obtenerTodos() {
    try {
      const response = await fetch(API_URL);
      if (!response.ok) {
        throw new Error('Error al obtener la lista de documentos.');
      }
      return await response.json();
    } catch (error) {
      console.error('Documento Service Error:', error);
      throw error;
    }
  },

  // Subir y vectorizar un archivo PDF
  async subir(file) {
    try {
      const formData = new FormData();
      formData.append('documento', file);

      const response = await fetch(`${API_URL}/upload`, {
        method: 'POST',
        body: formData // Fetch establece el Content-Type adecuado de forma automática
      });
      
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Error al subir el archivo PDF.');
      }
      return data;
    } catch (error) {
      console.error('Documento Service Error:', error);
      throw error;
    }
  },

  // Eliminar un PDF del índice vectorial
  async eliminar(id) {
    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: 'DELETE'
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Error al eliminar el documento.');
      }
      return data;
    } catch (error) {
      console.error('Documento Service Error:', error);
      throw error;
    }
  }
};
