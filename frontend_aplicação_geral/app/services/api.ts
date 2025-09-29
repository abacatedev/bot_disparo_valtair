// Tipos
export interface SendMessageRequest {
    to: string
    body: string
    id: string
  }
  
  export interface SendMessageResponse {
    id: string
    status: string
    message: string
  }
  
  // Configuração base da API
  const API_BASE_URL = "http://localhost:3000/api"
  
  // Serviço de mensagens
  export const messageService = {
    // Enviar uma mensagem
    async sendMessage(data: SendMessageRequest): Promise<SendMessageResponse> {
      const response = await fetch(`${API_BASE_URL}/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "*/*",
        },
        body: JSON.stringify(data),
      })
  
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || "Erro ao enviar mensagem")
      }
  
      return response.json()
    },
  
    // Obter todas as mensagens
    async getMessages() {
      const response = await fetch(`${API_BASE_URL}/messages`)
  
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || "Erro ao buscar mensagens")
      }
  
      return response.json()
    },
  
    // Obter mensagens por status
    async getMessagesByStatus(status: string) {
      const response = await fetch(`${API_BASE_URL}/messages/status/${status}`)
  
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || "Erro ao buscar mensagens por status")
      }
  
      return response.json()
    },
  }
  
  // Serviço de conexões
  export const connectionService = {
    // Obter todas as conexões
    async getConnections() {
      const response = await fetch(`${API_BASE_URL}/connections`)
  
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || "Erro ao buscar conexões")
      }
  
      return response.json()
    },
  
    // Criar uma nova conexão
    async createConnection(name: string, description?: string) {
      const response = await fetch(`${API_BASE_URL}/connections`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name, description }),
      })
  
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || "Erro ao criar conexão")
      }
  
      return response.json()
    },
  
    // Obter QR code para autenticação
    async getQrCode(id: string) {
      const response = await fetch(`${API_BASE_URL}/connections/${id}/qrcode`)
  
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || "Erro ao obter QR code")
      }
  
      return response.json()
    },
  }
  
  // Serviço de dashboard
  export const dashboardService = {
    // Obter estatísticas para o dashboard
    async getStats() {
      const response = await fetch(`${API_BASE_URL}/dashboard/stats`)
  
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || "Erro ao buscar estatísticas")
      }
  
      return response.json()
    },
  }
  
  // Serviço de eventos
  export const eventService = {
    // Obter eventos do webhook
    async getEvents() {
      const response = await fetch(`${API_BASE_URL}/events`)
  
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || "Erro ao buscar eventos")
      }
  
      return response.json()
    },
  }
  