const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Create upload folders if they don't exist
const folders = [
  'uploads/event-images',
  'uploads/documents',
  'uploads/invoices',
  'uploads/profile-images'
];

folders.forEach(folder => {
  if (!fs.existsSync(folder)) {
    fs.mkdirSync(folder, { recursive: true });
  }
});

// Configure Storage
const storage = (folderName) => multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, `uploads/${folderName}`);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

// File Filter
const fileFilter = (req, file, cb) => {
  const allowedExtensions = ['.pdf', '.docx', '.png', '.jpg', '.jpeg'];
  const ext = path.extname(file.originalname).toLowerCase();
  
  if (allowedExtensions.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only PDF, DOCX, PNG, JPG, and JPEG are allowed.'), false);
  }
};

const uploadProfileImage = multer({ storage: storage('profile-images'), fileFilter });
const uploadEventImage = multer({ storage: storage('event-images'), fileFilter });
const uploadDocument = multer({ storage: storage('documents'), fileFilter });

module.exports = {
  uploadProfileImage,
  uploadEventImage,
  uploadDocument
};
