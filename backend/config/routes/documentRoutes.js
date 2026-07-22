const express = require('express');
const router = express.Router();
const { uploadDocumentFile, getDocumentsByEvent, deleteDocumentFile } = require('../controllers/documentController');
const { verifyToken } = require('../middleware/auth');
const { uploadDocument } = require('../config/multer');

router.post('/', verifyToken, uploadDocument.single('file'), uploadDocumentFile);
router.get('/event/:eventId', verifyToken, getDocumentsByEvent);
router.delete('/:id', verifyToken, deleteDocumentFile);

module.exports = router;
