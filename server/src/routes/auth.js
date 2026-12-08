const express = require('express');
const bcrypt = require('bcryptjs');
const Organization = require('../models/Organization');
const { upload, getFileUrl } = require('../middleware/upload');
const { createToken, protect } = require('../middleware/auth');
const { isEmail, isPhone, isEmpty } = require('../utils/validate');

const router = express.Router();

// POST /api/auth/register
// Body is "multipart/form-data" because it can contain the logo file.
router.post('/register', upload.single('logo'), async (req, res) => {
  const { name, email, phone, password, description } = req.body;

  // 1. Validate input
  const errors = {};
  if (isEmpty(name)) errors.name = 'Organization name is required';
  if (!isEmail(email)) errors.email = 'Enter a valid email';
  if (!isPhone(phone)) errors.phone = 'Enter a valid phone number';
  if (!password || password.length < 8) errors.password = 'Password must be at least 8 characters';

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ message: 'Please fix the errors', errors });
  }

  // 2. Email must be unique
  const existing = await Organization.findOne({ email: email.toLowerCase() });
  if (existing) {
    return res.status(400).json({ message: 'Email already registered', errors: { email: 'Email already registered' } });
  }

  // 3. Hash the password (never store plain passwords)
  const passwordHash = await bcrypt.hash(password, 10);

  // 4. Save the organization
  const org = await Organization.create({
    name,
    email,
    phone,
    description,
    passwordHash,
    logo: getFileUrl(req.file),
  });

  res.status(201).json({ token: createToken(org._id), org });
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  const org = await Organization.findOne({ email: (email || '').toLowerCase() });
  const passwordOk = org && (await bcrypt.compare(password || '', org.passwordHash));

  // Same message for wrong email or wrong password (safer).
  if (!passwordOk) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }
  if (!org.isActive) {
    return res.status(403).json({ message: 'Your account has been deactivated' });
  }

  res.json({ token: createToken(org._id), org });
});

// GET /api/auth/me  -> the logged-in organization
router.get('/me', protect, (req, res) => {
  res.json({ org: req.org });
});

module.exports = router;
