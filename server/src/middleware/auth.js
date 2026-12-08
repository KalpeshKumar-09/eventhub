const jwt = require('jsonwebtoken');
const Organization = require('../models/Organization');

// Reads "Authorization: Bearer <token>" and loads the organization.
// Every organizer route uses this, so req.org is always the logged-in org.
async function requireOrg(req, res, next) {
  try {
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    if (!token) return res.status(401).json({ message: 'Please log in' });

    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (payload.role !== 'org') return res.status(403).json({ message: 'Forbidden' });

    const org = await Organization.findById(payload.id);
    if (!org) return res.status(401).json({ message: 'Account not found' });
    if (!org.isActive) return res.status(403).json({ message: 'Your account has been deactivated' });

    req.org = org;
    next();
  } catch {
    res.status(401).json({ message: 'Session expired, please log in again' });
  }
}

function requireAdmin(req, res, next) {
  try {
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (payload.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });
    next();
  } catch {
    res.status(401).json({ message: 'Please log in as admin' });
  }
}

function signToken(id, role) {
  return jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

module.exports = { requireOrg, requireAdmin, signToken };
