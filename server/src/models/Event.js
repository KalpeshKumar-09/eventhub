const mongoose = require('mongoose');
const { Schema } = mongoose;

// One field of the dynamic registration form.
const formFieldSchema = new Schema(
  {
    key: { type: String, required: true }, // stable id used to store answers
    label: { type: String, required: true },
    type: {
      type: String,
      enum: ['text', 'textarea', 'email', 'phone', 'number', 'select', 'radio', 'checkbox', 'date'],
      required: true,
    },
    required: { type: Boolean, default: false },
    options: [String], // for select / radio / checkbox
    placeholder: String,
    system: { type: Boolean, default: false }, // name/email/phone: cannot be removed
    min: Number, // min length (text) or min value (number)
    max: Number,
  },
  { _id: false }
);

// One block of the landing page (About, Schedule, Speakers, ...).
// `data` differs per section type, so it is stored as a flexible object.
const sectionSchema = new Schema(
  {
    id: { type: String, required: true },
    type: {
      type: String,
      enum: ['about', 'schedule', 'speakers', 'sponsors', 'venue', 'faqs', 'contact', 'gallery'],
      required: true,
    },
    title: String,
    visible: { type: Boolean, default: true },
    data: { type: Schema.Types.Mixed, default: {} },
  },
  { _id: false }
);

const eventSchema = new Schema(
  {
    organization: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true }, // public URL: /event/:slug
    description: { type: String, default: '' },
    category: { type: String, default: 'Other' },
    date: { type: Date, required: true },
    startTime: { type: String, required: true }, // "HH:mm"
    endTime: { type: String, required: true },
    mode: { type: String, enum: ['offline', 'online'], default: 'offline' },
    venue: { type: String, default: '' }, // address, or meeting link if online
    organizerName: String,
    contactEmail: String,
    contactPhone: String,

    banner: { type: String, default: '' },
    logo: { type: String, default: '' },
    images: [String],
    videoUrl: String,

    // draft -> published <-> unpublished. cancelled = event called off.
    status: { type: String, enum: ['draft', 'published', 'cancelled'], default: 'draft' },
    registrationsClosed: { type: Boolean, default: false }, // manual close by organizer
    takenDown: { type: Boolean, default: false }, // by platform admin

    maxRegistrations: { type: Number, default: 0 }, // 0 = no event-wide limit
    registrationCount: { type: Number, default: 0 }, // kept in sync atomically
    registrationStart: Date,
    registrationEnd: Date,

    landing: {
      template: { type: String, enum: ['classic', 'modern'], default: 'classic' },
      heading: String,
      subheading: String,
      highlights: [String],
      theme: {
        primary: { type: String, default: '#4f46e5' },
        background: { type: String, default: '#ffffff' },
        text: { type: String, default: '#111827' },
        font: { type: String, default: 'Inter' },
      },
      sections: [sectionSchema],
    },

    formFields: [formFieldSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Event', eventSchema);
