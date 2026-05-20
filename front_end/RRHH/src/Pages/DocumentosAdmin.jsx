import { useState, useEffect } from 'react';
import { documentoService } from '../Services/documentoService';
import { Link } from 'react-router-dom';
import '../Styles/Principal.css';

function DocumentosAdmin() {
  const [documentos, setDocumentos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [subiendo, setSubiendo] = useState(false);
  const [archivo, setArchivo] = useState(null);
  const [alerta, setAlerta] = useState(null);

  const cargarDocumentos = async () => {
    try {
      setCargando(true);
      const data = await documentoService.obtenerTodos();
      setDocumentos(data);
    } catch (err) {
      console.error(err);
      mostrarAlerta('Error al obtener la lista de documentos de la base de datos.', 'error');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarDocumentos();
  }, []);

  const mostrarAlerta = (mensaje, tipo = 'success') => {
    setAlerta({ mensaje, tipo });
    setTimeout(() => {
      setAlerta(null);
    }, 4500);
  };

  // Manejar selección de archivo
  const handleCambioArchivo = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      if (selectedFile.type !== 'application/pdf') {
        mostrarAlerta('Por favor, selecciona únicamente archivos en formato PDF.', 'error');
        setArchivo(null);
        e.target.value = '';
        return;
      }
      setArchivo(selectedFile);
    }
  };

  // Enviar y vectorizar el archivo PDF
  const handleSubir = async (e) => {
    e.preventDefault();
    if (!archivo) return;

    setSubiendo(true);
    try {
      await documentoService.subir(archivo);
      mostrarAlerta(`El documento "${archivo.name}" se procesó e indexó correctamente.`);
      setArchivo(null);
      // Reset input
      const fileInput = document.getElementById('documento-input');
      if (fileInput) fileInput.value = '';
      cargarDocumentos();
    } catch (err) {
      console.error(err);
      mostrarAlerta(err.message || 'Error al procesar el archivo PDF. Intenta nuevamente.', 'error');
    } finally {
      setSubiendo(false);
    }
  };

  // Eliminar documento
  const handleEliminar = async (id, nombre) => {
    if (window.confirm(`¿Estás seguro de que deseas eliminar el documento "${nombre}"? El agente de IA ya no recordará esta información.`)) {
      try {
        await documentoService.eliminar(id);
        mostrarAlerta('Documento des-indexado con éxito de la base de conocimiento.');
        cargarDocumentos();
      } catch (err) {
        console.error(err);
        mostrarAlerta('Error al eliminar el documento.', 'error');
      }
    }
  };

  // Formateador de fecha
  const formatearFecha = (fechaStr) => {
    return new Date(fechaStr).toLocaleDateString('es-MX', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="dashboard-container">
      {/* Sistema de Notificaciones */}
      {alerta && (
        <div className={`alert-toast ${alerta.tipo}`}>
          <div className="alert-toast-content">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              {alerta.tipo === 'success' ? (
                <polyline points="22 4 12 14.01 9 11.01" />
              ) : (
                <>
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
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
          <Link to="/principal" className="nav-link">Dashboard</Link>
          <Link to="/chat" className="nav-link">Preguntar a la IA</Link>
          <Link to="/documentos" className="nav-link active">Gestión de Conocimiento</Link>
        </nav>

        <div className="header-actions">
          <Link to="/principal" className="btn btn-secondary">
            Volver
          </Link>
        </div>
      </header>

      {/* Grid: Subir Archivo + Listado */}
      <div className="rag-admin-grid">
        {/* Lado Izquierdo: Cargar Documento */}
        <div className="rag-card upload-rag-card">
          <h3>Indexar Nueva Información</h3>
          <p className="rag-card-subtitle">
            El sistema extraerá el texto del PDF, lo segmentará y generará vectores semánticos con Google Gemini para cargarlos en memoria.
          </p>

          <form onSubmit={handleSubir} className="rag-upload-form">
            <div className="upload-dropzone">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="upload-dropzone-icon">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
              </svg>
              
              <span className="dropzone-text">
                {archivo ? `Archivo seleccionado: ${archivo.name}` : 'Arrastra o selecciona un manual en formato PDF'}
              </span>
              
              <input 
                type="file" 
                id="documento-input" 
                accept=".pdf"
                onChange={handleCambioArchivo}
                className="file-hidden-input"
                disabled={subiendo}
                required
              />
              
              <label htmlFor="documento-input" className="btn btn-secondary dropzone-btn">
                Seleccionar PDF
              </label>
            </div>

            <button type="submit" className="btn btn-primary btn-upload-submit" disabled={!archivo || subiendo}>
              {subiendo ? (
                <>
                  <div className="spinner spinner-sm"></div>
                  Procesando e Indexando PDF...
                </>
              ) : (
                'Procesar e Indexar Documento'
              )}
            </button>
          </form>
          
          {subiendo && (
            <div className="rag-upload-loader-info">
              💡 <strong>¿Qué está ocurriendo?</strong> Estamos leyendo el PDF, extrayendo su texto de forma limpia, separándolo en fragmentos lógicos de 800 caracteres y generando vectores matemáticos de 768 dimensiones con Gemini. Esto toma unos segundos dependiendo del tamaño del PDF.
            </div>
          )}
        </div>

        {/* Lado Derecho: Documentos Existentes */}
        <div className="rag-card list-rag-card">
          <h3>Documentos en la Base de Conocimiento ({documentos.length})</h3>
          
          {cargando ? (
            <div className="loading-state card-inner-loader">
              <div className="spinner"></div>
              <p>Cargando archivos indexados...</p>
            </div>
          ) : documentos.length === 0 ? (
            <div className="empty-state card-inner-empty">
              <div className="empty-icon">📂</div>
              <h3>Sin documentos indexados</h3>
              <p>El agente conversacional responderá con respuestas genéricas o de no-encontrado hasta que subas el primer manual de la empresa.</p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="employee-table rag-documents-table">
                <thead>
                  <tr>
                    <th>Nombre del Archivo</th>
                    <th>Fecha Sincronización</th>
                    <th className="text-right">Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {documentos.map((doc) => (
                    <tr key={doc.id} className="table-row-animate">
                      <td>
                        <div className="user-profile-cell">
                          <span className="doc-avatar">📄</span>
                          <span className="user-fullname">{doc.nombreArchivo}</span>
                        </div>
                      </td>
                      <td className="text-muted">
                        {formatearFecha(doc.createdAt)}
                      </td>
                      <td>
                        <div className="actions-cell">
                          <button 
                            className="btn-action delete-btn" 
                            onClick={() => handleEliminar(doc.id, doc.nombreArchivo)}
                            title="Des-indexar documento"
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
        </div>
      </div>
    </div>
  );
}

export default DocumentosAdmin;
