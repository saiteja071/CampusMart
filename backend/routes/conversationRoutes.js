const express = require('express');
const router = express.Router();
const conversationController = require('../controllers/conversationController');
const authMiddleware = require('../middlewares/authMiddleware');

router.use(authMiddleware);

router.get('/', conversationController.getConversations);
router.get('/unread-count', conversationController.getUnreadCount);
router.get('/:conversationId/messages', conversationController.getMessages);
router.post('/', conversationController.getOrCreateConversation);
router.put('/:conversationId/read', conversationController.markAsRead);

module.exports = router;
