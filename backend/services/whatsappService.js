// services/whatsappService.js
const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const QRCode = require('qrcode');
const axios = require('axios');
const messageStore = require('./messageStore');
const winston = require('winston');
const events = require('events');
const fs = require('fs');
const path = require('path');

// Diretório para armazenar as sessões das conexões
const SESSIONS_DIR = path.join(__dirname, '../.wwebjs_sessions');
if (!fs.existsSync(SESSIONS_DIR)) {
  fs.mkdirSync(SESSIONS_DIR, { recursive: true });
}

// Criando um emissor de eventos para o QR code
const qrEventEmitter = new events.EventEmitter();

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
    })
  ]
});

// Armazenamento do último QR code gerado para cada conexão
const qrCodes = {};

// Armazenamento para múltiplas conexões
let connections = [
  {
    id: 'main',
    name: 'Conexão Principal',
    status: 'disconnected',
    client: null,
    lastActivity: null
  }
];

// Inicializa o cliente WhatsApp para uma conexão específica
const initializeClient = (connectionId) => {
  logger.info(`Inicializando cliente para conexão ${connectionId}`);
  
  // Diretório de sessão específico para esta conexão
  const sessionDir = path.join(SESSIONS_DIR, connectionId);
  
  const client = new Client({
    authStrategy: new LocalAuth({
      clientId: connectionId,
      dataPath: sessionDir
    }),
    puppeteer: {
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
      headless: true
    }
  });

  // Configurar eventos para este cliente
  client.on('qr', (qr) => {
    // Exibir QR code no terminal (para depuração)
    qrcode.generate(qr, { small: true });
    
    // Gerar QR code como imagem base64
    QRCode.toDataURL(qr, { errorCorrectionLevel: 'H' })
      .then(url => {
        qrCodes[connectionId] = {
          qrImage: url,
          isClientReady: false,
          timestamp: new Date()
        };
        logger.info(`Novo QR code gerado para conexão ${connectionId}`);
        qrEventEmitter.emit('qr', connectionId, url);
      })
      .catch(err => {
        logger.error(`Erro ao gerar QR code para conexão ${connectionId}:`, err);
      });
  });

  const connectionIndex = connections.findIndex(c => c.id === connectionId);
  if (connectionIndex !== -1) {
    client.on('ready', () => {
      connections[connectionIndex].status = 'connected';
      connections[connectionIndex].lastActivity = new Date();
      
      if (qrCodes[connectionId]) {
        qrCodes[connectionId].isClientReady = true;
        qrCodes[connectionId].timestamp = new Date();
      }
      
      logger.info(`Cliente WhatsApp ${connectionId} está pronto`);
      qrEventEmitter.emit('ready', connectionId);
    });

    client.on('authenticated', () => {
      logger.info(`Conexão ${connectionId} autenticada com sucesso!`);
      connections[connectionIndex].status = 'connected';
      connections[connectionIndex].lastActivity = new Date();
    });

    client.on('auth_failure', (msg) => {
      logger.error(`Falha na autenticação da conexão ${connectionId}:`, msg);
      connections[connectionIndex].status = 'disconnected';
      connections[connectionIndex].lastActivity = new Date();
    });

    client.on('disconnected', (reason) => {
      logger.warn(`Cliente ${connectionId} desconectado:`, reason);
      connections[connectionIndex].status = 'disconnected';
      connections[connectionIndex].lastActivity = new Date();
      
      if (qrCodes[connectionId]) {
        qrCodes[connectionId].isClientReady = false;
        qrCodes[connectionId].qrImage = null;
      }
    });
  }

  // Eventos de status de mensagem
  client.on('message_ack', async (message, ack) => {
    // Mapeia os códigos de ACK para status legíveis
    const statusMap = {
      0: 'PENDING',   // Mensagem enviada pelo cliente (não tratamos esse caso)
      1: 'SENT',      // Mensagem enviada ao servidor
      2: 'DELIVERED', // Mensagem entregue ao destinatário
      3: 'READ',      // Mensagem lida pelo destinatário
      4: 'READ',      // Mensagem reproduzida pelo destinatário (áudio)
      5: 'FAILED'     // Falha no envio
    };
    
    const messageId = message.id._serialized;
    const newStatus = statusMap[ack] || 'UNKNOWN';
    
    logger.info(`Status da mensagem atualizado (${connectionId}): ${messageId} -> ${newStatus} (ACK: ${ack})`);
    
    try {
      // Atualiza o status no armazenamento em memória
      const updatedMessage = messageStore.updateMessageStatus(messageId, newStatus);
      
      if (updatedMessage) {
        // Envia notificação para o webhook se configurado
        await sendStatusToWebhook(updatedMessage, newStatus, connectionId);
      }
    } catch (error) {
      logger.error(`Erro ao processar atualização de status: ${error.message}`);
    }
  });

  return client;
};

