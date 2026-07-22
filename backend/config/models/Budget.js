const mongoose = require('mongoose');

const BudgetSchema = new mongoose.Schema({
  event: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: true
  },
  category: {
    type: String,
    enum: ['Venue', 'Catering', 'Decoration', 'Photography', 'Entertainment', 'Miscellaneous'],
    required: true
  },
  description: {
    type: String,
    required: true,
    trim: true
  },
  estimatedCost: {
    type: Number,
    required: true,
    min: 0
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Budget', BudgetSchema);
