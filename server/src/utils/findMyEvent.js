const Event = require('../models/Event');

// Find an event ONLY if it belongs to the logged-in organization.
// This is how one organization is blocked from another one's events:
// for someone else's event this returns null -> we send 404.
function findMyEvent(req) {
  return Event.findOne({ _id: req.params.id, organization: req.org._id });
}

module.exports = findMyEvent;
