const express = require('express');
const router = express.Router();
const { 
  addBudgetItem, 
  getBudgetByEvent, 
  getBudgetSummary, 
  editBudgetItem, 
  deleteBudgetItem 
} = require('../controllers/budgetController');
const { verifyToken, checkRole } = require('../middleware/auth');

router.post('/', verifyToken, checkRole(['Admin', 'Event Manager']), addBudgetItem);
router.get('/event/:eventId', verifyToken, getBudgetByEvent);
router.get('/summary/:eventId', verifyToken, getBudgetSummary);
router.put('/:id', verifyToken, checkRole(['Admin', 'Event Manager']), editBudgetItem);
router.delete('/:id', verifyToken, checkRole(['Admin', 'Event Manager']), deleteBudgetItem);

module.exports = router;
