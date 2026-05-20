import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { empleadoService } from '../Services/empleadoService';
import '../Styles/Principal.css';

function CompPrincipal() {
  const [empleados, setEmpleados] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [busqueda, setBusqueda] = useState('');
  
  // Estado del Modal
  const [modalAbierto, setModalAbierto] = useState(false);
  const [empleadoActual, setEmpleadoActual] = useState(null); // null = creando, object = editando
  
  // Estado del Formulario
  const [formulario, setFormulario] = useState({
    nombre: '',
    apellido: '',
    email: '',
    telefono: '',
    puesto: '',
    salario: '',
    fechaIngreso: new Date().toISOString().split('T')[0]
  });
  
  // Estado de las Alertas (Notificaciones)
  const [alerta, setAlerta] = useState(null); // { tipo: 'success' | 'error', mensaje: '' }

  // Cargar datos al montar el componente
  const cargarEmpleados = async () => {
    try {
      setCargando(true);
      const data = await empleadoService.obtenerTodos();
      setEmpleados(data);
      setError(null);
    } catch (err) {
      setError('No se pudo establecer conexión con el servidor. Por favor, asegúrate de que el backend esté encendido.');
      console.error(err);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarEmpleados();
  }, []);

  // Mostrar alertas temporales
  const mostrarAlerta = (mensaje, tipo = 'success') => {
    setAlerta({ mensaje, tipo });
    setTimeout(() => {
      setAlerta(null);
    }, 4500);
  };

  // Manejar cambios en campos de texto
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormulario({
      ...formulario,
      [name]: value
    });
  };

  // Abrir modal de creación
  const abrirCrearModal = () => {
    setEmpleadoActual(null);
    setFormulario({
      nombre: '',
      apellido: '',
      email: '',
      telefono: '',
      puesto: '',
      salario: '',
      fechaIngreso: new Date().toISOString().split('T')[0]
    });
    setModalAbierto(true);
  };

  // Abrir modal de edición
  const abrirEditarModal = (empleado) => {
    setEmpleadoActual(empleado);
    setFormulario({
      nombre: empleado.nombre,
      apellido: empleado.apellido,
      email: empleado.email,
      telefono: empleado.telefono || '',
      puesto: empleado.puesto,
      salario: empleado.salario,
      fechaIngreso: empleado.fechaIngreso
    });
    setModalAbierto(true);
  };

  // Guardar datos del empleado (Crear o Editar)
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (empleadoActual) {
        const response = await empleadoService.actualizar(empleadoActual.id, formulario);
        mostrarAlerta(response.message || 'Empleado actualizado con éxito');
      } else {
        const response = await empleadoService.crear(formulario);
        mostrarAlerta(response.message || 'Empleado agregado con éxito');
      }
      setModalAbierto(false);
      cargarEmpleados();
    } catch (err) {
      mostrarAlerta(err.message || 'Error al procesar la solicitud.', 'error');
    }
  };

  // Eliminar empleado
  const handleEliminar = async (id, nombre, apellido) => {
    if (window.confirm(`¿Estás seguro de que deseas dar de baja a ${nombre} ${apellido}?`)) {
      try {
        const response = await empleadoService.eliminar(id);
        mostrarAlerta(response.message || 'Empleado eliminado con éxito');
        cargarEmpleados();
      } catch (err) {
        mostrarAlerta(err.message || 'Error al eliminar el empleado.', 'error');
      }
    }
  };

  // Filtrar empleados por término de búsqueda
  const empleadosFiltrados = empleados.filter(emp => {
    const termino = busqueda.toLowerCase();
    return (
      emp.nombre.toLowerCase().includes(termino) ||
      emp.apellido.toLowerCase().includes(termino) ||
      emp.email.toLowerCase().includes(termino) ||
      emp.puesto.toLowerCase().includes(termino)
    );
  });

  // Calcular estadísticas globales
  const totalEmpleados = empleados.length;
  const nominaMensual = empleados.reduce((sum, emp) => sum + parseFloat(emp.salario || 0), 0);
  const salarioPromedio = totalEmpleados > 0 ? nominaMensual / totalEmpleados : 0;

  // Formateador de moneda
  const formatearMoneda = (valor) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN'
    }).format(valor);
  };

  return (
    <div className="dashboard-container">
      {/* Sistema de Notificaciones Flotantes */}
      {alerta && (
        <div className={`alert-toast ${alerta.tipo}`}>
          <div className="alert-toast-content">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              {alerta.tipo === 'success' ? (
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" strokeLinecap="round" strokeLinejoin="round" />
              ) : (
                <circle cx="12" cy="12" r="10" />
              )}
              {alerta.tipo === 'success' ? (
                <polyline points="22 4 12 14.01 9 11.01" strokeLinecap="round" strokeLinejoin="round" />
              ) : (
                <>
                  <line x1="12" y1="8" x2="12" y2="12" strokeLinecap="round" strokeLinejoin="round" />
                  <line x1="12" y1="16" x2="12.01" y2="16" strokeLinecap="round" strokeLinejoin="round" />
                </>
              )}
            </svg>
            <span>{alerta.mensaje}</span>
          </div>
        </div>
      )}

      {/* Encabezado */}
      <header className="dashboard-header">
        <div className="header-brand">
          <div className="brand-logo">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
          </div>
          <div className="brand-text">
            <h1>TalentFlow</h1>
            <p>Plataforma Integral de Recursos Humanos</p>
          </div>
        </div>

        <nav className="header-nav-links">
          <Link to="/principal" className="nav-link active">Dashboard</Link>
          <Link to="/chat" className="nav-link">Preguntar a la IA</Link>
          <Link to="/documentos" className="nav-link">Gestión de Conocimiento</Link>
        </nav>
        
        <button className="btn btn-primary btn-add" onClick={abrirCrearModal}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="12" y1="5" x2="12" y2="19" strokeLinecap="round" strokeLinejoin="round" />
            <line x1="5" y1="12" x2="19" y2="12" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Registrar Empleado
        </button>
      </header>

      {/* Tarjetas de Estadísticas */}
      <section className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon employees-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
            </svg>
          </div>
          <div className="stat-info">
            <p className="stat-label">Total Empleados</p>
            <h3 className="stat-value">{cargando ? '...' : totalEmpleados}</h3>
            <span className="stat-trend positive">Colaboradores activos</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon payroll-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="2" y="4" width="20" height="16" rx="2" ry="2" />
              <line x1="12" y1="18" x2="12" y2="18" strokeLinecap="round" strokeLinejoin="round" />
              <line x1="12" y1="6" x2="12" y2="14" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div className="stat-info">
            <p className="stat-label">Nómina Mensual</p>
            <h3 className="stat-value">{cargando ? '...' : formatearMoneda(nominaMensual)}</h3>
            <span className="stat-trend info">Presupuesto mensual</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon avg-salary-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="12" y1="1" x2="12" y2="23" />
              <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
            </svg>
          </div>
          <div className="stat-info">
            <p className="stat-label">Salario Promedio</p>
            <h3 className="stat-value">{cargando ? '...' : formatearMoneda(salarioPromedio)}</h3>
            <span className="stat-trend info">Promedio por puesto</span>
          </div>
        </div>
      </section>

      {/* Contenido Principal */}
      <main className="dashboard-content">
        {/* Barra de Filtros */}
        <div className="search-bar-container">
          <div className="search-input-wrapper">
            <svg className="search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <input 
              type="text" 
              placeholder="Buscar por nombre, puesto o correo electrónico..." 
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="search-input"
            />
            {busqueda && (
              <button className="clear-search-btn" onClick={() => setBusqueda('')}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="18" y1="6" x2="6" y2="18" strokeLinecap="round" strokeLinejoin="round" />
                  <line x1="6" y1="6" x2="18" y2="18" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            )}
          </div>
        </div>

        {/* Tabla / Lista de Empleados */}
        {cargando ? (
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Sincronizando con la base de datos de RRHH...</p>
          </div>
        ) : error ? (
          <div className="error-state">
            <div className="error-icon">⚠️</div>
            <h3>Error de Conexión</h3>
            <p>{error}</p>
            <button className="btn btn-secondary btn-retry" onClick={cargarEmpleados}>
              Reintentar Conexión
            </button>
          </div>
        ) : empleadosFiltrados.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <circle cx="12" cy="12" r="10" />
                <path d="M8 12h8" />
              </svg>
            </div>
            <h3>No se encontraron empleados</h3>
            <p>
              {busqueda 
                ? 'Ningún registro coincide con los criterios de búsqueda.' 
                : 'Aún no hay colaboradores registrados en la base de datos.'
              }
            </p>
            {!busqueda && (
              <button className="btn btn-primary" onClick={abrirCrearModal}>
                Registrar primer empleado
              </button>
            )}
          </div>
        ) : (
          <div className="table-responsive">
            <table className="employee-table">
              <thead>
                <tr>
                  <th>Nombre Colaborador</th>
                  <th>Contacto</th>
                  <th>Puesto</th>
                  <th>Salario Mensual</th>
                  <th>Fecha Ingreso</th>
                  <th className="text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {empleadosFiltrados.map((emp) => (
                  <tr key={emp.id} className="table-row-animate">
                    <td>
                      <div className="user-profile-cell">
                        <div className="avatar-circle">
                          {emp.nombre.charAt(0)}{emp.apellido.charAt(0)}
                        </div>
                        <div className="user-name-wrapper">
                          <span className="user-fullname">{emp.nombre} {emp.apellido}</span>
                          <span className="user-id">ID: #{emp.id}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="contact-info-cell">
                        <span className="contact-email">{emp.email}</span>
                        <span className="contact-phone">{emp.telefono || 'Sin teléfono'}</span>
                      </div>
                    </td>
                    <td>
                      <span className="badge-role">{emp.puesto}</span>
                    </td>
                    <td className="font-semibold">
                      {formatearMoneda(emp.salario)}
                    </td>
                    <td className="text-muted">
                      {emp.fechaIngreso}
                    </td>
                    <td>
                      <div className="actions-cell">
                        <button 
                          className="btn-action edit-btn" 
                          onClick={() => abrirEditarModal(emp)}
                          title="Editar información"
                        >
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                            <path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                          </svg>
                        </button>
                        <button 
                          className="btn-action delete-btn" 
                          onClick={() => handleEliminar(emp.id, emp.nombre, emp.apellido)}
                          title="Dar de baja"
                        >
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <polyline points="3 6 5 6 21 6" />
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>

      {/* Modal para Crear / Editar Empleado */}
      {modalAbierto && (
        <div className="modal-backdrop">
          <div className="modal-container animated zoomIn">
            <div className="modal-header">
              <h3>{empleadoActual ? 'Editar Empleado' : 'Registrar Nuevo Empleado'}</h3>
              <button className="modal-close-btn" onClick={() => setModalAbierto(false)}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="modal-form">
              <div className="form-row-grid">
                <div className="form-group">
                  <label htmlFor="nombre">Nombre <span className="required">*</span></label>
                  <input 
                    type="text" 
                    id="nombre" 
                    name="nombre" 
                    value={formulario.nombre}
                    onChange={handleChange}
                    required 
                    placeholder="Ej. Juan"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="apellido">Apellido <span className="required">*</span></label>
                  <input 
                    type="text" 
                    id="apellido" 
                    name="apellido" 
                    value={formulario.apellido}
                    onChange={handleChange}
                    required 
                    placeholder="Ej. Pérez"
                  />
                </div>
              </div>

              <div className="form-row-grid">
                <div className="form-group">
                  <label htmlFor="email">Correo Electrónico <span className="required">*</span></label>
                  <input 
                    type="email" 
                    id="email" 
                    name="email" 
                    value={formulario.email}
                    onChange={handleChange}
                    required 
                    placeholder="correo@empresa.com"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="telefono">Teléfono de Contacto</label>
                  <input 
                    type="tel" 
                    id="telefono" 
                    name="telefono" 
                    value={formulario.telefono}
                    onChange={handleChange}
                    placeholder="55-1234-5678"
                  />
                </div>
              </div>

              <div className="form-row-grid">
                <div className="form-group">
                  <label htmlFor="puesto">Puesto de Trabajo <span className="required">*</span></label>
                  <input 
                    type="text" 
                    id="puesto" 
                    name="puesto" 
                    value={formulario.puesto}
                    onChange={handleChange}
                    required 
                    placeholder="Ej. Desarrollador Web, HR Manager"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="salario">Salario Mensual (MXN) <span className="required">*</span></label>
                  <input 
                    type="number" 
                    id="salario" 
                    name="salario" 
                    step="0.01" 
                    min="0"
                    value={formulario.salario}
                    onChange={handleChange}
                    required 
                    placeholder="Ej. 25000"
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="fechaIngreso">Fecha de Ingreso <span className="required">*</span></label>
                <input 
                  type="date" 
                  id="fechaIngreso" 
                  name="fechaIngreso" 
                  value={formulario.fechaIngreso}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="modal-actions-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalAbierto(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  {empleadoActual ? 'Guardar Cambios' : 'Registrar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default CompPrincipal;