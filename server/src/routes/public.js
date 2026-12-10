const express = require('express');
const crypto = require('crypto');
const Event = require('../models/Event');
const TicketCategory = require('../models/TicketCategory');
const Registration = require('../models/Registration');
const getRegistrationStatus = require('../utils/registrationStatus');
const validateAnswers = require('../utils/validateAnswers');
const sendEmail = require('../utils/sendEmail');

// These routes need NO login: anyone with the link can use them.
const router = express.Router();

// Find a published event by its slug (hidden if taken down by the admin).
function findPublicEvent(slug) {
  return Event.findOne({ slug, status: { $in: ['published', 'cancelled'] }, takenDown: false });
}

// GET /api/public/events/:slug  -> landing page data
router.get('/events/:slug', async (req, res) => {
  const event = await findPublicEvent(req.params.slug);
  if (!event) return res.status(404).json({ message: 'Event not found' });

  const tickets = await TicketCategory.find({ event: event._id });

  res.json({
    event,
    tickets: tickets.map((t) => ({
      _id: t._id,
      name: t.name,
      description: t.description,
      seatsLeft: Math.max(t.quantity - t.sold, 0),
    })),
    status: getRegistrationStatus(event, tickets),
  });
});

// POST /api/public/events/:slug/register  { ticketId, answers }
router.post('/events/:slug/register', async (req, res) => {
  const { ticketId, answers = {} } = req.body;

  // 1. Event must exist and be open
  const event = await findPublicEvent(req.params.slug);
  if (!event) return res.status(404).json({ message: 'Event not found' });

  const tickets = await TicketCategory.find({ event: event._id });
  const status = getRegistrationStatus(event, tickets);
  if (!status.open) return res.status(400).json({ message: status.reason });

  // 2. Validate the form answers on the server
  const errors = validateAnswers(event.formFields, answers);
  if (!ticketId) errors.ticket = 'Please choose a ticket';
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ message: 'Please fix the errors in the form', errors });
  }

  // 3. One registration per email per event
  const email = String(answers.email).toLowerCase().trim();
  const already = await Registration.findOne({ event: event._id, email });
  if (already) {
    return res.status(400).json({ message: 'This email is already registered for this event' });
  }

  // 4. Book a seat in the ticket category.
  // The condition "sold < quantity" and the "+1" happen in ONE database
  // operation, so two people can never take the last seat at the same time.
  const ticket = await TicketCategory.findOneAndUpdate(
    { _id: ticketId, event: event._id, $expr: { $lt: ['$sold', '$quantity'] } },
    { $inc: { sold: 1 } },
    { returnDocument: 'after' }
  );
  if (!ticket) return res.status(400).json({ message: 'Sorry, this ticket is sold out' });

  // 5. Same idea for the event-wide limit (0 = no limit)
  const eventLimitFilter = { _id: event._id };
  if (event.maxRegistrations > 0) {
    eventLimitFilter.$expr = { $lt: ['$registrationCount', '$maxRegistrations'] };
  }
  const updatedEvent = await Event.findOneAndUpdate(eventLimitFilter, { $inc: { registrationCount: 1 } });
  if (!updatedEvent) {
    await TicketCategory.updateOne({ _id: ticket._id }, { $inc: { sold: -1 } }); // give the seat back
    return res.status(400).json({ message: 'Sorry, the event is full' });
  }

  // 6. Save the registration with a unique ID like "EVT-3F9A1C2B"
  const registration = await Registration.create({
    registrationId: 'EVT-' + crypto.randomBytes(4).toString('hex').toUpperCase(),
    event: event._id,
    organization: event.organization,
    ticketCategory: ticket._id,
    ticketName: ticket.name,
    name: answers.name,
    email,
    phone: answers.phone || '',
    answers,
  });

  // 7. Confirmation email (do not fail the registration if email fails)
  const ticketLink = `${process.env.CLIENT_URL}/ticket/${registration.registrationId}`;
  sendEmail(
    email,
    `You're registered for ${event.name}`,
    `<h2>Hi ${registration.name},</h2>
     <p>Your registration for <b>${event.name}</b> is confirmed.</p>
     <p>Registration ID: <b>${registration.registrationId}</b><br/>Ticket: ${ticket.name}</p>
     <p>Date: ${event.date.toDateString()}, ${event.startTime} - ${event.endTime}<br/>
     ${event.mode === 'online' ? 'Online event' : 'Venue: ' + event.venue}</p>
     <p><a href="${ticketLink}">View / download your ticket</a></p>`
  ).catch((err) => console.error('Email failed:', err.message));

  res.status(201).json({ registrationId: registration.registrationId });
});

// GET /api/public/tickets/:registrationId  -> confirmation page / ticket
router.get('/tickets/:registrationId', async (req, res) => {
  const registration = await Registration.findOne({ registrationId: req.params.registrationId })
    .populate('event', 'name slug date startTime endTime mode venue banner landing.theme organizerName');
  if (!registration) return res.status(404).json({ message: 'Ticket not found' });

  res.json({
    registration: {
      registrationId: registration.registrationId,
      name: registration.name,
      email: registration.email,
      ticketName: registration.ticketName,
      createdAt: registration.createdAt,
      event: registration.event,
    },
  });
});

module.exports = router;
