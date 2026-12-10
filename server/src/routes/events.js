const express = require('express');
const Event = require('../models/Event');
const TicketCategory = require('../models/TicketCategory');
const Registration = require('../models/Registration');
const { protect } = require('../middleware/auth');
const findMyEvent = require('../utils/findMyEvent');
const { getUniqueSlug } = require('../utils/slug');
const { defaultSections, defaultFormFields } = require('../utils/defaults');
const { isEmail, isPhone, isEmpty } = require('../utils/validate');

const router = express.Router();

// Every route in this file needs a logged-in organization.
router.use(protect);


// Check the "event details" form. Returns an object of errors.
function checkEventDetails(body) {
  const errors = {};
  if (isEmpty(body.name)) errors.name = 'Event name is required';
  if (isEmpty(body.date)) errors.date = 'Date is required';
  if (isEmpty(body.startTime)) errors.startTime = 'Start time is required';
  if (isEmpty(body.endTime)) errors.endTime = 'End time is required';
  if (body.startTime && body.endTime && body.endTime <= body.startTime) {
    errors.endTime = 'End time must be after start time';
  }
  if (body.mode === 'offline' && isEmpty(body.venue)) errors.venue = 'Venue is required';
  if (!isEmpty(body.contactEmail) && !isEmail(body.contactEmail)) errors.contactEmail = 'Invalid email';
  if (!isEmpty(body.contactPhone) && !isPhone(body.contactPhone)) errors.contactPhone = 'Invalid phone';
  return errors;
}

// Only these fields can be changed from the event details form.
function pickEventDetails(body) {
  return {
    name: body.name,
    description: body.description,
    category: body.category,
    date: body.date,
    startTime: body.startTime,
    endTime: body.endTime,
    mode: body.mode,
    venue: body.venue,
    organizerName: body.organizerName,
    contactEmail: body.contactEmail,
    contactPhone: body.contactPhone,
    banner: body.banner,
    logo: body.logo,
    images: body.images,
    videoUrl: body.videoUrl,
  };
}

// GET /api/events  -> list my events
router.get('/', async (req, res) => {
  const events = await Event.find({ organization: req.org._id }).sort({ date: -1 });
  res.json({ events });
});

// POST /api/events  -> create an event
router.post('/', async (req, res) => {
  const errors = checkEventDetails(req.body);
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ message: 'Please fix the errors', errors });
  }

  const details = pickEventDetails(req.body);
  const event = new Event({
    ...details,
    organization: req.org._id,
    slug: await getUniqueSlug(details.name),
    organizerName: details.organizerName || req.org.name,
    contactEmail: details.contactEmail || req.org.email,
    contactPhone: details.contactPhone || req.org.phone,
  });

  // Starting content for the landing page and the form
  event.landing = { heading: event.name, sections: defaultSections(event) };
  event.formFields = defaultFormFields();

  await event.save();
  res.status(201).json({ event });
});

// GET /api/events/:id  -> one event with its ticket categories
router.get('/:id', async (req, res) => {
  const event = await findMyEvent(req);
  if (!event) return res.status(404).json({ message: 'Event not found' });

  const tickets = await TicketCategory.find({ event: event._id });
  res.json({ event, tickets });
});

// PUT /api/events/:id  -> edit event details
router.put('/:id', async (req, res) => {
  const event = await findMyEvent(req);
  if (!event) return res.status(404).json({ message: 'Event not found' });

  const errors = checkEventDetails(req.body);
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ message: 'Please fix the errors', errors });
  }

  Object.assign(event, pickEventDetails(req.body));
  await event.save();
  res.json({ event });
});

// PUT /api/events/:id/landing  -> save the landing page builder
router.put('/:id/landing', async (req, res) => {
  const event = await findMyEvent(req);
  if (!event) return res.status(404).json({ message: 'Event not found' });

  const { template, heading, subheading, highlights, theme, sections } = req.body;

  if (!Array.isArray(sections)) {
    return res.status(400).json({ message: 'Sections must be a list' });
  }
  const colorPattern = /^#[0-9a-fA-F]{6}$/;
  if (theme && [theme.primary, theme.background, theme.text].some((c) => c && !colorPattern.test(c))) {
    return res.status(400).json({ message: 'Colors must look like #4f46e5' });
  }

  event.landing = { template, heading, subheading, highlights, theme, sections };
  // Banner and logo can also be changed from the builder
  if (req.body.banner !== undefined) event.banner = req.body.banner;
  if (req.body.logo !== undefined) event.logo = req.body.logo;
  await event.save(); // the Event schema checks section types and template names
  res.json({ event });
});

