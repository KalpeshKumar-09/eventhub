const mongoose = require('mongoose');
const { Schema } = mongoose;

const registrationSchema = new Schema(
  {
    registrationId: { type: String, required: true, unique: true }, // shown to participant
    event: { type: Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
    organization: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    ticketCategory: { type: Schema.Types.ObjectId, ref: 'TicketCategory', required: true },
    ticketName: String, // copy, so history stays readable if the category is renamed

    // Copied out of `answers` so they can be searched and indexed.
    name: { type: String, required: true },
    email: { type: String, required: true, lowercase: true },
    phone: { type: String, default: '' },

    // Every submitted form field: { [field.key]: value }
    answers: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

registrationSchema.index({ event: 1, createdAt: -1 });

module.exports = mongoose.model('Registration', registrationSchema);
