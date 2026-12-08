const { isBlank, isTime, isEmail, isPhone, ValidationError } = require('./validate');

const SECTION_TYPES = ['about', 'schedule', 'speakers', 'sponsors', 'venue', 'faqs', 'contact', 'gallery'];
const FIELD_TYPES = ['text', 'textarea', 'email', 'phone', 'number', 'select', 'radio', 'checkbox', 'date'];
const HEX_RE = /^#[0-9a-fA-F]{6}$/;

// Only these keys can be set from the "event details" form.
const DETAIL_KEYS = [
  'name', 'description', 'category', 'date', 'startTime', 'endTime', 'mode', 'venue',
  'organizerName', 'contactEmail', 'contactPhone', 'banner', 'logo', 'images', 'videoUrl',
  'maxRegistrations', 'registrationStart', 'registrationEnd',
];

function pick(obj, keys) {
  const out = {};
  for (const k of keys) if (obj[k] !== undefined) out[k] = obj[k];
  return out;
}

// Validates basic event details. `partial` = update (only check sent keys).
function validateDetails(body, partial = false) {
  const d = pick(body, DETAIL_KEYS);
  const errors = {};
  const need = (k) => !partial || d[k] !== undefined;

  if (need('name') && isBlank(d.name)) errors.name = 'Event name is required';
  if (need('date') && (isBlank(d.date) || isNaN(new Date(d.date)))) errors.date = 'A valid date is required';
  if (need('startTime') && !isTime(d.startTime)) errors.startTime = 'Start time is required';
  if (need('endTime') && !isTime(d.endTime)) errors.endTime = 'End time is required';
  if (d.startTime && d.endTime && isTime(d.startTime) && isTime(d.endTime) && d.endTime <= d.startTime) {
    errors.endTime = 'End time must be after start time';
  }
  if (d.mode !== undefined && !['online', 'offline'].includes(d.mode)) errors.mode = 'Invalid mode';
  if (!isBlank(d.contactEmail) && !isEmail(d.contactEmail)) errors.contactEmail = 'Invalid email';
  if (!isBlank(d.contactPhone) && !isPhone(d.contactPhone)) errors.contactPhone = 'Invalid phone';
  if (d.maxRegistrations !== undefined) {
    d.maxRegistrations = Number(d.maxRegistrations) || 0;
    if (d.maxRegistrations < 0) errors.maxRegistrations = 'Cannot be negative';
  }
  for (const k of ['registrationStart', 'registrationEnd']) {
    if (d[k] === '' || d[k] === null) d[k] = null;
    else if (d[k] !== undefined && isNaN(new Date(d[k]))) errors[k] = 'Invalid date';
  }
  if (d.registrationStart && d.registrationEnd && new Date(d.registrationEnd) <= new Date(d.registrationStart)) {
    errors.registrationEnd = 'Registration end must be after start';
  }
  if (Object.keys(errors).length) throw new ValidationError(errors);
  return d;
}

// Validates the landing page builder payload.
function validateLanding(landing = {}) {
  const errors = {};
  const theme = landing.theme || {};
  for (const k of ['primary', 'background', 'text']) {
    if (theme[k] && !HEX_RE.test(theme[k])) errors[`theme.${k}`] = 'Colors must be hex like #4f46e5';
  }
  if (landing.template && !['classic', 'modern'].includes(landing.template)) errors.template = 'Unknown template';
  const sections = Array.isArray(landing.sections) ? landing.sections : [];
  sections.forEach((s, i) => {
    if (!s.id || !SECTION_TYPES.includes(s.type)) errors[`sections.${i}`] = 'Invalid section';
  });
  if (Object.keys(errors).length) throw new ValidationError(errors);
  return {
    template: landing.template || 'classic',
    heading: String(landing.heading || ''),
    subheading: String(landing.subheading || ''),
    highlights: (landing.highlights || []).map(String).filter((h) => h.trim()),
    theme: {
      primary: theme.primary || '#4f46e5',
      background: theme.background || '#ffffff',
      text: theme.text || '#111827',
      font: String(theme.font || 'Inter'),
    },
    sections: sections.map((s) => ({
      id: String(s.id),
      type: s.type,
      title: String(s.title || ''),
      visible: s.visible !== false,
      data: s.data && typeof s.data === 'object' ? s.data : {},
    })),
  };
}

// Validates the form builder payload. Name/email/phone must stay.
function validateFormFields(fields) {
  if (!Array.isArray(fields)) throw new ValidationError({ formFields: 'Fields must be a list' });
  const errors = {};
  const keys = new Set();
  const clean = fields.map((f, i) => {
    if (isBlank(f.label)) errors[`field.${i}`] = `Field ${i + 1} needs a label`;
    if (!FIELD_TYPES.includes(f.type)) errors[`field.${i}`] = `Field ${i + 1} has an invalid type`;
    if (!f.key || keys.has(f.key)) errors[`field.${i}`] = `Field ${i + 1} has a duplicate key`;
    keys.add(f.key);
    const options = (f.options || []).map((o) => String(o).trim()).filter(Boolean);
    if (['select', 'radio', 'checkbox'].includes(f.type) && options.length === 0) {
      errors[`field.${i}`] = `"${f.label}" needs at least one option`;
    }
    const num = (v) => (v === '' || v === null || v === undefined || isNaN(Number(v)) ? undefined : Number(v));
    return {
      key: String(f.key),
      label: String(f.label || '').trim(),
      type: f.type,
      required: !!f.required,
      options,
      placeholder: String(f.placeholder || ''),
      system: ['name', 'email', 'phone'].includes(f.key),
      min: num(f.min),
      max: num(f.max),
    };
  });
  for (const k of ['name', 'email']) {
    if (!keys.has(k)) errors[k] = `The ${k} field cannot be removed`;
  }
  if (Object.keys(errors).length) throw new ValidationError(errors);
  // Name and email are always required (used for confirmation emails).
  return clean.map((f) => (f.key === 'name' || f.key === 'email' ? { ...f, required: true } : f));
}

module.exports = { validateDetails, validateLanding, validateFormFields };