// PUT /api/events/:id/form  -> save the registration form builder
router.put('/:id/form', async (req, res) => {
  const event = await findMyEvent(req);
  if (!event) return res.status(404).json({ message: 'Event not found' });

  const fields = req.body.formFields;
  if (!Array.isArray(fields)) {
    return res.status(400).json({ message: 'Form fields must be a list' });
  }

  const keys = fields.map((f) => f.key);
  if (!keys.includes('name') || !keys.includes('email')) {
    return res.status(400).json({ message: 'Name and Email fields cannot be removed' });
  }
  for (const field of fields) {
    if (!field.label || !field.label.trim()) {
      return res.status(400).json({ message: 'Every field needs a label' });
    }
    const needsOptions = ['select', 'radio', 'checkbox'].includes(field.type);
    if (needsOptions && (!field.options || field.options.length === 0)) {
      return res.status(400).json({ message: `"${field.label}" needs at least one option` });
    }
    // name and email are always required (we need them for the confirmation email)
    if (field.key === 'name' || field.key === 'email') field.required = true;
  }

  event.formFields = fields;
  await event.save();
  res.json({ event });
});

// PUT /api/events/:id/settings  -> registration limit and dates
router.put('/:id/settings', async (req, res) => {
  const event = await findMyEvent(req);
  if (!event) return res.status(404).json({ message: 'Event not found' });

  const { maxRegistrations, registrationStart, registrationEnd } = req.body;
  const max = Number(maxRegistrations) || 0; // 0 means "no limit"

  if (max < 0) return res.status(400).json({ message: 'Limit cannot be negative' });
  if (max > 0 && max < event.registrationCount) {
    return res.status(400).json({ message: `Limit cannot be less than current registrations (${event.registrationCount})` });
  }
  if (registrationStart && registrationEnd && new Date(registrationEnd) <= new Date(registrationStart)) {
    return res.status(400).json({ message: 'Registration end must be after start' });
  }

  event.maxRegistrations = max;
  event.registrationStart = registrationStart || null;
  event.registrationEnd = registrationEnd || null;
  await event.save();
  res.json({ event });
});

// PATCH /api/events/:id/status  -> publish, unpublish, close, open, cancel
router.patch('/:id/status', async (req, res) => {
  const event = await findMyEvent(req);
  if (!event) return res.status(404).json({ message: 'Event not found' });

  const action = req.body.action;

  if (event.status === 'cancelled') {
    return res.status(400).json({ message: 'This event is cancelled' });
  }

  if (action === 'publish') {
    const ticketCount = await TicketCategory.countDocuments({ event: event._id });
    if (ticketCount === 0) {
      return res.status(400).json({ message: 'Add at least one ticket category before publishing' });
    }
    event.status = 'published';
  } else if (action === 'unpublish') {
    event.status = 'draft';
  } else if (action === 'close') {
    event.registrationsClosed = true;
  } else if (action === 'open') {
    event.registrationsClosed = false;
  } else if (action === 'cancel') {
    event.status = 'cancelled';
    event.registrationsClosed = true;
  } else {
    return res.status(400).json({ message: 'Unknown action' });
  }

  await event.save();
  res.json({ event });
});

// DELETE /api/events/:id  -> delete the event, its tickets and registrations
router.delete('/:id', async (req, res) => {
  const event = await findMyEvent(req);
  if (!event) return res.status(404).json({ message: 'Event not found' });

  await Registration.deleteMany({ event: event._id });
  await TicketCategory.deleteMany({ event: event._id });
  await event.deleteOne();

  res.json({ message: 'Event deleted' });
});

module.exports = router;
