// Small validation helpers shared by routes.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[0-9\s-]{7,15}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

const isEmail = (v) => EMAIL_RE.test(String(v || '').trim());
const isPhone = (v) => PHONE_RE.test(String(v || '').trim());
const isTime = (v) => TIME_RE.test(String(v || ''));
const isBlank = (v) => v === undefined || v === null || String(v).trim() === '';

// Throw this from a route to send a 400 with a list of field errors.
class ValidationError extends Error {
  constructor(errors) {
    super(Object.values(errors)[0] || 'Invalid input');
    this.status = 400;
    this.errors = errors;
  }
}

module.exports = { isEmail, isPhone, isTime, isBlank, ValidationError, EMAIL_RE, PHONE_RE };
