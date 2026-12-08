const router = require('express').Router();
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const { requireOrg } = require('../middleware/auth');

// GET /api/dashboard -> numbers and lists for the org home page
router.get('/', requireOrg, async (req, res) => {
  const orgId = req.org._id;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [events, totalRegistrations, recentRegistrations] = await Promise.all([
    Event.find({ organization: orgId })
      .select('name slug date startTime status registrationCount banner registrationsClosed')
      .sort({ date: 1 }),
    Registration.countDocuments({ organization: orgId }),
    Registration.find({ organization: orgId })
      .sort({ createdAt: -1 })
      .limit(8)
      .select('registrationId name email ticketName createdAt event')
      .populate('event', 'name'),
  ]);

  const upcoming = events.filter((e) => e.date >= today && e.status !== 'cancelled');
  const past = events.filter((e) => e.date < today).reverse();

  res.json({
    stats: {
      totalEvents: events.length,
      activeEvents: upcoming.filter((e) => e.status === 'published').length,
      totalRegistrations,
    },
    upcoming,
    past: past.slice(0, 10),
    recentRegistrations,
  });
});

module.exports = router;
