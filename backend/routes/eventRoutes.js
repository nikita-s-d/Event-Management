const express = require('express');
const router = express.Router();
const { 
  createEvent, 
  getEvents, 
  getEventById, 
  updateEvent, 
  updateEventStatus, 
  deleteEvent 
} = require('../controllers/eventController');
const { verifyToken, checkRole } = require('../middleware/auth');

router.post('/', verifyToken, createEvent);
router.get('/', verifyToken, getEvents);
router.get('/:id', verifyToken, getEventById);
router.put('/:id', verifyToken, checkRole(['Admin', 'Event Manager']), updateEvent);
router.patch('/:id/status', verifyToken, checkRole(['Admin', 'Event Manager']), updateEventStatus);
router.delete('/:id', verifyToken, checkRole(['Admin', 'Event Manager']), deleteEvent);

module.exports = router;
