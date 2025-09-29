// app.js - Servidor principal com API, QR Code e Webhook integrados
require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const morgan = require('morgan');
const swaggerJsDoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');
const winston = require('winston');
const fs = require('fs');
const path = require('path');
const http = require('http');
const cors = require('cors');
const QRCode = require('qrcode'); // Importação do QRCode

// Importando os serviços
const whatsappService = require('./services/whatsappService');
const messageController = require('./controllers/messageController');

// Certifique-se de que o diretório de logs existe
const logsDir = path.join(__dirname, 'logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

// Configuração do Logger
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
    new winston.transports.File({ filename: path.join(logsDir, 'error.log'), level: 'error' }),
    new winston.transports.File({ filename: path.join(logsDir, 'combined.log') })
  ]
});

// Configuração do Swagger
const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'API de Envio de Mensagens WhatsApp',
      version: '1.0.0',
      description: 'API para envio e monitoramento de mensagens do WhatsApp'
    },
    servers: [
      {
        url: 'http://localhost:3000',
        description: 'Servidor de Desenvolvimento'
      }
    ]
  },
  apis: ['./routes/*.js', './app.js']
};

const swaggerDocs = swaggerJsDoc(swaggerOptions);

// Inicialização do Aplicativo
const app = express();

// Configuração do CORS para permitir acesso pelo front-end
app.use(cors({
  origin: '*', // Em produção, você deve especificar a origem exata
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(morgan('dev'));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Configuração do Swagger UI
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocs));

// Armazenamento em memória para os eventos de webhook e conexões
const webhookEvents = [];
const connections = [];
/**
 * @swagger
 * /api/connections:
 *   get:
 *     summary: Lista todas as conexões de WhatsApp
 *     description: Retorna a lista de todas as conexões de WhatsApp configuradas
 *     tags: [Connections]
 *     responses:
 *       200:
 *         description: Lista de conexões
 */
app.get('/api/connections', (req, res) => {
  const connectionList = whatsappService.getActiveConnections();
  
  res.json({
    success: true,
    data: connectionList
  });
});

/**
 * @swagger
 * /api/connections:
 *   post:
 *     summary: Cria uma nova conexão de WhatsApp
 *     description: Adiciona uma nova conexão para autenticação
 *     tags: [Connections]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *             properties:
 *               name:
 *                 type: string
 *                 description: Nome da conexão
 *     responses:
 *       201:
 *         description: Conexão criada com sucesso
 *       400:
 *         description: Dados inválidos
 */
app.post('/api/connections', async (req, res) => {
  const { name } = req.body;
  
  if (!name) {
    return res.status(400).json({
      success: false,
      error: 'O nome da conexão é obrigatório'
    });
  }
  
  try {
    const newConnection = await whatsappService.createConnection(name);
    
    res.status(201).json({
      success: true,
      message: 'Conexão criada com sucesso',
      data: newConnection
    });
  } catch (error) {
    logger.error(`Erro ao criar conexão: ${error.message}`);
    res.status(500).json({
      success: false,
      error: 'Erro ao criar conexão'
    });
  }
});

/**
 * @swagger
 * /api/connections/{id}:
 *   delete:
 *     summary: Remove uma conexão existente
 *     description: Exclui uma conexão do WhatsApp pelo seu ID
 *     tags: [Connections]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *         description: ID da conexão
 *     responses:
 *       200:
 *         description: Conexão removida com sucesso
 *       404:
 *         description: Conexão não encontrada
 *       500:
 *         description: Erro no servidor
 */
app.delete('/api/connections/:id', async (req, res) => {
  const { id } = req.params;
  
  // Não permite excluir a conexão principal
  if (id === "main") {
    return res.status(400).json({
      success: false,
      error: 'A conexão principal não pode ser excluída'
    });
  }
  
  try {
    const result = await whatsappService.deleteConnection(id);
    
    if (!result) {
      return res.status(404).json({
        success: false,
        error: 'Conexão não encontrada'
      });
    }
    
    res.json({
      success: true,
      message: 'Conexão removida com sucesso'
    });
  } catch (error) {
    logger.error(`Erro ao excluir conexão ${id}: ${error.message}`);
    res.status(500).json({
      success: false,
      error: 'Erro ao excluir conexão'
    });
  }
});

/**
 * @swagger
 * /api/connections/{id}/status:
 *   put:
 *     summary: Atualiza o status de uma conexão
 *     description: Conecta ou desconecta uma conexão existente
 *     tags: [Connections]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *         description: ID da conexão
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - status
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [connected, disconnected]
 *                 description: Novo status da conexão
 *     responses:
 *       200:
 *         description: Status atualizado com sucesso
 *       404:
 *         description: Conexão não encontrada
 */
app.put('/api/connections/:id/status', async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  
  if (status === "disconnected") {
    try {
      const result = await whatsappService.logoutConnection(id);
      
      if (!result) {
        return res.status(404).json({
          success: false,
          error: 'Conexão não encontrada'
        });
      }
      
      res.json({
        success: true,
        message: 'Conexão desconectada com sucesso',
        data: {
          id,
          status: "disconnected"
        }
      });
    } catch (error) {
      logger.error(`Erro ao desconectar conexão ${id}: ${error.message}`);
      res.status(500).json({
        success: false,
        error: 'Erro ao desconectar conexão'
      });
    }
  } else if (status === "connected") {
    try {
      await whatsappService.initialize(id);
      
      res.json({
        success: true,
        message: 'Inicialização da conexão solicitada',
        data: {
          id,
          status: "initializing"
        }
      });
    } catch (error) {
      logger.error(`Erro ao inicializar conexão ${id}: ${error.message}`);
      res.status(500).json({
        success: false,
        error: 'Erro ao inicializar conexão'
      });
    }
  } else {
    res.status(400).json({
      success: false,
      error: 'Status inválido. Use "connected" ou "disconnected"'
    });
  }
});

