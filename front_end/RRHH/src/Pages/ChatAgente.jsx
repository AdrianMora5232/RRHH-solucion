import { useState, useEffect, useRef } from 'react';
import { chatService } from '../Services/chatService';

import '../Styles/Principal.css';

function ChatAgente() {
  const [mensajes, setMensajes] = useState([
    {
      id: 1,
      remitente: 'agente',
      texto: '¡Hola! Soy tu Asistente de IA de TalentFlow. Puedo responder cualquier duda que tengas sobre reglamentos, manuales de convivencia, políticas de vacaciones o directrices internas de la empresa. ¿En qué te puedo ayudar hoy?',
      fuentes: [],
      fecha: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [entrada, setEntrada] = useState('');
  const [cargando, setCargando] = useState(false);
  const mensajesEndRef = useRef(null);

  // Auto-scroll al final del chat cuando hay nuevos mensajes
  const scrollToBottom = () => {
    mensajesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [mensajes, cargando]);

  // Enviar pregunta
  const handleEnviar = async (e) => {
    e.preventDefault();
    if (!entrada.trim() || cargando) return;

    const textoPregunta = entrada;
    setEntrada('');
    
    // Añadir mensaje del usuario al chat
    const nuevoMensajeUsuario = {
      id: Date.now(),
      remitente: 'usuario',
      texto: textoPregunta,
      fecha: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    
    setMensajes(prev => [...prev, nuevoMensajeUsuario]);
    setCargando(true);

    try {
      // Llamar al servicio RAG
      const res = await chatService.preguntar(textoPregunta);
      
      const nuevoMensajeAgente = {
        id: Date.now() + 1,
        remitente: 'agente',
        texto: res.respuesta,
        fuentes: res.fuentes || [],
        fecha: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      
      setMensajes(prev => [...prev, nuevoMensajeAgente]);
    } catch (error) {
      const mensajeError = {
        id: Date.now() + 1,
        remitente: 'agente',
        texto: 'Lo siento, ocurrió un error al intentar conectarme con el motor de IA. Por favor, verifica que el backend y tu base de datos estén activos y configurados correctamente.',
        fuentes: [],
        esError: true,
        fecha: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMensajes(prev => [...prev, mensajeError]);
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="dashboard-container chat-layout-container">

      {/* Caja de Chat */}
      <div className="chat-box-card">
        {/* Cuerpo del Chat */}
        <div className="chat-body-messages">
          {mensajes.map((msg) => (
            <div key={msg.id} className={`message-bubble-wrapper ${msg.remitente}`}>
              <div className="message-avatar">
                {msg.remitente === 'agente' ? '🤖' : '👤'}
              </div>
              <div className="message-content-wrapper">
                <div className={`message-bubble ${msg.esError ? 'bubble-error' : ''}`}>
                  <p className="message-text">{msg.texto}</p>
                  
                  {/* Citar Fuentes si existen */}
                  {msg.fuentes && msg.fuentes.length > 0 && (
                    <div className="message-sources">
                      <span className="sources-label">Fuentes consultadas:</span>
                      <div className="sources-list">
                        {msg.fuentes.map((fuente, idx) => (
                          <span key={idx} className="source-tag">
                            📄 {fuente}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                <span className="message-time">{msg.fecha}</span>
              </div>
            </div>
          ))}

          {/* Indicador de Carga / IA Escribiendo */}
          {cargando && (
            <div className="message-bubble-wrapper agente">
              <div className="message-avatar">🤖</div>
              <div className="message-content-wrapper">
                <div className="message-bubble typing-bubble">
                  <div className="typing-dots">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                </div>
              </div>
            </div>
          )}
          <div ref={mensajesEndRef} />
        </div>

        {/* Input del Chat */}
        <form onSubmit={handleEnviar} className="chat-input-footer">
          <input
            type="text"
            className="chat-input-field"
            placeholder="Pregúntame sobre vacaciones, incapacidades, horarios, reglamento..."
            value={entrada}
            onChange={(e) => setEntrada(e.target.value)}
            disabled={cargando}
          />
          <button type="submit" className="btn btn-primary btn-chat-send" disabled={!entrada.trim() || cargando}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="22" y1="2" x2="11" y2="13" />
              <polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
          </button>
        </form>
      </div>
      
      <div className="chat-disclaimer">
        ⚠️ <strong>Nota:</strong> Este asistente está entrenado para responder con base a la documentación de recursos humanos provista. No tiene acceso a internet y no inventará directrices fuera de ella.
      </div>
    </div>
  );
}

export default ChatAgente;
