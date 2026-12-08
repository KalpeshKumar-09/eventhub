const express = require('express');
const Registration = require('../models/Registration');
const TicketCategory = require('../models/TicketCategory');
const { protect } = require('../middleware/auth');
const findMyEvent = require('../utils/findMyEvent');

// URL: /api/events/:id/registrations  (organizer only)
const router = express.Router({ mergeParams: true });
router.use(protect);

// Build the database filter from ?search=&ticket=&from=&to=
function buildFilter(eventId, query) {
  const filter = { event: eventId };

  if (query.search) {
    // escape special regex characters, then search name / email / phone
    const safe = query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(safe, 'i');
    filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
  }
  if (query.ticket) filter.ticketCategory = query.ticket;
  if (query.from || query.to) {
    filter.createdAt = {};
    if (query.from) filter.createdAt.$gte = new Date(query.from);
    if (query.to) {
      const end = new Date(query.to);
      end.setHours(23, 59, 59, 999); // include the whole "to" day
      filter.createdAt.$lte = end;
    }
  }
  return filter;
}

// GET /api/events/:id/registrations  -> list with search and filters
router.get('/', async (req, res) => {
  const event = await findMyEvent(req);
  if (!event) return res.status(404).json({ message: 'Event not found' });

  const registrations = await Registration.find(buildFilter(event._id, req.query)).sort({ createdAt: -1 });
  res.json({ registrations });
});

// GET /api/events/:id/registrations/stats  -> numbers for the event dashboard
router.get('/stats', async (req, res) => {
  const event = await findMyEvent(req);
  if (!event) return res.status(404).json({ message: 'Event not found' });

  const tickets = await TicketCategory.find({ event: event._id });
  const registrations = await Registration.find({ event: event._id }).select('createdAt');

  // Count registrations per day for the chart: { '2027-01-05': 3, ... }
  const perDay = {};
  for (const r of registrations) {
    const day = r.createdAt.toISOString().slice(0, 10);
    perDay[day] = (perDay[day] || 0) + 1;
  }

  const totalSeats = tickets.reduce((sum, t) => sum + t.quantity, 0);
  const seatLimit = event.maxRegistrations > 0 ? Math.min(event.maxRegistrations, totalSeats) : totalSeats;

  res.json({
    total: registrations.length,
    seatsRemaining: Math.max(seatLimit - registrations.length, 0),
    perTicket: tickets.map((t) => ({ name: t.name, sold: t.sold, quantity: t.quantity })),
    perDay: Object.entries(perDay).sort().map(([date, count]) => ({ date, count })),
  });
});

// GET /api/events/:id/registrations/export  -> CSV file
router.get('/export', async (req, res) => {
  const event = await findMyEvent(req);
  if (!event) return res.status(404).json({ message: 'Event not found' });

  const registrations = await Registration.find(buildFilter(event._id, req.query)).sort({ createdAt: 1 });

  // Put a value in quotes so commas / quotes inside it don't break the CSV
  const cell = (value) => {
    const text = Array.isArray(value) ? value.join('; ') : String(value ?? '');
    return '"' + text.replace(/"/g, '""') + '"';
  };

  const headers = ['Registration ID', 'Ticket', 'Registered At', ...event.formFields.map((f) => f.label)];
  const rows = registrations.map((r) => [
    r.registrationId,
    r.ticketName,
    r.createdAt.toISOString(),
    ...event.formFields.map((f) => r.answers[f.key]),
  ]);

  const csv = [headers, ...rows].map((row) => row.map(cell).join(',')).join('\n');

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="${event.slug}-participants.csv"`);
  res.send(csv);
});

// GET /api/events/:id/registrations/:regId  -> one participant's full details
router.get('/:regId', async (req, res) => {
  const event = await findMyEvent(req);
  if (!event) return res.status(404).json({ message: 'Event not found' });

  const registration = await Registration.findOne({ _id: req.params.regId, event: event._id });
  if (!registration) return res.status(404).json({ message: 'Participant not found' });

  res.json({ registration, formFields: event.formFields });
});

module.exports = router;
