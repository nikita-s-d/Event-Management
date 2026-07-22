const Proposal = require('../models/Proposal');
const Event = require('../models/Event');
const Notification = require('../models/Notification');
const { sendToUser } = require('../socket/socketHandler');

// @desc    Create a new proposal
// @route   POST /api/proposals
const createProposal = async (req, res) => {
  try {
    const { event, themeName, themeDescription, decorationPlan, cateringPlan, photographyPlan, entertainmentPlan, status } = req.body;

    const eventObj = await Event.findById(event);
    if (!eventObj) {
      return res.status(404).json({ message: 'Event not found' });
    }

    const proposal = await Proposal.create({
      event,
      themeName,
      themeDescription,
      decorationPlan,
      cateringPlan,
      photographyPlan,
      entertainmentPlan,
      status: status || 'Draft'
    });

    res.status(201).json(proposal);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all proposals
// @route   GET /api/proposals
const getProposals = async (req, res) => {
  try {
    let query = {};
    if (req.user.role === 'Client') {
      const clientEvents = await Event.find({ client: req.user._id });
      query.event = { $in: clientEvents.map(e => e._id) };
    }

    const proposals = await Proposal.find(query)
      .populate({
        path: 'event',
        populate: [
          { path: 'client', select: 'name email phone' },
          { path: 'manager', select: 'name email phone' }
        ]
      })
      .sort({ createdAt: -1 });

    res.json(proposals);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get proposals for a specific event
// @route   GET /api/proposals/event/:eventId
const getProposalsByEvent = async (req, res) => {
  try {
    const proposals = await Proposal.find({ event: req.params.eventId })
      .populate({
        path: 'event',
        populate: [
          { path: 'client', select: 'name email phone' },
          { path: 'manager', select: 'name email phone' }
        ]
      });
    res.json(proposals);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get proposal by ID
// @route   GET /api/proposals/:id
const getProposalById = async (req, res) => {
  try {
    const proposal = await Proposal.findById(req.params.id)
      .populate({
        path: 'event',
        populate: [
          { path: 'client', select: 'name email phone' },
          { path: 'manager', select: 'name email phone' }
        ]
      });

    if (!proposal) {
      return res.status(404).json({ message: 'Proposal not found' });
    }

    res.json(proposal);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update a proposal
// @route   PUT /api/proposals/:id
const updateProposal = async (req, res) => {
  try {
    const proposal = await Proposal.findById(req.params.id);
    if (!proposal) {
      return res.status(404).json({ message: 'Proposal not found' });
    }

    const fields = ['themeName', 'themeDescription', 'decorationPlan', 'cateringPlan', 'photographyPlan', 'entertainmentPlan', 'status'];
    fields.forEach(field => {
      if (req.body[field] !== undefined) {
        proposal[field] = req.body[field];
      }
    });

    const updatedProposal = await proposal.save();
    res.json(updatedProposal);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Send Proposal to Client
// @route   PATCH /api/proposals/:id/send
const sendProposalToClient = async (req, res) => {
  try {
    const proposal = await Proposal.findById(req.params.id).populate('event');
    if (!proposal) {
      return res.status(404).json({ message: 'Proposal not found' });
    }

    proposal.status = 'Sent';
    const updatedProposal = await proposal.save();

    // Notify Client
    const notif = await Notification.create({
      user: proposal.event.client,
      type: 'New Event',
      title: 'New Event Proposal Received',
      message: `A new theme proposal "${proposal.themeName}" has been sent for your event.`
    });

    sendToUser(req.io, proposal.event.client, 'notification', notif);
    sendToUser(req.io, proposal.event.client, 'proposalUpdate', updatedProposal);

    res.json(updatedProposal);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Client Actions: Approve/Reject/Request Changes
// @route   PATCH /api/proposals/:id/client-action
const clientProposalAction = async (req, res) => {
  try {
    const { action } = req.body; // 'Approve', 'Request Changes', 'Reject'
    const proposal = await Proposal.findById(req.params.id).populate('event');

    if (!proposal) {
      return res.status(404).json({ message: 'Proposal not found' });
    }

    let status = 'Draft';
    let title = '';
    let message = '';
    let notifType = 'Proposal Approval';

    if (action === 'Approve') {
      status = 'Approved';
      title = 'Proposal Approved';
      message = `The client approved the proposal "${proposal.themeName}" for event "${proposal.event.name}".`;
      
      // Auto-update event status to Approved/Planning if approved
      await Event.findByIdAndUpdate(proposal.event._id, { status: 'Approved' });
    } else if (action === 'Request Changes') {
      status = 'Revision Requested';
      title = 'Revision Requested on Proposal';
      message = `The client requested changes on proposal "${proposal.themeName}" for event "${proposal.event.name}".`;
      notifType = 'Proposal Rejection';
    } else if (action === 'Reject') {
      status = 'Rejected';
      title = 'Proposal Rejected';
      message = `The client rejected the proposal "${proposal.themeName}" for event "${proposal.event.name}".`;
      notifType = 'Proposal Rejection';
    } else {
      return res.status(400).json({ message: 'Invalid action' });
    }

    proposal.status = status;
    const updatedProposal = await proposal.save();

    // Notify Manager/Admin
    if (proposal.event.manager) {
      const notif = await Notification.create({
        user: proposal.event.manager,
        type: notifType,
        title,
        message
      });
      sendToUser(req.io, proposal.event.manager, 'notification', notif);
      sendToUser(req.io, proposal.event.manager, 'proposalUpdate', updatedProposal);
    }

    res.json(updatedProposal);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete a proposal
// @route   DELETE /api/proposals/:id
const deleteProposal = async (req, res) => {
  try {
    const proposal = await Proposal.findById(req.params.id);
    if (!proposal) {
      return res.status(404).json({ message: 'Proposal not found' });
    }
    await Proposal.findByIdAndDelete(req.params.id);
    res.json({ message: 'Proposal deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  createProposal,
  getProposals,
  getProposalsByEvent,
  getProposalById,
  updateProposal,
  sendProposalToClient,
  clientProposalAction,
  deleteProposal
};
