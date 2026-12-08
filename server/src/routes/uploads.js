const router = require('express').Router();
const { requireOrg } = require('../middleware/auth');
const { upload, fileUrl } = require('../middleware/upload');

// POST /api/uploads  (field "image") -> { url }
// Used by the event wizard and landing page builder for banners/images.
router.post('/', requireOrg, upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No image uploaded' });
  res.status(201).json({ url: fileUrl(req.file) });
});

module.exports = router;
