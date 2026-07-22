const express = require('express');
const router = express.Router();
const { 
  addVendor, 
  getVendors, 
  getVendorById, 
  editVendor, 
  deleteVendor, 
  assignVendor, 
  removeAssignment, 
  getEventAssignments 
} = require('../controllers/vendorController');
const { verifyToken, checkRole } = require('../middleware/auth');

router.post('/', verifyToken, checkRole(['Admin', 'Event Manager']), addVendor);
router.get('/', verifyToken, getVendors);
router.get('/:id', verifyToken, getVendorById);
router.put('/:id', verifyToken, checkRole(['Admin', 'Event Manager']), editVendor);
router.delete('/:id', verifyToken, checkRole(['Admin', 'Event Manager']), deleteVendor);

// Assignments
router.post('/assign', verifyToken, checkRole(['Admin', 'Event Manager']), assignVendor);
router.delete('/assign/:id', verifyToken, checkRole(['Admin', 'Event Manager']), removeAssignment);
router.get('/assign/event/:eventId', verifyToken, getEventAssignments);

module.exports = router;
