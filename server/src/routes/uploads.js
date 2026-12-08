const express = require('express');
const { protect } = require('../middleware/auth');
const { upload, getFileUrl } = require('../middleware/upload');

const router = express.Router();

// POST /api/uploads  (form field name: "image")  -> { url }
// Used for event banners, logos and landing page images.
router.post('/', protect, upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No image uploaded' });
  res.status(201).json({ url: getFileUrl(req.file) });
});

module.exports = router;
