// Starting content for a new event, so the organizer is never
// looking at an empty builder.
const crypto = require('crypto');
const newId = () => crypto.randomBytes(4).toString('hex');

function defaultSections(event) {
  return [
    { id: newId(), type: 'about', title: 'About the Event', data: { text: event.description || '' } },
    { id: newId(), type: 'schedule', title: 'Event Schedule', data: { items: [] } },
    { id: newId(), type: 'speakers', title: 'Speakers & Guests', data: { items: [] } },
    { id: newId(), type: 'venue', title: 'Venue Details', data: { text: event.venue || '', mapUrl: '' } },
    { id: newId(), type: 'faqs', title: 'FAQs', data: { items: [] } },
    { id: newId(), type: 'contact', title: 'Contact Us', data: { email: event.contactEmail || '', phone: event.contactPhone || '' } },
  ];
}

function defaultFormFields() {
  return [
    { key: 'name', label: 'Full Name', type: 'text', required: true, system: true },
    { key: 'email', label: 'Email', type: 'email', required: true, system: true },
    { key: 'phone', label: 'Phone', type: 'phone', required: true, system: true },
  ];
}

module.exports = { newId, defaultSections, defaultFormFields };
