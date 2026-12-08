// Every new event starts with these landing page sections
// and these registration form fields, so the builders are never empty.

function defaultSections(event) {
  return [
    { id: 'about', type: 'about', title: 'About the Event', data: { text: event.description } },
    { id: 'schedule', type: 'schedule', title: 'Event Schedule', data: { items: [] } },
    { id: 'speakers', type: 'speakers', title: 'Speakers & Guests', data: { items: [] } },
    { id: 'venue', type: 'venue', title: 'Venue Details', data: { text: event.venue } },
    { id: 'faqs', type: 'faqs', title: 'FAQs', data: { items: [] } },
    { id: 'contact', type: 'contact', title: 'Contact Us', data: { email: event.contactEmail, phone: event.contactPhone } },
  ];
}

function defaultFormFields() {
  return [
    { key: 'name', label: 'Full Name', type: 'text', required: true, system: true },
    { key: 'email', label: 'Email', type: 'email', required: true, system: true },
    { key: 'phone', label: 'Phone', type: 'phone', required: true, system: true },
  ];
}

module.exports = { defaultSections, defaultFormFields };
