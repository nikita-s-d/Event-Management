const express = require('express');
const router = express.Router();
const { generateReport, getReports, deleteReport } = require('../controllers/reportController');
const { verifyToken, checkRole } = require('../middleware/auth');

router.post('/', verifyToken, checkRole(['Admin', 'Event Manager']), generateReport);
router.get('/', verifyToken, checkRole(['Admin', 'Event Manager']), getReports);
router.delete('/:id', verifyToken, checkRole(['Admin', 'Event Manager']), deleteReport);

module.exports = router;
