// src/constants/api.js
// Este arquivo contém todas as URLs de API usadas no front-end

// URL base da API - altere isto conforme sua configuração
export const API_BASE_URL = 'http://localhost:3000';

// Endpoints para a API de WhatsApp
export const API_ENDPOINTS = {
  // Endpoints de conexão
  CONNECTIONS: `${API_BASE_URL}/api/connections`,
  CONNECTION_STATUS: (id) => `${API_BASE_URL}/api/connections/${id}/status`,
  
  // Endpoints de mensagens
  MESSAGES: `${API_BASE_URL}/api/messages`,
  MESSAGE_BY_ID: (id) => `${API_BASE_URL}/api/messages/${id}`,
  MESSAGES_BY_STATUS: (status) => `${API_BASE_URL}/api/messages/status/${status}`,
  BULK_MESSAGES: `${API_BASE_URL}/api/messages/bulk`,
  
  // Endpoints de WhatsApp
  WHATSAPP_STATUS: `${API_BASE_URL}/api/whatsapp/status`,
  
  // Endpoints do dashboard
  DASHBOARD_STATS: `${API_BASE_URL}/api/dashboard/stats`,
  
  // Endpoint de eventos
  EVENTS: `${API_BASE_URL}/api/events`,
  
  // Páginas auxiliares
  QR_CODE_PAGE: `${API_BASE_URL}/qrcode`,
  WEBHOOK_EVENTS_PAGE: `${API_BASE_URL}/webhook-events`
};

// Utilidades para formatar parâmetros de API
export const formatPhoneNumber = (phoneNumber) => {
  // Remove todos os caracteres não numéricos
  return phoneNumber.replace(/\D/g, '');
};

// Status possíveis para mensagens
export const MESSAGE_STATUS = {
  PENDING: 'PENDING',
  SENT: 'SENT',
  DELIVERED: 'DELIVERED',
  READ: 'READ',
  FAILED: 'FAILED'
};

// Status possíveis para conexões
export const CONNECTION_STATUS = {
  CONNECTED: 'connected',
  DISCONNECTED: 'disconnected'
};

// Função auxiliar para fazer chamadas à API
export const apiCall = async (url, method = 'GET', data = null) => {
  const options = {
    method,
    headers: {
      'Content-Type': 'application/json'
    }
  };
  
  if (data) {
    options.body = JSON.stringify(data);
  }
  
  try {
    const response = await fetch(url, options);
    const jsonData = await response.json();
    
    if (!response.ok) {
      throw new Error(jsonData.error || 'Erro na chamada à API');
    }
    
    return jsonData;
  } catch (error) {
    console.error('Erro na chamada à API:', error);
    throw error;
  }
};