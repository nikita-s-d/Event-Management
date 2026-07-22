const express = require('express');
const router = express.Router();
const { 
  addExpense, 
  getExpensesByEvent, 
  editExpense, 
  deleteExpense 
} = require('../controllers/expenseController');
const { verifyToken, checkRole } = require('../middleware/auth');

router.post('/', verifyToken, checkRole(['Admin', 'Event Manager']), addExpense);
router.get('/event/:eventId', verifyToken, getExpensesByEvent);
router.put('/:id', verifyToken, checkRole(['Admin', 'Event Manager']), editExpense);
router.delete('/:id', verifyToken, checkRole(['Admin', 'Event Manager']), deleteExpense);

module.exports = router;
