const express = require('express');
const TicketCategory = require('../models/TicketCategory');
const { protect } = require('../middleware/auth');
const findMyEvent = require('../utils/findMyEvent');

// mergeParams lets us read :id from the parent URL /api/events/:id/tickets
const router = express.Router({ mergeParams: true });
router.use(protect);

function checkTicket(body) {
  if (!body.name || !body.name.trim()) return 'Ticket name is required';
  if (!(Number(body.quantity) >= 1)) return 'Quantity must be at least 1';
  return null;
}

// GET /api/events/:id/tickets
router.get('/', async (req, res) => {
  const event = await findMyEvent(req);
  if (!event) return res.status(404).json({ message: 'Event not found' });

  const tickets = await TicketCategory.find({ event: event._id });
  res.json({ tickets });
});

// POST /api/events/:id/tickets  -> add a ticket category
router.post('/', async (req, res) => {
  const event = await findMyEvent(req);
  if (!event) return res.status(404).json({ message: 'Event not found' });

  const error = checkTicket(req.body);
  if (error) return res.status(400).json({ message: error });

  const ticket = await TicketCategory.create({
    event: event._id,
    name: req.body.name,
    description: req.body.description,
    quantity: Number(req.body.quantity),
  });
  res.status(201).json({ ticket });
});

// PUT /api/events/:id/tickets/:ticketId  -> edit a ticket category
router.put('/:ticketId', async (req, res) => {
  const event = await findMyEvent(req);
  if (!event) return res.status(404).json({ message: 'Event not found' });

  const ticket = await TicketCategory.findOne({ _id: req.params.ticketId, event: event._id });
  if (!ticket) return res.status(404).json({ message: 'Ticket not found' });

  const error = checkTicket(req.body);
  if (error) return res.status(400).json({ message: error });
  if (Number(req.body.quantity) < ticket.sold) {
    return res.status(400).json({ message: `${ticket.sold} seats are already booked, quantity cannot be lower` });
  }

  ticket.name = req.body.name;
  ticket.description = req.body.description;
  ticket.quantity = Number(req.body.quantity);
  await ticket.save();
  res.json({ ticket });
});

// DELETE /api/events/:id/tickets/:ticketId
router.delete('/:ticketId', async (req, res) => {
  const event = await findMyEvent(req);
  if (!event) return res.status(404).json({ message: 'Event not found' });

  const ticket = await TicketCategory.findOne({ _id: req.params.ticketId, event: event._id });
  if (!ticket) return res.status(404).json({ message: 'Ticket not found' });
  if (ticket.sold > 0) {
    return res.status(400).json({ message: 'People already registered with this ticket, it cannot be deleted' });
  }

  await ticket.deleteOne();
  res.json({ message: 'Ticket deleted' });
});

module.exports = router;
