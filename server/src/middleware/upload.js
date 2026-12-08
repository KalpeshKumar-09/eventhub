const multer = require('multer');
const path = require('path');
const crypto = require('crypto');

// Saves images to server/uploads with a random file name.
const storage = multer.diskStorage({
  destination: path.join(__dirname, '../../uploads'),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, crypto.randomBytes(12).toString('hex') + ext);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (_req, file, cb) => {
    const ok = /^image\/(png|jpe?g|webp|gif|svg\+xml)$/.test(file.mimetype);
    cb(ok ? null : new Error('Only image files are allowed'), ok);
  },
});

// Turns a saved file into a public URL.
function fileUrl(file) {
  return file ? `${process.env.SERVER_URL}/uploads/${file.filename}` : '';
}

module.exports = { upload, fileUrl };
