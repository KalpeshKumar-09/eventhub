const Event = require('../models/Event');

function slugify(text) {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s-]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60) || 'event';
}

// "TechFest 2027" -> "techfest-2027", or "techfest-2027-2" if taken.
async function uniqueSlug(text, ignoreId) {
  const base = slugify(text);
  let slug = base;
  let n = 2;
  while (await Event.exists({ slug, _id: { $ne: ignoreId } })) {
    slug = `${base}-${n++}`;
  }
  return slug;
}

module.exports = { slugify, uniqueSlug };
