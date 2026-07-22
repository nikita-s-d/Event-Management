const express = require('express');
const router = express.Router();
const { getDashboardStats, getAnalyticsSummary } = require('../controllers/analyticsController');
const { verifyToken } = require('../middleware/auth');

router.get('/dashboard', verifyToken, getDashboardStats);
router.get('/summary', verifyToken, getAnalyticsSummary);

module.exports = router;
