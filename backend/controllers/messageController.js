// controllers/messageController.js
const messageStore = require('../services/messageStore');
const whatsappService = require('../services/whatsappService');
const winston = require('winston');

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

// Calcula estatísticas para o dashboard
const getMessageStats = () => {
  const messages = messageStore.getAllMessages();
  
  // Contagem por status
  const countByStatus = {
    PENDING: 0,
    SENT: 0,
    DELIVERED: 0,
    READ: 0,
    FAILED: 0
  };
  
  // Set para contar contatos únicos
  const uniqueContacts = new Set();
  
  // Calcular tempos médios
  let totalResponseTime = 0;
  let responseCount = 0;
  
  messages.forEach(msg => {
    // Incrementa contador por status
    if (countByStatus[msg.status] !== undefined) {
      countByStatus[msg.status]++;
    }
    
    // Adiciona contato ao conjunto de únicos
    uniqueContacts.add(msg.to);
    
    // Calcula tempo de resposta se tiver histórico suficiente
    if (msg.statusHistory && msg.statusHistory.length >= 2) {
      const sentTime = new Date(msg.statusHistory[0].timestamp).getTime();
      
      // Procura pelo tempo de leitura ou entrega
      const readEntry = msg.statusHistory.find(h => h.status === 'READ');
      const deliveredEntry = msg.statusHistory.find(h => h.status === 'DELIVERED');
      
      if (readEntry) {
        const readTime = new Date(readEntry.timestamp).getTime();
        const responseTime = (readTime - sentTime) / 1000; // em segundos
        totalResponseTime += responseTime;
        responseCount++;
      } else if (deliveredEntry) {
        const deliveredTime = new Date(deliveredEntry.timestamp).getTime();
        const responseTime = (deliveredTime - sentTime) / 1000; // em segundos
        totalResponseTime += responseTime;
        responseCount++;
      }
    }
  });
  
  // Formata o tempo médio de resposta
  let averageResponseTime = "0s";
  if (responseCount > 0) {
    const avgSeconds = Math.round(totalResponseTime / responseCount);
    if (avgSeconds < 60) {
      averageResponseTime = `${avgSeconds}s`;
    } else if (avgSeconds < 3600) {
      averageResponseTime = `${Math.floor(avgSeconds / 60)}m ${avgSeconds % 60}s`;
    } else {
      averageResponseTime = `${Math.floor(avgSeconds / 3600)}h ${Math.floor((avgSeconds % 3600) / 60)}m`;
    }
  }
  
  // Preparar as mensagens mais recentes para exibição
  const latestMessages = messages
    .sort((a, b) => new Date(b.sentAt) - new Date(a.sentAt))
    .slice(0, 10)
    .map(msg => ({
      recipient: msg.to.replace('@c.us', ''),
      message: msg.body,
      status: msg.status.toLowerCase(),
      sentAt: new Date(msg.sentAt).toLocaleString(),
      deliveredAt: msg.statusHistory.find(h => h.status === 'DELIVERED') 
        ? new Date(msg.statusHistory.find(h => h.status === 'DELIVERED').timestamp).toLocaleString() 
        : null,
      readAt: msg.statusHistory.find(h => h.status === 'READ') 
        ? new Date(msg.statusHistory.find(h => h.status === 'READ').timestamp).toLocaleString() 
        : null
    }));
  
  return {
    total: messages.length,
    ...countByStatus,
    uniqueContacts: uniqueContacts.size,
    averageResponseTime,
    latest: latestMessages
  };
};

