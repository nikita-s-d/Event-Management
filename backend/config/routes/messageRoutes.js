const express = require('express');
const router = express.Router();
const { sendMessage, getConversations, getChatHistory, deleteMessage } = require('../controllers/messageController');
const { verifyToken } = require('../middleware/auth');

router.post('/', verifyToken, sendMessage);
router.get('/conversations', verifyToken, getConversations);
router.get('/history/:userId', verifyToken, getChatHistory);
router.delete('/:id', verifyToken, deleteMessage);

module.exports = router;
