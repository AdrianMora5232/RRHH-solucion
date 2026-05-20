const API_URL = 'http://localhost:5000/api/empleados';

export const empleadoService = {
  // Obtener todos los empleados
  async obtenerTodos() {
    try {
      const response = await fetch(API_URL);
      if (!response.ok) {
        throw new Error('Error al obtener la lista de empleados.');
      }
      return await response.json();
    } catch (error) {
      console.error('Service error:', error);
      throw error;
    }
  },

  // Obtener un empleado por ID
  async obtenerPorId(id) {
    try {
      const response = await fetch(`${API_URL}/${id}`);
      if (!response.ok) {
        throw new Error(`Error al obtener el empleado con ID: ${id}`);
      }
      return await response.json();
    } catch (error) {
      console.error('Service error:', error);
      throw error;
    }
  },

  // Crear un empleado
  async crear(empleadoData) {
    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(empleadoData),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Error al guardar el empleado.');
      }
      return data;
    } catch (error) {
      console.error('Service error:', error);
      throw error;
    }
  },

  // Actualizar un empleado
  async actualizar(id, empleadoData) {
    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(empleadoData),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Error al actualizar el empleado.');
      }
      return data;
    } catch (error) {
      console.error('Service error:', error);
      throw error;
    }
  },

  // Eliminar un empleado
  async eliminar(id) {
    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: 'DELETE',
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Error al eliminar el empleado.');
      }
      return data;
    } catch (error) {
      console.error('Service error:', error);
      throw error;
    }
  }
};
