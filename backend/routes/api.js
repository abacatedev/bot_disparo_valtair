// routes/api.js
const express = require('express');
const router = express.Router();
const messageController = require('../controllers/messageController');
const whatsappService = require('../services/whatsappService');

/**
 * @swagger
 * components:
 *   schemas:
 *     Message:
 *       type: object
 *       required:
 *         - to
 *         - body
 *       properties:
 *         to:
 *           type: string
 *           description: Número de telefone do destinatário (com código de país)
 *         body:
 *           type: string
 *           description: Corpo da mensagem
 *       example:
 *         to: '5511999999999'
 *         body: 'Olá, esta é uma mensagem de teste!'
 *     MessageStatus:
 *       type: object
 *       required:
 *         - messageId
 *         - status
 *       properties:
 *         messageId:
 *           type: string
 *           description: ID da mensagem no WhatsApp
 *         status:
 *           type: string
 *           enum: [PENDING, SENT, DELIVERED, READ, FAILED]
 *           description: Status da mensagem
 */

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
 *             $ref: '#/components/schemas/Message'
 *     responses:
 *       201:
 *         description: Mensagem enviada com sucesso
 *       400:
 *         description: Dados inválidos
 *       500:
 *         description: Erro no servidor
 */
router.post('/messages', messageController.sendMessage);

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
router.get('/messages', messageController.getAllMessages);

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
router.get('/messages/:id', messageController.getMessageById);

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
router.get('/messages/status/:status', messageController.getMessagesByStatus);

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
 *             $ref: '#/components/schemas/MessageStatus'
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
router.put('/messages/status', messageController.updateMessageStatus);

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
 *                 ready:
 *                   type: boolean
 *                   description: Indica se o WhatsApp está conectado
 *                 qrCode:
 *                   type: string
 *                   description: Imagem do QR code em base64 (somente quando não conectado)
 */
router.get('/whatsapp/status', (req, res) => {
  const { qrImage, isClientReady } = whatsappService.getLastQR();
  res.json({
    ready: isClientReady,
    qrCode: qrImage
  });
});

module.exports = router;