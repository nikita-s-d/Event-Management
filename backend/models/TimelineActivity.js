const mongoose = require('mongoose');

const TimelineActivitySchema = new mongoose.Schema({
  event: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  startTime: {
    type: String, // String representation of start, e.g. "09:00 AM" or ISO Date/Time
    required: true
  },
  endTime: {
    type: String, // String representation of end, e.g. "11:00 AM" or ISO Date/Time
    required: true
  },
  responsiblePerson: {
    type: String,
    required: true,
    trim: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('TimelineActivity', TimelineActivitySchema);
