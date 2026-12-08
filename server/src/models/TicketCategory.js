const mongoose = require('mongoose');

// Free ticket types for an event (General, Student, VIP...).
// `sold` is increased atomically so seats can never be oversold.
const ticketCategorySchema = new mongoose.Schema(
  {
    event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    quantity: { type: Number, required: true, min: 1 },
    sold: { type: Number, default: 0 },
  },
  { timestamps: true }
);

ticketCategorySchema.virtual('remaining').get(function () {
  return Math.max(this.quantity - this.sold, 0);
});
ticketCategorySchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('TicketCategory', ticketCategorySchema);