/**
 * @swagger
 * /api/connections/{id}/qrcode-image:
 *   get:
 *     summary: Obtém a imagem do QR code para uma conexão específica
 *     description: Retorna diretamente a imagem do QR code para autenticação
 *     tags: [Connections]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *         description: ID da conexão
 *     responses:
 *       200:
 *         description: Imagem do QR code
 *         content:
 *           image/png:
 *             schema:
 *               type: string
 *               format: binary
 *       404:
 *         description: Conexão não encontrada
 */
app.get('/api/connections/:id/qrcode-image', async (req, res) => {
  const { id } = req.params;
  
  // Verificar se a conexão existe
  const connectionExists = whatsappService.getActiveConnections().some(conn => conn.id === id);
  
  if (!connectionExists) {
    return res.status(404).json({
      success: false,
      error: `Conexão ${id} não encontrada`
    });
  }
  
  // Se a conexão não estiver inicializada, inicie-a
  if (!whatsappService.isConnectionInitialized(id)) {
    logger.info(`Inicializando conexão ${id} para fornecer QR code`);
    
    try {
      // Tenta iniciar a conexão de forma não bloqueante
      // IMPORTANTE: Aqui usamos uma Promise não-await para não bloquear a resposta
      whatsappService.initialize(id).catch(err => {
        logger.error(`Erro ao inicializar conexão ${id}: ${err.message}`);
      });
      
      // Responde com uma imagem "Inicializando"
      QRCode.toBuffer(`Inicializando conexão ${id}.\nPor favor, aguarde...`, {
        errorCorrectionLevel: 'H',
        width: 300,
        margin: 1,
        color: {
          dark: '#075E54',
          light: '#FFFFFF'
        }
      })
      .then(buffer => {
        res.set('Content-Type', 'image/png');
        res.send(buffer);
      })
      .catch(err => {
        logger.error('Erro ao gerar imagem de inicialização:', err);
        res.status(500).json({
          success: false,
          error: 'Erro ao gerar imagem de inicialização'
        });
      });
      return;
    } catch (error) {
      logger.error(`Erro direto ao inicializar conexão ${id}: ${error.message}`);
      
      // Mesmo com erro, tenta gerar uma imagem informativa
      QRCode.toBuffer(`Erro ao inicializar conexão ${id}.\nPor favor, tente novamente.`, {
        errorCorrectionLevel: 'H',
        width: 300,
        margin: 1,
        color: {
          dark: '#e74c3c',
          light: '#FFFFFF'
        }
      })
      .then(buffer => {
        res.set('Content-Type', 'image/png');
        res.send(buffer);
      })
      .catch(err => {
        res.status(500).json({
          success: false,
          error: 'Erro ao processar solicitação de QR code'
        });
      });
      return;
    }
  }
  
  const { qrImage, isClientReady } = whatsappService.getLastQR(id);
  
  if (isClientReady) {
    // Se já está conectado, mostrar imagem informativa
    QRCode.toBuffer('WhatsApp já está conectado.\nPara um novo QR code, desconecte primeiro.', {
      errorCorrectionLevel: 'H',
      width: 300,
      margin: 1,
      color: {
        dark: '#e74c3c',
        light: '#FFFFFF'
      }
    })
    .then(buffer => {
      res.set('Content-Type', 'image/png');
      res.send(buffer);
    })
    .catch(err => {
      logger.error('Erro ao gerar imagem de status:', err);
      res.status(500).json({
        success: false,
        error: 'Erro ao gerar imagem de status'
      });
    });
    return;
  }
  
  if (!qrImage) {
    // Se não houver QR code disponível (ainda não foi gerado), crie uma imagem de "aguardando"
    QRCode.toBuffer('Aguardando geração do QR code...\nAtualize a página em alguns segundos.', {
      errorCorrectionLevel: 'H',
      width: 300,
      margin: 1,
      color: {
        dark: '#075E54',
        light: '#FFFFFF'
      }
    })
    .then(buffer => {
      res.set('Content-Type', 'image/png');
      res.send(buffer);
    })
    .catch(err => {
      logger.error('Erro ao gerar imagem de aguardando:', err);
      res.status(500).json({
        success: false,
        error: 'Erro ao gerar imagem de aguardando'
      });
    });
    return;
  }
  
  // Extrai os dados de base64 da string data:image/png;base64,...
  const base64Data = qrImage.replace(/^data:image\/png;base64,/, '');
  const imgBuffer = Buffer.from(base64Data, 'base64');
  
  // Define o tipo de conteúdo como imagem PNG
  res.set('Content-Type', 'image/png');
  res.send(imgBuffer);
});
  

/**
 * @swagger
 * /api/connections/{id}/qrcode:
 *   get:
 *     summary: Obtém o QR code para uma conexão específica
 *     description: Retorna o QR code atual para autenticação do WhatsApp ou o status da conexão
 *     tags: [Connections]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *         description: ID da conexão
 *     responses:
 *       200:
 *         description: QR code ou status da conexão obtido com sucesso
 *       404:
 *         description: Conexão não encontrada
 */
