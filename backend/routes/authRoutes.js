const express = require('express');
const router = express.Router();
const { 
  registerUser, 
  loginUser, 
  getUserProfile, 
  updateUserProfile,
  changePassword
} = require('../controllers/authController');
const { verifyToken } = require('../middleware/auth');
const { uploadProfileImage } = require('../config/multer');

router.post('/register', registerUser);
router.post('/login', loginUser);
router.get('/profile', verifyToken, getUserProfile);
router.put('/profile', verifyToken, uploadProfileImage.single('profileImage'), updateUserProfile);
router.put('/password', verifyToken, changePassword);

module.exports = router;
