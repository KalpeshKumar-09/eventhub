const router = require('express').Router();
const bcrypt = require('bcryptjs');
const Organization = require('../models/Organization');
const { upload, fileUrl } = require('../middleware/upload');
const { requireOrg, signToken } = require('../middleware/auth');
const { isEmail, isPhone, isBlank, ValidationError } = require('../utils/validate');

// POST /api/auth/register  (multipart form, optional "logo" file)
router.post('/register', upload.single('logo'), async (req, res) => {
  const { name, email, phone, password, description = '' } = req.body;

  const errors = {};
  if (isBlank(name)) errors.name = 'Organization name is required';
  if (!isEmail(email)) errors.email = 'Enter a valid email';
  if (!isPhone(phone)) errors.phone = 'Enter a valid phone number';
  if (!password || password.length < 8) errors.password = 'Password must be at least 8 characters';
  if (Object.keys(errors).length) throw new ValidationError(errors);

  if (await Organization.exists({ email: email.toLowerCase() })) {
    throw new ValidationError({ email: 'An account with this email already exists' });
  }

  const org = await Organization.create({
    name,
    email,
    phone,
    description,
    logo: fileUrl(req.file),
    passwordHash: await bcrypt.hash(password, 10),
  });

  res.status(201).json({ token: signToken(org._id, 'org'), org });
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const org = await Organization.findOne({ email: String(email || '').toLowerCase() });

  // Same message for wrong email and wrong password (don't reveal which).
  if (!org || !(await bcrypt.compare(String(password || ''), org.passwordHash))) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }
  if (!org.isActive) return res.status(403).json({ message: 'Your account has been deactivated' });

  res.json({ token: signToken(org._id, 'org'), org });
});

// GET /api/auth/me  -> current organization
router.get('/me', requireOrg, (req, res) => res.json({ org: req.org }));

module.exports = router;
