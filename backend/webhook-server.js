// webhook-server.js
const express = require('express');
const bodyParser = require('body-parser');
const winston = require('winston');
const fs = require('fs');
const path = require('path');

// Certifique-se de que o diretório de logs existe
const logsDir = path.join(__dirname, 'logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

// Configuração do logger
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    }),
    new winston.transports.File({ 
      filename: path.join(logsDir, 'webhook.log')
    })
  ]
});

// Armazenamento em memória para os eventos de webhook
const webhookEvents = [];

// Inicialização do app Express
const app = express();
app.use(bodyParser.json());

// Rota principal do webhook
app.post('/webhook', (req, res) => {
  const { messageId, to, status, timestamp, originalMessage } = req.body;
  
  logger.info(`Webhook recebido para mensagem ${messageId}`, {
    messageId,
    to,
    status,
    timestamp,
    messageBody: originalMessage?.body || 'N/A'
  });
  
  // Armazena o evento para visualização posterior
  webhookEvents.unshift({
    messageId,
    to,
    status,
    timestamp: timestamp || new Date(),
    messageBody: originalMessage?.body || 'N/A'
  });
  
  // Mantém apenas os últimos 100 eventos
  if (webhookEvents.length > 100) {
    webhookEvents.pop();
  }
  
  res.status(200).json({ success: true });
});

// Rota para visualizar eventos armazenados
app.get('/events', (req, res) => {
  res.json({
    count: webhookEvents.length,
    events: webhookEvents
  });
});

// Página inicial simples
app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>WhatsApp Webhook Server</title>
      <style>
        body { font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 20px; }
        h1 { color: #075e54; }
        .box { border: 1px solid #ddd; padding: 15px; border-radius: 4px; margin: 15px 0; }
        .event { border-bottom: 1px solid #eee; padding: 10px 0; }
        .status-SENT { color: #075e54; }
        .status-DELIVERED { color: #128c7e; }
        .status-READ { color: #25d366; }
        .status-FAILED { color: #e74c3c; }
        .status-PENDING { color: #95a5a6; }
        .refresh { background: #075e54; color: white; border: none; padding: 10px 15px; border-radius: 4px; cursor: pointer; }
        .timestamp { font-size: 0.8em; color: #999; }
      </style>
      <script>
        // Função para atualizar a lista de eventos
        function updateEvents() {
          fetch('/events')
            .then(response => response.json())
            .then(data => {
              const eventsContainer = document.getElementById('events');
              eventsContainer.innerHTML = '';
              
              if (data.events.length === 0) {
                eventsContainer.innerHTML = '<p>Nenhum evento recebido ainda.</p>';
                return;
              }
              
              data.events.forEach(event => {
                const eventDiv = document.createElement('div');
                eventDiv.className = 'event';
                
                const timestamp = new Date(event.timestamp);
                const formattedTime = timestamp.toLocaleString();
                
                eventDiv.innerHTML = 
                  '<p><strong>Mensagem ID:</strong> ' + event.messageId + '</p>' +
                  '<p><strong>Destinatário:</strong> ' + event.to + '</p>' +
                  '<p><strong>Status:</strong> <span class="status-' + event.status + '">' + event.status + '</span></p>' +
                  '<p><strong>Conteúdo:</strong> ' + event.messageBody + '</p>' +
                  '<p class="timestamp">' + formattedTime + '</p>';
                
                eventsContainer.appendChild(eventDiv);
              });
            })
            .catch(error => {
              console.error('Erro ao buscar eventos:', error);
            });
        }
        
        // Atualiza eventos a cada 5 segundos
        setInterval(updateEvents, 5000);
        
        // Atualiza eventos quando a página carrega
        document.addEventListener('DOMContentLoaded', updateEvents);
      </script>
    </head>
    <body>
      <h1>Servidor de Webhook para WhatsApp</h1>
      
      <div class="box">
        <h2>Configuração</h2>
        <p><strong>URL do Webhook:</strong> http://localhost:5000/webhook</p>
        <p>Configure esta URL no arquivo .env de sua aplicação WhatsApp.</p>
      </div>
      
      <div class="box">
        <h2>Eventos Recebidos</h2>
        <button class="refresh" onclick="updateEvents()">Atualizar</button>
        <div id="events">
          <p>Carregando eventos...</p>
        </div>
      </div>
    </body>
    </html>
  `);
});

// Inicialização do servidor
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  logger.info(`Servidor de webhook rodando em http://localhost:${PORT}`);
  logger.info(`Abra http://localhost:${PORT} no navegador para visualizar os eventos`);
});