// Função para enviar notificação de status para o webhook
async function sendStatusToWebhook(message, status, connectionId) {
  try {
    const webhookUrl = process.env.WEBHOOK_URL;
    
    if (!webhookUrl) {
      logger.warn('URL do webhook não configurada');
      return;
    }
    
    const response = await axios.post(webhookUrl, {
      messageId: message.messageId,
      to: message.to,
      status,
      timestamp: new Date(),
      connectionId,
      originalMessage: {
        body: message.body,
        sentAt: message.sentAt
      }
    });
    
    logger.info(`Notificação de status enviada para webhook: ${status} (${response.status})`);
  } catch (error) {
    logger.error(`Erro ao enviar notificação para webhook: ${error.message}`);
  }
}

// Inicializa as conexões existentes
const initializeConnections = async () => {
  try {
    // Verifica se existem diretórios de sessão salvos
    if (fs.existsSync(SESSIONS_DIR)) {
      const sessionDirs = fs.readdirSync(SESSIONS_DIR)
        .filter(dir => fs.statSync(path.join(SESSIONS_DIR, dir)).isDirectory());
      
      // Cria conexões para cada sessão existente, exceto para a principal que já existe
      for (const dir of sessionDirs) {
        if (dir !== 'main' && !connections.some(c => c.id === dir)) {
          connections.push({
            id: dir,
            name: `Conexão ${dir}`,
            status: 'disconnected',
            client: null,
            lastActivity: null
          });
        }
      }
    }
    
    // Inicializa a conexão principal primeiro
    const mainIndex = connections.findIndex(c => c.id === 'main');
    if (mainIndex !== -1) {
      const mainClient = initializeClient('main');
      connections[mainIndex].client = mainClient;
      await mainClient.initialize();
      logger.info('Cliente WhatsApp principal inicializado com sucesso');
    }
    
    return true;
  } catch (error) {
    logger.error('Erro ao inicializar conexões:', error);
    throw error;
  }
};

// Inicializa uma única conexão
const initialize = async (connectionId = 'main') => {
  try {
    logger.info(`Inicializando conexão ${connectionId}`);
    
    const connectionIndex = connections.findIndex(c => c.id === connectionId);
    
    if (connectionIndex === -1) {
      // Se a conexão não existir, crie-a primeiro
      logger.info(`Conexão ${connectionId} não encontrada, criando...`);
      const newConnection = {
        id: connectionId,
        name: `Conexão ${connectionId}`,
        status: 'disconnected',
        client: null,
        lastActivity: new Date()
      };
      
      connections.push(newConnection);
    }
    
    // Se o cliente já existe, tenta desconectá-lo primeiro
    const updatedIndex = connections.findIndex(c => c.id === connectionId);
    if (connections[updatedIndex].client) {
      try {
        await connections[updatedIndex].client.destroy();
      } catch (destroyError) {
        logger.warn(`Erro ao destruir cliente existente ${connectionId}:`, destroyError);
      }
    }
    
    // Cria e inicializa um novo cliente
    const client = initializeClient(connectionId);
    connections[updatedIndex].client = client;
    
    // Inicie o cliente
    if (client) {
      await client.initialize();
      logger.info(`Cliente WhatsApp ${connectionId} inicializado com sucesso`);
      return true;
    } else {
      throw new Error(`Falha ao criar cliente para conexão ${connectionId}`);
    }
  } catch (error) {
    logger.error(`Erro ao inicializar cliente WhatsApp ${connectionId}: ${error.message}`);
    throw error;
  }
};

// Função para verificar se uma conexão está inicializada
const isConnectionInitialized = (connectionId) => {
  const connection = connections.find(c => c.id === connectionId);
  return connection && connection.client !== null;
};

// Função para enviar mensagem por uma conexão específica
const sendMessage = async (to, body, connectionId = 'main') => {
  try {
    const connection = connections.find(c => c.id === connectionId);
    
    if (!connection) {
      throw new Error(`Conexão ${connectionId} não encontrada`);
    }
    
    if (!connection.client || connection.status !== 'connected') {
      throw new Error(`Conexão ${connectionId} não está disponível para envio de mensagens`);
    }
    
    const message = await connection.client.sendMessage(to, body);
    return message;
  } catch (error) {
    logger.error(`Erro ao enviar mensagem para ${to} via ${connectionId}:`, error);
    throw error;
  }
};

