const { isEmail, isPhone } = require('./validate');

// Server-side check of a registration form (same rules as the frontend).
// Returns an object of errors: { fieldKey: 'message' }
function validateAnswers(fields, answers) {
  const errors = {};

  for (const field of fields) {
    const value = answers[field.key];
    const empty = value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0);

    if (empty) {
      if (field.required) errors[field.key] = `${field.label} is required`;
      continue;
    }

    if (field.type === 'email' && !isEmail(value)) errors[field.key] = 'Enter a valid email';
    if (field.type === 'phone' && !isPhone(value)) errors[field.key] = 'Enter a valid phone number';

    if (field.type === 'number') {
      const num = Number(value);
      if (isNaN(num)) errors[field.key] = 'Enter a number';
      else if (field.min != null && num < field.min) errors[field.key] = `Must be at least ${field.min}`;
      else if (field.max != null && num > field.max) errors[field.key] = `Must be at most ${field.max}`;
    }

    if (field.type === 'text' || field.type === 'textarea') {
      if (field.min != null && String(value).length < field.min) errors[field.key] = `At least ${field.min} characters`;
      if (field.max != null && String(value).length > field.max) errors[field.key] = `At most ${field.max} characters`;
    }

    // Dropdown / radio / checkbox answers must be one of the options
    if (field.type === 'select' || field.type === 'radio') {
      if (!field.options.includes(value)) errors[field.key] = 'Choose a valid option';
    }
    if (field.type === 'checkbox') {
      const values = Array.isArray(value) ? value : [value];
      if (values.some((v) => !field.options.includes(v))) errors[field.key] = 'Choose valid options';
    }
  }

  return errors;
}

module.exports = validateAnswers;
