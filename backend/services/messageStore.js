// src/services/messageStore.js
// Um simples armazenamento em memória para as mensagens
class MessageStore {
    constructor() {
      this.messages = new Map();
    }
  
    saveMessage(message) {
      this.messages.set(message.messageId, message);
      return message;
    }
  
    updateMessageStatus(messageId, status) {
      const message = this.messages.get(messageId);
      
      if (!message) {
        return null;
      }
      
      message.status = status;
      message.statusHistory.push({
        status,
        timestamp: new Date()
      });
      
      this.messages.set(messageId, message);
      return message;
    }
  
    getAllMessages() {
      return Array.from(this.messages.values());
    }
  
    getMessageById(messageId) {
      return this.messages.get(messageId) || null;
    }
  
    getMessagesByStatus(status) {
      return Array.from(this.messages.values())
        .filter(message => message.status === status);
    }
  }
  
  module.exports = new MessageStore();