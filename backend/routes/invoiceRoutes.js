const express = require('express');
const router = express.Router();
const { createInvoice, getInvoices, deleteInvoice } = require('../controllers/invoiceController');
const { verifyToken, checkRole } = require('../middleware/auth');

router.post('/', verifyToken, checkRole(['Admin', 'Event Manager']), createInvoice);
router.get('/', verifyToken, getInvoices);
router.delete('/:id', verifyToken, checkRole(['Admin', 'Event Manager']), deleteInvoice);

module.exports = router;
