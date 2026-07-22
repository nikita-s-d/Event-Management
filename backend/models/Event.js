const mongoose = require('mongoose');

const EventSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  type: {
    type: String,
    enum: [
      'Weddings',
      'Birthday Parties',
      'Corporate Events',
      'College Functions',
      'Cultural Programs',
      'Product Launches',
      'Conferences',
      'Engagement Functions',
      'Anniversary Celebrations',
      'Private Parties'
    ],
    required: true
  },
  date: {
    type: Date,
    required: true
  },
  time: {
    type: String,
    required: true
  },
  venue: {
    type: String,
    required: true,
    trim: true
  },
  city: {
    type: String,
    required: true,
    trim: true
  },
  expectedGuests: {
    type: Number,
    required: true
  },
  budget: {
    type: Number,
    required: true
  },
  description: {
    type: String,
    trim: true
  },
  client: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  manager: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  status: {
    type: String,
    enum: ['Draft', 'Submitted', 'Approved', 'Planning', 'Ongoing', 'Completed', 'Cancelled'],
    default: 'Draft'
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Event', EventSchema);
