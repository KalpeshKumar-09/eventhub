// Simple checks used by the routes.
function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value || '');
}

function isPhone(value) {
  return /^\+?[0-9\s-]{7,15}$/.test(value || '');
}

function isEmpty(value) {
  return value === undefined || value === null || String(value).trim() === '';
}

module.exports = { isEmail, isPhone, isEmpty };
