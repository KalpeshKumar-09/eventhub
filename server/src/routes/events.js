const router = require('express').Router();
const Event = require('../models/Event');
const TicketCategory = require('../models/TicketCategory');
const Registration = require('../models/Registration');
const { requireOrg } = require('../middleware/auth');
const loadOwnedEvent = require('../middleware/ownEvent');
const { uniqueSlug } = require('../utils/slug');
const { defaultSections, defaultFormFields } = require('../utils/defaults');
const { validateDetails, validateLanding, validateFormFields } = require('../utils/eventValidation');
const registrationState = require('../utils/registrationState');
const { ValidationError } = require('../utils/validate');

router.use(requireOrg); // every route below needs a logged-in organization

// GET /api/events  -> this organization's events
router.get('/', async (req, res) => {
  const events = await Event.find({ organization: req.org._id })
    .select('name slug date startTime status registrationsClosed registrationCount banner category mode venue takenDown')
    .sort({ date: -1 });
  res.json({ events });
});

// POST /api/events  -> create (step 1 of the wizard)
router.post('/', async (req, res) => {
  const details = validateDetails(req.body);
  const event = new Event({
    ...details,
    organization: req.org._id,
    slug: await uniqueSlug(details.name),
    organizerName: details.organizerName || req.org.name,
    contactEmail: details.contactEmail || req.org.email,
    contactPhone: details.contactPhone || req.org.phone,
    formFields: defaultFormFields(),
  });
  event.landing = {
    heading: event.name,
    subheading: '',
    highlights: [],
    sections: defaultSections(event),
  };
  await event.save();
  res.status(201).json({ event });
});

router.use('/:id', loadOwnedEvent); // all /:id routes: only own events

// GET /api/events/:id  -> full event + tickets
router.get('/:id', async (req, res) => {
  const tickets = await TicketCategory.find({ event: req.event._id }).sort({ createdAt: 1 });
  res.json({ event: req.event, tickets, state: registrationState(req.event, tickets) });
});

// PUT /api/events/:id  -> edit basic details
router.put('/:id', async (req, res) => {
  const details = validateDetails(req.body, true);
  if (details.maxRegistrations && details.maxRegistrations < req.event.registrationCount) {
    throw new ValidationError({ maxRegistrations: `Already ${req.event.registrationCount} registrations` });
  }
  Object.assign(req.event, details);
  await req.event.save();
  res.json({ event: req.event });
});

// PUT /api/events/:id/landing  -> save landing page builder
router.put('/:id/landing', async (req, res) => {
  req.event.landing = validateLanding(req.body);
  await req.event.save();
  res.json({ event: req.event });
});

// PUT /api/events/:id/form  -> save registration form builder
router.put('/:id/form', async (req, res) => {
  req.event.formFields = validateFormFields(req.body.formFields);
  await req.event.save();
  res.json({ event: req.event });
});

// PATCH /api/events/:id/status  { action }
router.patch('/:id/status', async (req, res) => {
  const ev = req.event;
  const { action } = req.body;
  if (ev.status === 'cancelled' && action !== 'delete') {
    return res.status(400).json({ message: 'This event is cancelled' });
  }
  switch (action) {
    case 'publish': {
      const count = await TicketCategory.countDocuments({ event: ev._id });
      if (!count) return res.status(400).json({ message: 'Add at least one ticket category before publishing' });
      ev.status = 'published';
      break;
    }
    case 'unpublish': ev.status = 'draft'; break;
    case 'close': ev.registrationsClosed = true; break;
    case 'open': ev.registrationsClosed = false; break;
    case 'cancel': ev.status = 'cancelled'; ev.registrationsClosed = true; break;
    default: return res.status(400).json({ message: 'Unknown action' });
  }
  await ev.save();
  res.json({ event: ev });
});

// DELETE /api/events/:id  -> event + its tickets + registrations
router.delete('/:id', async (req, res) => {
  await Promise.all([
    Registration.deleteMany({ event: req.event._id }),
    TicketCategory.deleteMany({ event: req.event._id }),
  ]);
  await req.event.deleteOne();
  res.json({ ok: true });
});

module.exports = router;
