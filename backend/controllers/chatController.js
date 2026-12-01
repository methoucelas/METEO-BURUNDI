'use strict';

/**
 * Controller du chat.
 */

const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/responseHelper');
const { requireString, requireNumber } = require('../utils/validator');
const chatService = require('../services/chatService');

const send = asyncHandler(async (req, res) => {
  const message = requireString(req.body.message, 'message', { max: 1000 });

  const localityId =
    req.body.locality_id !== undefined && req.body.locality_id !== null
      ? requireNumber(req.body.locality_id, 'locality_id', { integer: true, min: 1 })
      : null;

  const result = await chatService.chat({
    userId: req.user ? req.user.id : null,
    message,
    localityId,
    conversationId: req.body.conversation_id || null,
  });

  success(res, result, 'Réponse générée');
});

const getStatus = asyncHandler(async (req, res) => {
  success(res, chatService.getStatus(), 'Configuration du chat');
});

module.exports = { send, getStatus };