app.get('/api/connections/:id/qrcode', (req, res) => {
  const { id } = req.params;
  
  // Verificar se a conexão existe
  const connectionExists = whatsappService.getActiveConnections().some(conn => conn.id === id);
  
  if (!connectionExists) {
    return res.status(404).json({
      success: false,
      error: `Conexão ${id} não encontrada`
    });
  }
  
  // Tentar inicializar a conexão se ela não estiver inicializada
  if (!whatsappService.isConnectionInitialized(id)) {
    try {
      // Inicializar de forma não-bloqueante
      whatsappService.initialize(id).catch(err => 
        logger.error(`Erro ao inicializar conexão ${id} durante acesso ao QR code: ${err.message}`)
      );
      
      return res.json({
        success: true,
        ready: false,
        message: `Inicializando conexão ${id}. Por favor, aguarde alguns segundos e tente novamente.`,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      logger.error(`Erro ao inicializar conexão ${id}: ${error.message}`);
      return res.status(500).json({
        success: false,
        error: `Erro ao inicializar conexão: ${error.message}`
      });
    }
  }
  
  const { qrImage, isClientReady, timestamp } = whatsappService.getLastQR(id);
  
  // Se o cliente estiver conectado
  if (isClientReady) {
    return res.json({
      success: true,
      ready: true,
      message: 'WhatsApp já está conectado. Para um novo QR code, desconecte primeiro.',
      timestamp: timestamp || new Date().toISOString()
    });
  }
  
  // Se o QR code ainda não foi gerado
  if (!qrImage) {
    return res.json({
      success: true,
      ready: false,
      message: 'Aguardando geração do QR code. Tente novamente em alguns segundos.',
      timestamp: new Date().toISOString()
    });
  }
  
  // QR code disponível para escaneamento
  res.json({
    success: true,
    ready: false,
    qrCode: qrImage,
    message: 'QR code pronto para escaneamento.',
    timestamp: timestamp || new Date().toISOString()
  });
});
 
/**
 * @swagger
 * /api/messages:
 *   post:
 *     summary: Envia uma nova mensagem
 *     description: Envia uma mensagem pelo WhatsApp e salva no armazenamento
 *     tags: [Messages]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - to
 *               - body
 *             properties:
 *               to:
 *                 type: string
 *                 description: Número de telefone do destinatário (com código de país)
 *               body:
 *                 type: string
 *                 description: Corpo da mensagem
 *             example:
 *               to: '5511999999999'
 *               body: 'Olá, esta é uma mensagem de teste!'
 *     responses:
 *       201:
 *         description: Mensagem enviada com sucesso
 *       400:
 *         description: Dados inválidos
 *       500:
 *         description: Erro no servidor
 */
app.post('/api/messages', messageController.sendMessage);

/**
 * @swagger
 * /api/messages/bulk:
 *   post:
 *     summary: Envia mensagens em massa
 *     description: Envia a mesma mensagem para múltiplos destinatários
 *     tags: [Messages]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - recipients
 *               - body
 *             properties:
 *               recipients:
 *                 type: array
 *                 items:
 *                   type: string
 *                 description: Lista de números de telefone
 *               body:
 *                 type: string
 *                 description: Corpo da mensagem
 *     responses:
 *       200:
 *         description: Requisição de disparo em massa recebida
 *       400:
 *         description: Dados inválidos
 */
app.post('/api/messages/bulk', async (req, res) => {
  const { recipients, body } = req.body;
  
  if (!recipients || !Array.isArray(recipients) || recipients.length === 0 || !body) {
    return res.status(400).json({
      success: false,
      error: 'A lista de destinatários e o corpo da mensagem são obrigatórios'
    });
  }
  
  // Responde imediatamente que a requisição foi aceita
  res.status(200).json({
    success: true,
    message: 'Disparo em massa agendado',
    data: {
      total: recipients.length,
      estimatedTime: `${Math.ceil(recipients.length * 1.5)} segundos`
    }
  });
  
  // Processa as mensagens em background
  (async () => {
    logger.info(`Iniciando disparo em massa para ${recipients.length} destinatários`);
    
    for (const recipient of recipients) {
      try {
        // Formata o número
        const formattedNumber = recipient.includes('@c.us') ? recipient : `${recipient}@c.us`;
        
        // Envia a mensagem
        await whatsappService.sendMessage(formattedNumber, body);
        
        // Aguarda um pequeno intervalo para evitar bloqueio
        await new Promise(resolve => setTimeout(resolve, 1000));
      } catch (error) {
        logger.error(`Erro ao enviar mensagem em massa para ${recipient}: ${error.message}`);
      }
    }
    
    logger.info('Disparo em massa concluído');
  })();
});

/**
 * @swagger
 * /api/messages:
 *   get:
 *     summary: Busca todas as mensagens
 *     description: Retorna todas as mensagens salvas no armazenamento
 *     tags: [Messages]
 *     responses:
 *       200:
 *         description: Lista de mensagens
 *       500:
 *         description: Erro no servidor
 */
app.get('/api/messages', messageController.getAllMessages);

/**
 * @swagger
 * /api/messages/{id}:
 *   get:
 *     summary: Busca uma mensagem por ID
 *     description: Retorna uma mensagem específica pelo ID
 *     tags: [Messages]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *         description: ID da mensagem
 *     responses:
 *       200:
 *         description: Mensagem encontrada
 *       404:
 *         description: Mensagem não encontrada
 *       500:
 *         description: Erro no servidor
 */
app.get('/api/messages/:id', messageController.getMessageById);

/**
 * @swagger
 * /api/messages/status/{status}:
 *   get:
 *     summary: Busca mensagens por status
 *     description: Retorna todas as mensagens com determinado status
 *     tags: [Messages]
 *     parameters:
 *       - in: path
 *         name: status
 *         schema:
 *           type: string
 *           enum: [PENDING, SENT, DELIVERED, READ, FAILED]
 *         required: true
 *         description: Status da mensagem
 *     responses:
 *       200:
 *         description: Lista de mensagens com o status especificado
 *       500:
 *         description: Erro no servidor
 */
app.get('/api/messages/status/:status', messageController.getMessagesByStatus);

/**
 * @swagger
 * /api/messages/status:
 *   put:
 *     summary: Atualiza o status de uma mensagem
 *     description: Atualiza o status de uma mensagem específica
 *     tags: [Messages]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - messageId
 *               - status
 *             properties:
 *               messageId:
 *                 type: string
 *                 description: ID da mensagem no WhatsApp
 *               status:
 *                 type: string
 *                 enum: [PENDING, SENT, DELIVERED, READ, FAILED]
 *                 description: Status da mensagem
 *     responses:
 *       200:
 *         description: Status atualizado com sucesso
 *       400:
 *         description: Dados inválidos
 *       404:
 *         description: Mensagem não encontrada
 *       500:
 *         description: Erro no servidor
 */
app.put('/api/messages/status', messageController.updateMessageStatus);

/**
 * @swagger
 * /api/whatsapp/status:
 *   get:
 *     summary: Verifica o status da conexão WhatsApp
 *     description: Retorna o status da conexão e o QR code se necessário
 *     tags: [WhatsApp]
 *     responses:
 *       200:
 *         description: Status da conexão
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   description: Indica se a operação foi bem-sucedida
 *                 ready:
 *                   type: boolean
 *                   description: Indica se o WhatsApp está conectado
 *                 qrCode:
 *                   type: string
 *                   description: Imagem do QR code em base64 (somente quando não conectado)
 *                 connectionStatus:
 *                   type: string
 *                   enum: [connected, disconnected, connecting, authenticating]
 *                   description: Estado atual da conexão
 *                 lastActivity:
 *                   type: string
 *                   format: date-time
 *                   description: Timestamp da última atividade
 */
app.get('/api/whatsapp/status', (req, res) => {
  res.redirect(301, '/api/connections/main/status');
  

});

/**
 * @swagger
 * /api/whatsapp/qrcode:
 *   get:
 *     summary: Obter o QR code para autenticação do WhatsApp
 *     description: Retorna o QR code atual para autenticação do WhatsApp ou o status da conexão
 *     tags: [WhatsApp]
 *     responses:
 *       200:
 *         description: QR code ou status da conexão obtido com sucesso
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   description: Indica se a operação foi bem-sucedida
 *                 ready:
 *                   type: boolean
 *                   description: Indica se o WhatsApp já está autenticado
 *                 qrCode:
 *                   type: string
 *                   description: QR code em formato base64 (somente quando não conectado)
 *                 message:
 *                   type: string
 *                   description: Mensagem de status
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *                   description: Timestamp de geração do QR code ou última atividade
 */
app.get('/api/whatsapp/qrcode', (req, res) => {
  res.redirect(301, '/api/connections/main/qrcode');
});

/**
 * @swagger
 * /api/whatsapp/qrcode-image:
 *   get:
 *     summary: Imagem do QR code para autenticação do WhatsApp
 *     description: Retorna diretamente a imagem do QR code atual para autenticação
 *     tags: [WhatsApp]
 *     responses:
 *       200:
 *         description: Imagem do QR code
 *         content:
 *           image/png:
 *             schema:
 *               type: string
 *               format: binary
 */
app.get('/api/whatsapp/qrcode-image', (req, res) => {
  res.redirect(301, '/api/connections/main/qrcode-image');
});

/**
 * @swagger
 * /api/whatsapp/connections:
 *   get:
 *     summary: Lista todas as conexões de WhatsApp ativas
 *     description: Retorna informações detalhadas sobre todas as conexões do WhatsApp configuradas
 *     tags: [WhatsApp]
 *     responses:
 *       200:
 *         description: Lista de conexões obtida com sucesso
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 connections:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: string
 *                       name:
 *                         type: string
 *                       status:
 *                         type: string
 *                         enum: [connected, disconnected]
 *                       lastActivity:
 *                         type: string
 *                         format: date-time
 */
app.get('/api/whatsapp/connections', (req, res) => {
  // Redirecionar para a rota padronizada
  res.redirect(301, '/api/connections');
});
/**
 * @swagger
 * /api/whatsapp/logout/{connectionId}:
 *   post:
 *     summary: Desconecta uma sessão específica do WhatsApp
 *     description: Encerra uma sessão específica do WhatsApp pelo seu ID
 *     tags: [WhatsApp]
 *     parameters:
 *       - in: path
 *         name: connectionId
 *         schema:
 *           type: string
 *         required: true
 *         description: ID da conexão a ser desconectada
 *     responses:
 *       200:
 *         description: Sessão desconectada com sucesso
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *       404:
 *         description: Conexão não encontrada
 *       500:
 *         description: Erro ao desconectar sessão
 */
// Remover ou redirecionar a rota /api/whatsapp/logout/{connectionId}
app.post('/api/whatsapp/logout/:connectionId', (req, res) => {
  const { connectionId } = req.params;
  // Como não podemos redirecionar POST para PUT, vamos fazer a lógica aqui mesmo
  whatsappService.logoutConnection(connectionId)
    .then(result => {
      if (!result) {
        return res.status(404).json({
          success: false,
          error: 'Conexão não encontrada'
        });
      }
      
      res.json({
        success: true,
        message: `Sessão ${connectionId} do WhatsApp desconectada com sucesso`
      });
    })
    .catch(error => {
      logger.error(`Erro ao desconectar sessão ${connectionId} do WhatsApp: ${error.message}`);
      res.status(500).json({
        success: false,
        error: 'Erro ao desconectar sessão do WhatsApp'
      });
    });
});
/**
 * @swagger
 * /api/dashboard/stats:
 *   get:
 *     summary: Estatísticas do dashboard
 *     description: Retorna estatísticas para o dashboard, incluindo contagens de mensagens por status e dados de desempenho
 *     tags: [Dashboard]
 *     responses:
 *       200:
 *         description: Estatísticas do dashboard obtidas com sucesso
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   description: Indica se a operação foi bem-sucedida
 *                 data:
 *                   type: object
 *                   properties:
 *                     totalMessages:
 *                       type: integer
 *                       description: Número total de mensagens
 *                     sentMessages:
 *                       type: integer
 *                       description: Número de mensagens enviadas
 *                     deliveredMessages:
 *                       type: integer
 *                       description: Número de mensagens entregues
 *                     readMessages:
 *                       type: integer
 *                       description: Número de mensagens lidas
 *                     failedMessages:
 *                       type: integer
 *                       description: Número de mensagens com falha
 *                     totalContacts:
 *                       type: integer
 *                       description: Número total de contatos únicos
 *                     averageTime:
 *                       type: string
 *                       description: Tempo médio de resposta
 *                     latestMessages:
 *                       type: array
 *                       description: Lista das mensagens mais recentes
 *                       items:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: string
 *                             description: ID da mensagem
 *                           to:
 *                             type: string
 *                             description: Destinatário da mensagem
 *                           body:
 *                             type: string
 *                             description: Conteúdo da mensagem
 *                           status:
 *                             type: string
 *                             description: Status atual da mensagem
 *                           sentAt:
 *                             type: string
 *                             format: date-time
 *                             description: Data e hora de envio
 *             example:
 *               success: true
 *               data:
 *                 totalMessages: 124
 *                 sentMessages: 120
 *                 deliveredMessages: 115
 *                 readMessages: 98
 *                 failedMessages: 4
 *                 totalContacts: 45
 *                 averageTime: "2m 15s"
 *                 latestMessages: [
 *                   {
 *                     id: "message_id_12345",
 *                     to: "5511999999999@c.us",
 *                     body: "Olá, esta é uma mensagem de teste!",
 *                     status: "DELIVERED",
 *                     sentAt: "2023-04-19T15:02:12.782Z"
 *                   }
 *                 ]
 *       500:
 *         description: Erro ao obter estatísticas
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: false
 *                 error:
 *                   type: string
 *                   example: "Erro ao calcular estatísticas"
 */
app.get('/api/dashboard/stats', (req, res) => {
  try {
    const messages = messageController.getMessageStatsForAPI();
    
    res.json({
      success: true,
      data: {
        totalMessages: messages.total,
        sentMessages: messages.sent,
        deliveredMessages: messages.delivered,
        readMessages: messages.read,
        failedMessages: messages.failed,
        totalContacts: messages.uniqueContacts,
        averageTime: messages.averageResponseTime || "0s",
        latestMessages: messages.latest || []
      }
    });
  } catch (error) {
    logger.error(`Erro ao obter estatísticas do dashboard: ${error.message}`);
    res.status(500).json({
      success: false,
      error: 'Erro ao obter estatísticas do dashboard'
    });
  }
});
/**
 * @swagger
 * /api/events:
 *   get:
 *     summary: Obtém eventos de webhook
 *     description: Retorna os eventos de webhook armazenados
 *     tags: [Events]
 *     responses:
 *       200:
 *         description: Lista de eventos
 */
app.get('/api/events', (req, res) => {
  res.json({
    success: true,
    count: webhookEvents.length,
    events: webhookEvents
  });
});

// Rota para a página do QR Code do WhatsApp
app.get('/qrcode', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>WhatsApp QR Code</title>
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <style>
        body {
          font-family: Arial, sans-serif;
          max-width: 800px;
          margin: 0 auto;
          padding: 20px;
          text-align: center;
        }
        h1 { color: #075e54; }
        .container {
          border: 1px solid #ddd;
          padding: 20px;
          border-radius: 8px;
          margin: 20px 0;
          background-color: #f8f9fa;
        }
        .status-connected {
          color: #25d366;
          font-weight: bold;
        }
        .status-waiting {
          color: #e74c3c;
          font-weight: bold;
        }
        .qrcode {
          margin: 20px auto;
          padding: 15px;
          background: white;
          display: inline-block;
          border: 1px solid #ddd;
        }
        .instructions {
          text-align: left;
          max-width: 400px;
          margin: 20px auto;
          padding: 15px;
          border: 1px solid #ddd;
          border-radius: 8px;
          background-color: white;
        }
        .navbar {
          background: #075e54;
          padding: 15px;
          margin-bottom: 20px;
          border-radius: 8px;
          display: flex;
          justify-content: center;
        }
        .navbar a {
          color: white;
          text-decoration: none;
          padding: 10px 15px;
          margin: 0 10px;
        }
        .navbar a:hover {
          background: rgba(255,255,255,0.2);
          border-radius: 5px;
        }
        .refresh-btn {
          background-color: #075e54;
          color: white;
          border: none;
          padding: 10px 20px;
          border-radius: 5px;
          cursor: pointer;
          font-size: 16px;
          margin-top: 15px;
        }
        .refresh-btn:hover {
          background-color: #128c7e;
        }
        @media (max-width: 600px) {
          body { padding: 10px; }
          .container { padding: 10px; }
        }
      </style>
    </head>
    <body>
      <div class="navbar">
        <a href="/api-docs">API Docs</a>
        <a href="/webhook-events">Eventos</a>
        <a href="/qrcode">QR Code WhatsApp</a>
        <a href="/whatsapp-qr">QR WhatsApp (Novo)</a>
      </div>

      <h1>WhatsApp QR Code</h1>
      
      <div class="container">
        <h2>Status da Conexão</h2>
        <div id="status-container">Verificando status...</div>
        
        <div id="qrcode-container" style="display: none;">
          <div class="qrcode" id="qrcode-display"></div>
          
          <button class="refresh-btn" onclick="checkStatus()">Atualizar QR Code</button>
          
          <div class="instructions">
            <h3>Como escanear:</h3>
            <ol>
              <li>Abra o WhatsApp em seu celular</li>
              <li>Toque em Menu ou Configurações e selecione WhatsApp Web</li>
              <li>Aponte seu celular para esta tela para capturar o código</li>
            </ol>
          </div>
        </div>
      </div>
      
      <script>
        // Função para verificar o status do WhatsApp
        function checkStatus() {
          fetch('/api/whatsapp/status')
            .then(response => response.json())
            .then(data => {
              const statusContainer = document.getElementById('status-container');
              const qrcodeContainer = document.getElementById('qrcode-container');
              const qrcodeDisplay = document.getElementById('qrcode-display');
              
              if (data.ready) {
                statusContainer.innerHTML = '<p class="status-connected">✅ CONECTADO</p><p>O WhatsApp está autenticado e pronto para enviar mensagens.</p>';
                qrcodeContainer.style.display = 'none';
              } else if (data.qrCode) {
                statusContainer.innerHTML = '<p class="status-waiting">🔄 AGUARDANDO AUTENTICAÇÃO</p><p>Escaneie o QR Code abaixo com seu WhatsApp:</p>';
                qrcodeDisplay.innerHTML = '<img src="' + data.qrCode + '" alt="WhatsApp QR Code" style="max-width: 100%;">';
                qrcodeContainer.style.display = 'block';
              } else {
                statusContainer.innerHTML = '<p class="status-waiting">⏳ INICIALIZANDO</p><p>Aguardando geração do QR Code...</p>';
                qrcodeContainer.style.display = 'none';
              }
            })
            .catch(error => {
              console.error('Erro ao verificar status:', error);
              document.getElementById('status-container').innerHTML = '<p class="status-waiting">❌ ERRO AO VERIFICAR STATUS</p>';
            });
        }
        
        // Verificação inicial e periódica
        checkStatus();
        setInterval(checkStatus, 5000);
      </script>
    </body>
    </html>
  `);
});

// Nova rota para página de visualização do QR code do WhatsApp
app.get('/whatsapp-qr', (req, res) => {
  const connectionId = req.query.connection || 'main'; // Usa 'main' como padrão se não for especificado
  
  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>WhatsApp QR Code</title>
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <style>
        body {
          font-family: Arial, sans-serif;
          max-width: 800px;
          margin: 0 auto;
          padding: 20px;
          text-align: center;
        }
        h1 { color: #075e54; }
        .container {
          border: 1px solid #ddd;
          padding: 20px;
          border-radius: 8px;
          margin: 20px 0;
          background-color: #f8f9fa;
        }
        .status-connected {
          color: #25d366;
          font-weight: bold;
        }
        .status-waiting {
          color: #e74c3c;
          font-weight: bold;
        }
        .qrcode-frame {
          margin: 20px auto;
          padding: 15px;
          background: white;
          display: inline-block;
          border: 1px solid #ddd;
          max-width: 300px;
        }
        .qrcode-image {
          width: 100%;
          height: auto;
        }
        .instructions {
          text-align: left;
          max-width: 400px;
          margin: 20px auto;
          padding: 15px;
          border: 1px solid #ddd;
          border-radius: 8px;
          background-color: white;
        }
        .refresh-btn, .disconnect-btn {
          background-color: #075e54;
          color: white;
          border: none;
          padding: 10px 20px;
          border-radius: 5px;
          cursor: pointer;
          font-size: 16px;
          margin-top: 15px;
          margin-right: 10px;
        }
        .disconnect-btn {
          background-color: #e74c3c;
        }
        .refresh-btn:hover {
          background-color: #128c7e;
        }
        .disconnect-btn:hover {
          background-color: #c0392b;
        }
        .button-container {
          margin: 20px 0;
        }
        .navbar {
          background: #075e54;
          padding: 15px;
          margin-bottom: 20px;
          border-radius: 8px;
          display: flex;
          justify-content: center;
        }
        .navbar a {
          color: white;
          text-decoration: none;
          padding: 10px 15px;
          margin: 0 10px;
        }
        .navbar a:hover {
          background: rgba(255,255,255,0.2);
          border-radius: 5px;
        }
        .connection-selector {
          margin: 20px 0;
          text-align: left;
        }
        .connection-selector select {
          padding: 8px;
          font-size: 16px;
          border-radius: 4px;
          border: 1px solid #ddd;
          width: 70%;
          margin-right: 10px;
        }
        .new-connection-form {
          margin: 20px 0;
          padding: 15px;
          border: 1px solid #ddd;
          border-radius: 8px;
          background-color: white;
          text-align: left;
        }
        .form-group {
          margin-bottom: 15px;
        }
        label {
          display: block;
          margin-bottom: 5px;
          font-weight: bold;
        }
        input[type="text"] {
          width: 100%;
          padding: 8px;
          border: 1px solid #ddd;
          border-radius: 4px;
          box-sizing: border-box;
        }
        .create-btn {
          background-color: #075e54;
          color: white;
          border: none;
          padding: 8px 15px;
          border-radius: 4px;
          cursor: pointer;
        }
        .create-btn:hover {
          background-color: #128c7e;
        }
        .tabs {
          display: flex;
          margin-bottom: 20px;
        }
        .tab {
          flex: 1;
          text-align: center;
          padding: 10px;
          cursor: pointer;
          background-color: #f5f5f5;
          border: 1px solid #ddd;
        }
        .tab.active {
          background-color: #075e54;
          color: white;
          border-color: #075e54;
        }
        .tab-content {
          display: none;
        }
        .tab-content.active {
          display: block;
        }
      </style>
    </head>
    <body>
      <div class="navbar">
        <a href="/api-docs">API Docs</a>
        <a href="/webhook-events">Eventos</a>
        <a href="/qrcode">QR Code WhatsApp</a>
        <a href="/qrcode-generator">Gerador QR Code</a>
        <a href="/whatsapp-qr">QR WhatsApp</a>
      </div>

      <h1>WhatsApp QR Code</h1>
      
      <div class="tabs">
        <div class="tab active" onclick="switchTab('qrcode')">QR Code</div>
        <div class="tab" onclick="switchTab('connections')">Gerenciar Conexões</div>
      </div>
      
      <div id="qrcode-tab" class="tab-content active">
        <div class="connection-selector">
          <label for="connection-select">Selecionar Conexão:</label>
          <select id="connection-select" onchange="changeConnection(this.value)"></select>
        </div>
        
        <div class="container">
          <h2>Status da Conexão: <span id="connection-name">Carregando...</span></h2>
          <div id="status-message"></div>
          
          <div class="qrcode-frame">
            <img id="qrcode" src="/api/connections/${connectionId}/qrcode-image" class="qrcode-image" alt="QR Code WhatsApp">
          </div>
          
          <div class="button-container">
            <button class="refresh-btn" onclick="refreshQR()">Atualizar QR Code</button>
            <button class="disconnect-btn" id="disconnect-btn" style="display: none;" onclick="disconnectWhatsApp()">Desconectar</button>
          </div>
          
          <div class="instructions">
            <h3>Como escanear:</h3>
            <ol>
              <li>Abra o WhatsApp em seu celular</li>
              <li>Toque em Menu ou Configurações e selecione WhatsApp Web</li>
              <li>Aponte seu celular para esta tela para capturar o código</li>
            </ol>
          </div>
        </div>
      </div>
      
      <div id="connections-tab" class="tab-content">
        <div class="container">
          <h2>Gerenciar Conexões</h2>
          
          <div class="new-connection-form">
            <h3>Nova Conexão</h3>
            <div class="form-group">
              <label for="connection-name">Nome da Conexão:</label>
              <input type="text" id="connection-name-input" placeholder="Ex: WhatsApp Marketing">
            </div>
            <button class="create-btn" onclick="createConnection()">Criar Nova Conexão</button>
          </div>
          
          <div id="connections-list" class="loading">
            Carregando conexões...
          </div>
        </div>
      </div>
      
      <script>
        // Variáveis globais
        let currentConnectionId = '${connectionId}';
        let connections = [];
        
        // Função para alternar entre as abas
        function switchTab(tabId) {
          document.querySelectorAll('.tab').forEach(tab => tab.classList.remove('active'));
          document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
          
          if (tabId === 'qrcode') {
            document.querySelector('.tab:nth-child(1)').classList.add('active');
            document.getElementById('qrcode-tab').classList.add('active');
          } else if (tabId === 'connections') {
            document.querySelector('.tab:nth-child(2)').classList.add('active');
            document.getElementById('connections-tab').classList.add('active');
            loadConnections(); // Recarrega a lista quando a aba é aberta
          }
        }
        
        // Função para formatar data
        function formatDateTime(dateString) {
          if (!dateString) return 'N/A';
          const date = new Date(dateString);
          return date.toLocaleString();
        }
        
        // Função para carregar a lista de conexões
        function loadConnections() {
          fetch('/api/connections')
            .then(response => response.json())
            .then(data => {
              connections = data.data || [];
              
              // Atualiza a lista de seleção de conexões
              const select = document.getElementById('connection-select');
              select.innerHTML = '';
              
              connections.forEach(connection => {
                const option = document.createElement('option');
                option.value = connection.id;
                option.text = connection.name;
                if (connection.id === currentConnectionId) {
                  option.selected = true;
                }
                select.appendChild(option);
              });
              
              // Atualiza o nome da conexão atual
              updateConnectionName();
              
              // Atualiza a lista completa para a aba de gerenciamento
              const connectionsContainer = document.getElementById('connections-list');
              
              if (connections.length === 0) {
                connectionsContainer.innerHTML = '<div class="no-connections">Nenhuma conexão encontrada</div>';
                return;
              }
              
              // Remove a classe de carregamento
              if (connectionsContainer.className.includes('loading')) {
                connectionsContainer.className = '';
              }
              
              let html = '';
              connections.forEach(connection => {
                const statusClass = connection.status === 'connected' ? 'status-connected' : 'status-disconnected';
                const statusText = connection.status === 'connected' ? 'Conectado' : 'Desconectado';
                
                html += \`
                  <div class="connection-card" id="connection-\${connection.id}">
                    <div class="connection-info">
                      <h3>\${connection.name}</h3>
                      <p>ID: \${connection.id}</p>
                      <p>Status: <span class="\${statusClass}">\${statusText}</span></p>
                      <p class="timestamp">Última atividade: \${formatDateTime(connection.lastActivity)}</p>
                    </div>
                    <div class="connection-actions">
                      \${connection.status === 'connected' ? 
                        \`<button class="btn btn-danger" onclick="disconnectConnection('\${connection.id}')">Desconectar</button>\` : 
                        \`<button class="btn btn-primary" onclick="connectConnection('\${connection.id}')">Conectar</button>\`
                      }
                      \${connection.id !== 'main' ? 
                        \`<button class="btn btn-danger" onclick="deleteConnection('\${connection.id}')">Excluir</button>\` : 
                        ''
                      }
                    </div>
                  </div>
                \`;
              });
              
              connectionsContainer.innerHTML = html;
            })
            .catch(error => {
              console.error('Erro ao carregar conexões:', error);
              document.getElementById('connections-list').innerHTML = 
                '<div class="no-connections">Erro ao carregar conexões. Tente novamente mais tarde.</div>';
            });
        }
        
        // Função para criar uma nova conexão
        function createConnection() {
          const nameInput = document.getElementById('connection-name-input');
          const name = nameInput.value.trim();
          
          if (!name) {
            alert('Por favor, digite um nome para a conexão');
            return;
          }
          
          fetch('/api/connections', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ name }),
          })
          .then(response => response.json())
          .then(data => {
            if (data.success) {
              alert('Conexão criada com sucesso!');
              nameInput.value = ''; // Limpa o input
              loadConnections(); // Recarrega a lista
            } else {
              alert('Erro ao criar conexão: ' + (data.error || 'Erro desconhecido'));
            }
          })
          .catch(error => {
            console.error('Erro ao criar conexão:', error);
            alert('Erro ao criar conexão. Verifique o console para detalhes.');
          });
        }
        
        // Função para excluir uma conexão
        function deleteConnection(connectionId) {
          if (confirm(\`Tem certeza que deseja excluir a conexão "\${connectionId}"? Esta ação não pode ser desfeita.\`)) {
            fetch(\`/api/connections/\${connectionId}\`, {
              method: 'DELETE',
            })
            .then(response => response.json())
            .then(data => {
              if (data.success) {
                alert('Conexão excluída com sucesso!');
                loadConnections(); // Recarrega a lista
              } else {
                alert('Erro ao excluir conexão: ' + (data.error || 'Erro desconhecido'));
              }
            })
            .catch(error => {
              console.error('Erro ao excluir conexão:', error);
              alert('Erro ao excluir conexão. Verifique o console para detalhes.');
            });
          }
        }
        
        // Função para conectar uma conexão
        function connectConnection(connectionId) {
          fetch(\`/api/connections/\${connectionId}/status\`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ status: 'connected' }),
          })
          .then(response => response.json())
          .then(data => {
            if (data.success) {
              alert('Inicialização da conexão solicitada. Aguarde o QR code ser gerado.');
              // Redireciona para a página do QR code
              window.location.href = \`/whatsapp-qr?connection=\${connectionId}\`;
            } else {
              alert('Erro ao inicializar conexão: ' + (data.error || 'Erro desconhecido'));
            }
          })
          .catch(error => {
            console.error('Erro ao inicializar conexão:', error);
            alert('Erro ao inicializar conexão. Verifique o console para detalhes.');
          });
        }
        
        // Função para desconectar uma conexão
        function disconnectConnection(connectionId) {
          if (confirm(\`Tem certeza que deseja desconectar a conexão "\${connectionId}"?\`)) {
            fetch(\`/api/connections/\${connectionId}/status\`, {
              method: 'PUT',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({ status: 'disconnected' }),
            })
            .then(response => response.json())
            .then(data => {
              if (data.success) {
                alert('Conexão desconectada com sucesso!');
                loadConnections(); // Recarrega a lista
                if (connectionId === currentConnectionId) {
                  updateStatus(); // Atualiza o status se for a conexão atual
                }
              } else {
                alert('Erro ao desconectar conexão: ' + (data.error || 'Erro desconhecido'));
              }
            })
            .catch(error => {
              console.error('Erro ao desconectar conexão:', error);
              alert('Erro ao desconectar conexão. Verifique o console para detalhes.');
            });
          }
        }
        
        // Função para atualizar o nome da conexão atual
        function updateConnectionName() {
          const connectionNameElement = document.getElementById('connection-name');
          const connection = connections.find(c => c.id === currentConnectionId);
          
          if (connection) {
            connectionNameElement.textContent = connection.name;
          } else {
            connectionNameElement.textContent = 'Desconhecida';
          }
        }
        
        // Função para trocar a conexão atual
        function changeConnection(connectionId) {
          if (connectionId !== currentConnectionId) {
            window.location.href = \`/whatsapp-qr?connection=\${connectionId}\`;
          }
        }
        
        // Funções específicas da página de QR code
        // Função para atualizar o status
        function updateStatus() {
          fetch(\`/api/connections/\${currentConnectionId}/qrcode\`)
            .then(response => response.json())
            .then(data => {
              const statusMessage = document.getElementById('status-message');
              const disconnectBtn = document.getElementById('disconnect-btn');
              
              if (data.ready) {
                statusMessage.innerHTML = '<p class="status-connected">✅ CONECTADO</p><p>' + data.message + '</p>';
                disconnectBtn.style.display = 'inline-block'; // Mostra o botão de desconexão
              } else if (data.qrCode) {
                statusMessage.innerHTML = '<p class="status-waiting">🔄 AGUARDANDO AUTENTICAÇÃO</p><p>Escaneie o QR Code abaixo com seu WhatsApp</p>';
                disconnectBtn.style.display = 'none'; // Esconde o botão de desconexão
              } else {
                statusMessage.innerHTML = '<p class="status-waiting">⏳ INICIALIZANDO</p><p>' + data.message + '</p>';
                disconnectBtn.style.display = 'none'; // Esconde o botão de desconexão
              }
              
              // Atualiza a imagem com um timestamp para evitar cache
              document.getElementById('qrcode').src = \`/api/connections/\${currentConnectionId}/qrcode-image?\${new Date().getTime()}\`;
            })
            .catch(error => {
              console.error('Erro ao verificar status:', error);
              document.getElementById('status-message').innerHTML = '<p class="status-waiting">❌ ERRO AO VERIFICAR STATUS</p>';
            });
        }
             // Função para forçar a atualização do QR code
        function refreshQR() {
          updateStatus();
        }
        
        // Função para desconectar o WhatsApp
        function disconnectWhatsApp() {
          if (confirm('Tem certeza que deseja desconectar esta sessão do WhatsApp?')) {
            disconnectConnection(currentConnectionId);
          }
        }
        
        // Carrega as conexões inicialmente
        loadConnections();
        
        // Atualiza o status imediatamente e a cada 5 segundos
        updateStatus();
        setInterval(updateStatus, 5000);
      </script>
    </body>
    </html>
  `);
});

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

// Página de eventos do webhook
app.get('/webhook-events', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>WhatsApp Webhook Events</title>
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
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
        .navbar { background: #075e54; padding: 10px; margin-bottom: 20px; border-radius: 4px; display: flex; justify-content: center; }
        .navbar a { color: white; text-decoration: none; padding: 10px 15px; margin: 0 10px; }
        .navbar a:hover { background: rgba(255,255,255,0.2); border-radius: 5px; }
      </style>
      <script>
        // Função para atualizar a lista de eventos
        function updateEvents() {
          fetch('/api/events')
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
      <div class="navbar">
        <a href="/api-docs">API Docs</a>
        <a href="/webhook-events">Eventos</a>
        <a href="/qrcode">QR Code</a>    
        <a href="/whatsapp-qr">QR WhatsApp (Novo)</a>
      </div>

      <h1>Eventos do Webhook WhatsApp</h1>
      
      <div class="box">
        <h2>Configuração</h2>
        <p><strong>URL do Webhook:</strong> http://localhost:3000/webhook</p>
        <p>Esta URL já está configurada no sistema.</p>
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

// Rota para a página inicial - Redireciona para Swagger
app.get('/', (req, res) => {
  res.redirect('/api-docs');
});

// Atualiza o env para o webhook integrado
process.env.WEBHOOK_URL = 'http://localhost:3000/webhook';

// Inicialização do Cliente WhatsApp
whatsappService.initialize()
  .then(() => {
    logger.info('Cliente WhatsApp inicializado com sucesso');
  })
  .catch(err => {
    logger.error('Erro ao inicializar o cliente WhatsApp:', err);
  });

// Inicialização do servidor
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  logger.info(`Servidor rodando na porta ${PORT}`);
  logger.info(`Acesse http://localhost:${PORT}/api-docs para a documentação da API`);
  logger.info(`Acesse http://localhost:${PORT}/qrcode para escanear o QR code do WhatsApp`);
  logger.info(`Acesse http://localhost:${PORT}/whatsapp-qr para a nova interface de QR code`);
  logger.info(`Acesse http://localhost:${PORT}/webhook-events para visualizar os eventos de webhook`);
});