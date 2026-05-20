const express = require('express');
const router = express.Router();
const chatController = require('../Controller/ChatController');

// Ruta para hacer preguntas al agente de IA
router.post('/ask', chatController.preguntarAgente);

module.exports = router;
