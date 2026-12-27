const express = require('express');
const router = express.Router();
const { getRoot, getChats, getChatData, getChatMessages, getParticipantFacet, uploadChat, deleteChat, batchDeleteChats, getMedia, searchMessages } = require('../controllers');
const multer = require('multer');
const upload = multer({ storage: multer.memoryStorage(), defParamCharset: 'utf8' });

router.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK', timestamp: new Date().toISOString() });
});

router.get('/', getRoot);

router.post('/upload', upload.single('file'), uploadChat);
router.delete('/chats', batchDeleteChats);
router.delete('/chats/:id', deleteChat);

router.get('/chats', getChats);

router.get('/chats/facets/participants', getParticipantFacet);

router.get('/chats/:id/messages', getChatMessages);

router.get('/chats/:id', getChatData);

router.get('/search', searchMessages);

router.get('/media/:key', getMedia);

module.exports = router;
