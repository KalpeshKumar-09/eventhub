const express = require('express');
const jwt = require('jsonwebtoken');
const Organization = require('../models/Organization');
const Event = require('../models/Event');
const Registration = require('../models/Registration');

const router = express.Router();

// Only requests with an admin token can continue.
function adminOnly(req, res, next) {
  try {
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    const data = jwt.verify(token, process.env.JWT_SECRET);
    if (data.role !== 'admin') return res.status(403).json({ message: 'Admins only' });
    next();
  } catch (err) {
    res.status(401).json({ message: 'Please log in as admin' });
  }
}

// POST /api/admin/login  -> admin email/password come from .env
router.post('/login', (req, res) => {
  const { email, password } = req.body;
  if (email !== process.env.ADMIN_EMAIL || password !== process.env.ADMIN_PASSWORD) {
    return res.status(401).json({ message: 'Invalid admin credentials' });
  }
  const token = jwt.sign({ role: 'admin' }, process.env.JWT_SECRET, { expiresIn: '1d' });
  res.json({ token });
});

router.use(adminOnly); // everything below needs the admin token

// GET /api/admin/overview  -> platform numbers + all orgs + all events
router.get('/overview', async (req, res) => {
  const organizations = await Organization.find().sort({ createdAt: -1 });
  const events = await Event.find()
    .select('name slug date status takenDown registrationCount organization')
    .populate('organization', 'name')
    .sort({ createdAt: -1 });
  const totalRegistrations = await Registration.countDocuments();

  res.json({
    stats: { organizations: organizations.length, events: events.length, registrations: totalRegistrations },
    organizations,
    events,
  });
});

// PATCH /api/admin/organizations/:id  { isActive }  -> activate / deactivate
router.patch('/organizations/:id', async (req, res) => {
  const org = await Organization.findByIdAndUpdate(req.params.id, { isActive: !!req.body.isActive }, { returnDocument: 'after' });
  if (!org) return res.status(404).json({ message: 'Organization not found' });
  res.json({ org });
});

// PATCH /api/admin/events/:id  { takenDown }  -> take down / restore an event
router.patch('/events/:id', async (req, res) => {
  const event = await Event.findByIdAndUpdate(req.params.id, { takenDown: !!req.body.takenDown }, { returnDocument: 'after' });
  if (!event) return res.status(404).json({ message: 'Event not found' });
  res.json({ event });
});

module.exports = router;
