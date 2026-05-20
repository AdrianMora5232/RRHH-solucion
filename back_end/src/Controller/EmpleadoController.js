const Empleado = require('../Models/Empleado');

// Obtener todos los empleados
exports.obtenerEmpleados = async (req, res) => {
  try {
    const empleados = await Empleado.findAll({
      order: [['id', 'DESC']]
    });
    res.json(empleados);
  } catch (error) {
    res.status(500).json({
      message: 'Error al obtener los empleados.',
      error: error.message
    });
  }
};

// Obtener un empleado por ID
exports.obtenerEmpleadoPorId = async (req, res) => {
  try {
    const empleado = await Empleado.findByPk(req.params.id);
    if (!empleado) {
      return res.status(404).json({ message: 'Empleado no encontrado.' });
    }
    res.json(empleado);
  } catch (error) {
    res.status(500).json({
      message: 'Error al obtener el empleado.',
      error: error.message
    });
  }
};

// Crear un nuevo empleado
exports.crearEmpleado = async (req, res) => {
  try {
    const { nombre, apellido, email, telefono, puesto, salario, fechaIngreso } = req.body;
    
    // Validar si el email ya existe
    const existeEmpleado = await Empleado.findOne({ where: { email } });
    if (existeEmpleado) {
      return res.status(400).json({ message: 'El correo electrónico ya está registrado.' });
    }

    const nuevoEmpleado = await Empleado.create({
      nombre,
      apellido,
      email,
      telefono,
      puesto,
      salario,
      fechaIngreso
    });

    res.status(201).json({
      message: 'Empleado creado con éxito.',
      empleado: nuevoEmpleado
    });
  } catch (error) {
    res.status(400).json({
      message: 'Error al crear el empleado.',
      error: error.message
    });
  }
};

// Actualizar un empleado existente
exports.actualizarEmpleado = async (req, res) => {
  try {
    const empleado = await Empleado.findByPk(req.params.id);
    if (!empleado) {
      return res.status(404).json({ message: 'Empleado no encontrado.' });
    }

    const { nombre, apellido, email, telefono, puesto, salario, fechaIngreso } = req.body;

    // Si cambia el correo, validar que no esté duplicado
    if (email && email !== empleado.email) {
      const existeEmail = await Empleado.findOne({ where: { email } });
      if (existeEmail) {
        return res.status(400).json({ message: 'El correo electrónico ya está registrado por otro empleado.' });
      }
    }

    await empleado.update({
      nombre,
      apellido,
      email,
      telefono,
      puesto,
      salario,
      fechaIngreso
    });

    res.json({
      message: 'Empleado actualizado con éxito.',
      empleado
    });
  } catch (error) {
    res.status(400).json({
      message: 'Error al actualizar el empleado.',
      error: error.message
    });
  }
};

// Eliminar un empleado
exports.eliminarEmpleado = async (req, res) => {
  try {
    const empleado = await Empleado.findByPk(req.params.id);
    if (!empleado) {
      return res.status(404).json({ message: 'Empleado no encontrado.' });
    }

    await empleado.destroy();
    res.json({ message: 'Empleado eliminado con éxito.' });
  } catch (error) {
    res.status(500).json({
      message: 'Error al eliminar el empleado.',
      error: error.message
    });
  }
};
