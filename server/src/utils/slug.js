const Event = require('../models/Event');

// "TechFest 2027!" -> "techfest-2027"
function makeSlug(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9 ]/g, '') // remove special characters
    .replace(/\s+/g, '-');      // spaces -> dashes
}

// If "techfest-2027" is already used, try "techfest-2027-2", "-3", ...
async function getUniqueSlug(name) {
  const base = makeSlug(name) || 'event';
  let slug = base;
  let count = 2;

  while (await Event.findOne({ slug })) {
    slug = base + '-' + count;
    count++;
  }
  return slug;
}

module.exports = { getUniqueSlug };
