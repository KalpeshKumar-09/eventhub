const multer = require('multer');
const path = require('path');

// Save uploaded images in the server/uploads folder.
const storage = multer.diskStorage({
  destination: path.join(__dirname, '../../uploads'),
  filename: (req, file, cb) => {
    const uniqueName = Date.now() + '-' + Math.round(Math.random() * 1e9) + path.extname(file.originalname);
    cb(null, uniqueName);
  },
});

// Allow only images up to 5 MB.
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only image files are allowed'));
  },
});

// Build the public URL of an uploaded file.
function getFileUrl(file) {
  if (!file) return '';
  return `${process.env.SERVER_URL}/uploads/${file.filename}`;
}

module.exports = { upload, getFileUrl };
