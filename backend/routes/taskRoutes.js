const express = require('express');
const router = express.Router();
const { 
  createTask, 
  getTasksByEvent, 
  getMyTasks, 
  updateTask, 
  updateTaskStatus, 
  deleteTask 
} = require('../controllers/taskController');
const { verifyToken, checkRole } = require('../middleware/auth');

router.post('/', verifyToken, checkRole(['Admin', 'Event Manager']), createTask);
router.get('/event/:eventId', verifyToken, getTasksByEvent);
router.get('/my-tasks', verifyToken, getMyTasks);
router.put('/:id', verifyToken, checkRole(['Admin', 'Event Manager']), updateTask);
router.patch('/:id/status', verifyToken, updateTaskStatus); // can be updated by assignee too
router.delete('/:id', verifyToken, checkRole(['Admin', 'Event Manager']), deleteTask);

module.exports = router;
