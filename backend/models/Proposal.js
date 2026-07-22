const mongoose = require('mongoose');

const ProposalSchema = new mongoose.Schema({
  event: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: true
  },
  themeName: {
    type: String,
    required: true,
    trim: true
  },
  themeDescription: {
    type: String,
    trim: true
  },
  decorationPlan: {
    type: String,
    trim: true
  },
  cateringPlan: {
    type: String,
    trim: true
  },
  photographyPlan: {
    type: String,
    trim: true
  },
  entertainmentPlan: {
    type: String,
    trim: true
  },
  status: {
    type: String,
    enum: ['Draft', 'Sent', 'Approved', 'Revision Requested', 'Rejected'],
    default: 'Draft'
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Proposal', ProposalSchema);
