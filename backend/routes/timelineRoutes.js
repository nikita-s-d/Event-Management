const express = require('express');
const router = express.Router();
const { 
  addActivity, 
  getActivitiesByEvent, 
  updateActivity, 
  deleteActivity 
} = require('../controllers/timelineController');
const { verifyToken, checkRole } = require('../middleware/auth');

router.post('/', verifyToken, checkRole(['Admin', 'Event Manager']), addActivity);
router.get('/event/:eventId', verifyToken, getActivitiesByEvent);
router.put('/:id', verifyToken, checkRole(['Admin', 'Event Manager']), updateActivity);
router.delete('/:id', verifyToken, checkRole(['Admin', 'Event Manager']), deleteActivity);

module.exports = router;
