// Creates a demo organization with one published event, tickets and a few registrations.
// Run: npm run seed
require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Organization = require('./models/Organization');
const Event = require('./models/Event');
const TicketCategory = require('./models/TicketCategory');
const Registration = require('./models/Registration');
const { defaultSections, defaultFormFields } = require('./utils/defaults');

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);

  // Remove old demo data so the script can be run again
  const old = await Organization.findOne({ email: 'demo@eventhub.com' });
  if (old) {
    const events = await Event.find({ organization: old._id });
    for (const e of events) {
      await Registration.deleteMany({ event: e._id });
      await TicketCategory.deleteMany({ event: e._id });
    }
    await Event.deleteMany({ organization: old._id });
    await old.deleteOne();
  }

  const org = await Organization.create({
    name: 'Demo Tech Club',
    email: 'demo@eventhub.com',
    phone: '9876543210',
    description: 'Student tech community running hackathons and meetups.',
    passwordHash: await bcrypt.hash('Demo@1234', 10),
  });

  const event = new Event({
    organization: org._id,
    name: 'TechFest 2027',
    slug: 'techfest-2027',
    description: 'A full day of talks, workshops and a hackathon for students and developers.',
    category: 'Conference',
    date: new Date('2027-02-20'),
    startTime: '09:30',
    endTime: '18:00',
    mode: 'offline',
    venue: 'Main Auditorium, Pune',
    organizerName: org.name,
    contactEmail: org.email,
    contactPhone: org.phone,
    status: 'published',
    maxRegistrations: 300,
  });
  const sections = defaultSections(event);
  sections[1].data.items = [
    { time: '09:30 AM', title: 'Registration & breakfast' },
    { time: '10:30 AM', title: 'Keynote: The future of AI' },
    { time: '02:00 PM', title: 'Hackathon kickoff' },
  ];
  sections[2].data.items = [
    { name: 'Asha Rao', role: 'ML Engineer' },
    { name: 'Vikram Shah', role: 'Founder, CloudNine' },
  ];
  sections[4].data.items = [{ question: 'Is it free?', answer: 'Yes, registration is free.' }];
  event.landing = {
    template: 'classic',
    heading: 'TechFest 2027',
    subheading: 'Learn, build and connect',
    highlights: ['10+ speakers', '24h hackathon', 'Free entry'],
    sections,
  };
  event.formFields = [
    ...defaultFormFields(),
    { key: 'college', label: 'College / University', type: 'text', required: true },
    { key: 'year', label: 'Year of Study', type: 'select', options: ['1st Year', '2nd Year', '3rd Year', '4th Year'] },
    { key: 'gender', label: 'Gender', type: 'radio', options: ['Male', 'Female', 'Other'] },
  ];
  await event.save();

  const general = await TicketCategory.create({ event: event._id, name: 'General', quantity: 200 });
  const student = await TicketCategory.create({ event: event._id, name: 'Student Pass', quantity: 80 });
  await TicketCategory.create({ event: event._id, name: 'VIP', quantity: 20 });

  const people = [
    ['Rahul Sharma', 'rahul@example.com', general],
    ['Priya Patel', 'priya@example.com', student],
    ['Aman Verma', 'aman@example.com', student],
  ];
  for (let i = 0; i < people.length; i++) {
    const [name, email, ticket] = people[i];
    await Registration.create({
      registrationId: 'EVT-DEMO000' + (i + 1),
      event: event._id,
      organization: org._id,
      ticketCategory: ticket._id,
      ticketName: ticket.name,
      name,
      email,
      phone: '900000000' + i,
      answers: { name, email, phone: '900000000' + i, college: 'ABC College', year: '3rd Year', gender: 'Male' },
    });
    await TicketCategory.updateOne({ _id: ticket._id }, { $inc: { sold: 1 } });
  }
  await Event.updateOne({ _id: event._id }, { registrationCount: people.length });

  console.log('Demo data created. Login: demo@eventhub.com / Demo@1234');
  console.log('Public page: /event/techfest-2027');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
