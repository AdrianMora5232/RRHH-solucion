import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import ChatAgente from "../Pages/ChatAgente";
import DocumentosAdmin from '../Pages/DocumentosAdmin';

function Rutas() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<ChatAgente />} />
        <Route path="/documentos" element={<DocumentosAdmin />} />
      </Routes>
    </Router>
  );
}

export default Rutas;