// Função para obter o último QR code gerado para uma conexão
const getLastQR = (connectionId = 'main') => {
  return qrCodes[connectionId] || {
    qrImage: null,
    isClientReady: false,
    timestamp: null
  };
};

// Função para verificar se o cliente está conectado
const isReady = (connectionId = 'main') => {
  const connection = connections.find(c => c.id === connectionId);
  return connection && connection.status === 'connected';
};

// Função para criar uma nova conexão
const createConnection = async (name) => {
  try {
    // Gera um ID único para a nova conexão
    const id = `conn_${Date.now()}`;
    
    // Verifica se já existe uma conexão com este ID (improvável, mas por garantia)
    if (connections.some(c => c.id === id)) {
      return createConnection(name); // Tenta novamente com outro timestamp
    }
    
    // Adiciona a nova conexão ao array
    const newConnection = {
      id,
      name: name || `Conexão ${id}`,
      status: 'disconnected',
      client: null,
      lastActivity: new Date()
    };
    
    connections.push(newConnection);
    
    logger.info(`Nova conexão criada: ${id} (${name})`);
    
    return {
      id,
      name: name || `Conexão ${id}`,
      status: 'disconnected'
    };
  } catch (error) {
    logger.error(`Erro ao criar conexão: ${error.message}`);
    throw error;
  }
};

// Função para obter todas as conexões ativas
const getActiveConnections = () => {
  return connections.map(conn => ({
    id: conn.id,
    name: conn.name,
    status: conn.status,
    lastActivity: conn.lastActivity
  }));
};

// Função para desconectar uma conexão específica
const logoutConnection = async (connectionId) => {
  const connectionIndex = connections.findIndex(conn => conn.id === connectionId);
  
  if (connectionIndex === -1) {
    return false;
  }
  
  const connection = connections[connectionIndex];
  
  if (connection.status !== 'connected' || !connection.client) {
    // Já está desconectado ou não tem cliente
    connection.status = 'disconnected';
    connection.lastActivity = new Date();
    return true;
  }
  
  try {
    // Executa o logout do cliente WhatsApp
    await connection.client.logout();
    
    // Atualiza o status da conexão
    connection.status = 'disconnected';
    connection.lastActivity = new Date();
    
    // Limpa o QR code se existir
    if (qrCodes[connectionId]) {
      qrCodes[connectionId].isClientReady = false;
      qrCodes[connectionId].qrImage = null;
    }
    
    logger.info(`Conexão ${connectionId} desconectada com sucesso`);
    return true;
  } catch (error) {
    logger.error(`Erro ao desconectar conexão ${connectionId}:`, error);
    throw error;
  }
};

// Função para excluir uma conexão
const deleteConnection = async (connectionId) => {
  // Não permite excluir a conexão principal
  if (connectionId === 'main') {
    return false;
  }
  
  const connectionIndex = connections.findIndex(conn => conn.id === connectionId);
  
  if (connectionIndex === -1) {
    return false;
  }
  
  try {
    // Se tiver um cliente ativo, desconecta primeiro
    if (connections[connectionIndex].client) {
      try {
        await connections[connectionIndex].client.destroy();
      } catch (error) {
        logger.warn(`Erro ao destruir cliente ${connectionId}:`, error);
      }
    }
    
    // Remove a conexão do array
    connections.splice(connectionIndex, 1);
    
    // Remove o QR code se existir
    if (qrCodes[connectionId]) {
      delete qrCodes[connectionId];
    }
    
    // Tenta remover o diretório da sessão
    const sessionDir = path.join(SESSIONS_DIR, connectionId);
    if (fs.existsSync(sessionDir)) {
      try {
        fs.rmdirSync(sessionDir, { recursive: true });
      } catch (error) {
        logger.warn(`Erro ao remover diretório de sessão ${connectionId}:`, error);
      }
    }
    
    logger.info(`Conexão ${connectionId} excluída com sucesso`);
    return true;
  } catch (error) {
    logger.error(`Erro ao excluir conexão ${connectionId}:`, error);
    throw error;
  }
};

// Função para obter o emissor de eventos QR
const getQREventEmitter = () => {
  return qrEventEmitter;
};

module.exports = {
  initialize,
  initializeConnections,
  sendMessage,
  getLastQR,
  isReady,
  getQREventEmitter,
  createConnection,
  getActiveConnections,
  logoutConnection,
  deleteConnection,
  isConnectionInitialized
};