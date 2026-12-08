const Event = require('../models/Event');

// Loads :id only if it belongs to the logged-in organization.
// Another org's event gets 404, as if it did not exist.
// This is the server-side access control between organizations.
async function loadOwnedEvent(req, res, next) {
  const event = await Event.findOne({ _id: req.params.id, organization: req.org._id });
  if (!event) return res.status(404).json({ message: 'Event not found' });
  req.event = event;
  next();
}

module.exports = loadOwnedEvent;
