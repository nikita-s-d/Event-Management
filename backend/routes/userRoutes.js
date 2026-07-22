const express = require('express');
const router = express.Router();
const { getUsers, getUsersByRole, updateUser, deleteUser } = require('../controllers/userController');
const { verifyToken, checkRole } = require('../middleware/auth');

router.get('/', verifyToken, checkRole(['Admin', 'Event Manager']), getUsers);
router.get('/role/:role', verifyToken, getUsersByRole);
router.put('/:id', verifyToken, checkRole(['Admin']), updateUser);
router.delete('/:id', verifyToken, checkRole(['Admin']), deleteUser);

module.exports = router;
