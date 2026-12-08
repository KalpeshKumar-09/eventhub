const jwt = require('jsonwebtoken');
const Organization = require('../models/Organization');

// Create a login token that is valid for 7 days.
function createToken(orgId) {
  return jwt.sign({ id: orgId }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

// Protects organizer routes.
// The frontend sends:  Authorization: Bearer <token>
// If the token is valid, the logged-in organization is saved in req.org
async function protect(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.replace('Bearer ', '');

  if (!token) {
    return res.status(401).json({ message: 'Please log in' });
  }

  try {
    const data = jwt.verify(token, process.env.JWT_SECRET);
    if (data.role === 'admin') {
      return res.status(403).json({ message: 'Admins cannot use organizer pages' });
    }
    const org = await Organization.findById(data.id);

    if (!org) {
      return res.status(401).json({ message: 'Account not found' });
    }
    if (!org.isActive) {
      return res.status(403).json({ message: 'Your account has been deactivated' });
    }

    req.org = org;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Session expired, please log in again' });
  }
}

module.exports = { createToken, protect };