exports.sendMessage = async (req, res) => {
  try {
    const { to, body } = req.body;
    
    if (!to || !body) {
      return res.status(400).json({ 
        success: false, 
        error: 'Número de telefone e corpo da mensagem são obrigatórios' 
      });
    }

    // Formata o número do telefone (adiciona o @c.us necessário para o WhatsApp Web)
    const formattedNumber = to.includes('@c.us') ? to : `${to}@c.us`;
    
    // Envia a mensagem usando o serviço WhatsApp
    const sentMessage = await whatsappService.sendMessage(formattedNumber, body);
    
    // Cria um objeto de mensagem para armazenamento
    const message = {
      to: formattedNumber,
      body,
      messageId: sentMessage.id._serialized,
      sentAt: new Date(),
      status: 'SENT',
      statusHistory: [{ status: 'SENT', timestamp: new Date() }]
    };
    
    // Salva a mensagem no armazenamento em memória
    messageStore.saveMessage(message);
    
    logger.info(`Mensagem enviada para ${formattedNumber} com ID: ${sentMessage.id._serialized}`);
    
    return res.status(201).json({
      success: true,
      message: 'Mensagem enviada com sucesso',
      data: {
        messageId: message.messageId,
        to: message.to,
        status: message.status,
        sentAt: message.sentAt
      }
    });
  } catch (error) {
    logger.error(`Erro ao enviar mensagem: ${error.message}`);
    return res.status(500).json({
      success: false,
      error: 'Erro ao enviar mensagem',
      details: error.message
    });
  }
};

exports.getAllMessages = async (req, res) => {
  try {
    const messages = messageStore.getAllMessages().map(msg => ({
      ...msg,
      formattedSentAt: new Date(msg.sentAt).toLocaleString(),
    }));
    
    return res.status(200).json({
      success: true,
      count: messages.length,
      data: messages
    });
  } catch (error) {
    logger.error(`Erro ao buscar mensagens: ${error.message}`);
    return res.status(500).json({
      success: false,
      error: 'Erro ao buscar mensagens',
      details: error.message
    });
  }
};

exports.getMessageById = async (req, res) => {
  try {
    const { id } = req.params;
    const message = messageStore.getMessageById(id);
    
    if (!message) {
      return res.status(404).json({
        success: false,
        error: 'Mensagem não encontrada'
      });
    }
    
    return res.status(200).json({
      success: true,
      data: {
        ...message,
        formattedSentAt: new Date(message.sentAt).toLocaleString(),
        statusHistory: message.statusHistory.map(status => ({
          ...status,
          formattedTimestamp: new Date(status.timestamp).toLocaleString()
        }))
      }
    });
  } catch (error) {
    logger.error(`Erro ao buscar mensagem: ${error.message}`);
    return res.status(500).json({
      success: false,
      error: 'Erro ao buscar mensagem',
      details: error.message
    });
  }
};

exports.getMessagesByStatus = async (req, res) => {
  try {
    const { status } = req.params;
    const messages = messageStore.getMessagesByStatus(status);
    
    return res.status(200).json({
      success: true,
      count: messages.length,
      data: messages.map(msg => ({
        ...msg,
        formattedSentAt: new Date(msg.sentAt).toLocaleString()
      }))
    });
  } catch (error) {
    logger.error(`Erro ao buscar mensagens por status: ${error.message}`);
    return res.status(500).json({
      success: false,
      error: 'Erro ao buscar mensagens por status',
      details: error.message
    });
  }
};

exports.updateMessageStatus = async (req, res) => {
  try {
    const { messageId, status } = req.body;
    
    if (!messageId || !status) {
      return res.status(400).json({
        success: false,
        error: 'ID da mensagem e status são obrigatórios'
      });
    }
    
    const updatedMessage = messageStore.updateMessageStatus(messageId, status);
    
    if (!updatedMessage) {
      return res.status(404).json({
        success: false,
        error: 'Mensagem não encontrada'
      });
    }
    
    logger.info(`Status da mensagem atualizado: ${messageId} -> ${status}`);
    
    return res.status(200).json({
      success: true,
      message: 'Status da mensagem atualizado com sucesso',
      data: updatedMessage
    });
  } catch (error) {
    logger.error(`Erro ao atualizar status da mensagem: ${error.message}`);
    return res.status(500).json({
      success: false,
      error: 'Erro ao atualizar status da mensagem',
      details: error.message
    });
  }
};

// Função para expor estatísticas para uso na API
exports.getMessageStatsForAPI = () => {
  return getMessageStats();
};