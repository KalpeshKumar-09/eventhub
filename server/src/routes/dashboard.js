const express = require('express');
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const { protect } = require('../middleware/auth');

const router = express.Router();

// GET /api/dashboard  -> numbers and lists for the organization home page
router.get('/', protect, async (req, res) => {
  const orgId = req.org._id;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const events = await Event.find({ organization: orgId }).sort({ date: 1 });
  const totalRegistrations = await Registration.countDocuments({ organization: orgId });
  const recentRegistrations = await Registration.find({ organization: orgId })
    .sort({ createdAt: -1 })
    .limit(8)
    .populate('event', 'name');

  const upcomingEvents = events.filter((e) => e.date >= today && e.status !== 'cancelled');
  const pastEvents = events.filter((e) => e.date < today);
  const activeEvents = upcomingEvents.filter((e) => e.status === 'published');

  res.json({
    stats: {
      totalEvents: events.length,
      activeEvents: activeEvents.length,
      totalRegistrations,
    },
    upcomingEvents,
    pastEvents,
    recentRegistrations,
  });
});

module.exports = router;
