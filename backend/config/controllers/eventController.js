const Event = require('../models/Event');
const Notification = require('../models/Notification');
const VendorAssignment = require('../models/VendorAssignment');
const { sendToUser, broadcast } = require('../socket/socketHandler');

// @desc    Create a new event
// @route   POST /api/events
const createEvent = async (req, res) => {
  try {
    const { name, type, date, time, venue, city, expectedGuests, budget, description, status } = req.body;

    let clientId = req.user._id;
    // Admin or manager can create an event and specify the client
    if ((req.user.role === 'Admin' || req.user.role === 'Event Manager') && req.body.client) {
      clientId = req.body.client;
    }

    const event = await Event.create({
      name,
      type,
      date,
      time,
      venue,
      city,
      expectedGuests,
      budget,
      description,
      client: clientId,
      manager: req.user.role === 'Event Manager' ? req.user._id : undefined,
      status: status || 'Draft'
    });

    // Save notification for new event request (if client created it)
    if (req.user.role === 'Client') {
      const notif = await Notification.create({
        user: clientId,
        type: 'New Event',
        title: 'New Event Submitted',
        message: `Your event request "${name}" has been successfully submitted.`
      });
      sendToUser(req.io, clientId, 'notification', notif);
      
      // Also notify managers/admins
      broadcast(req.io, 'dashboardUpdate', { event: 'create', data: event });
    }

    res.status(201).json(event);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all events (filtered by role)
// @route   GET /api/events
const getEvents = async (req, res) => {
  try {
    let query = {};

    if (req.user.role === 'Client') {
      query.client = req.user._id;
    } else if (req.user.role === 'Vendor') {
      // Find events where vendor is assigned
      const assignments = await VendorAssignment.find({ vendor: req.user._id });
      const eventIds = assignments.map(a => a.event);
      query._id = { $in: eventIds };
    } else if (req.user.role === 'Event Manager') {
      // Show events they manage or unassigned events
      query.$or = [{ manager: req.user._id }, { manager: { $exists: false } }, { manager: null }];
    }

    const events = await Event.find(query)
      .populate('client', 'name email phone')
      .populate('manager', 'name email phone')
      .sort({ createdAt: -1 });

    res.json(events);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get event by ID
// @route   GET /api/events/:id
const getEventById = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id)
      .populate('client', 'name email phone')
      .populate('manager', 'name email phone');

    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Authorization checks
    if (req.user.role === 'Client' && String(event.client._id) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Not authorized to view this event' });
    }

    res.json(event);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update event details
// @route   PUT /api/events/:id
const updateEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Update fields
    const fields = ['name', 'type', 'date', 'time', 'venue', 'city', 'expectedGuests', 'budget', 'description', 'manager', 'status'];
    fields.forEach(field => {
      if (req.body[field] !== undefined) {
        event[field] = req.body[field];
      }
    });

    const updatedEvent = await event.save();
    
    // Broadcast dashboard updates
    broadcast(req.io, 'dashboardUpdate', { event: 'update', data: updatedEvent });

    res.json(updatedEvent);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update Event Status
// @route   PATCH /api/events/:id/status
const updateEventStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!status) {
      return res.status(400).json({ message: 'Status is required' });
    }

    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    event.status = status;
    const updatedEvent = await event.save();

    // Create Notification for the client
    const notif = await Notification.create({
      user: event.client,
      type: 'New Event', // mapping to notification types
      title: 'Event Status Updated',
      message: `Your event "${event.name}" status has been updated to "${status}".`
    });

    sendToUser(req.io, event.client, 'notification', notif);
    
    // Notify managers or admin
    if (event.manager) {
      const managerNotif = await Notification.create({
        user: event.manager,
        type: 'New Event',
        title: 'Event Status Changed',
        message: `Event "${event.name}" status was updated to "${status}".`
      });
      sendToUser(req.io, event.manager, 'notification', managerNotif);
    }

    // Broadcast update for other listening screens
    broadcast(req.io, 'eventStatusChanged', { eventId: event._id, status });
    broadcast(req.io, 'dashboardUpdate', { event: 'status', data: updatedEvent });

    res.json(updatedEvent);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete event
// @route   DELETE /api/events/:id
const deleteEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }
    await Event.findByIdAndDelete(req.params.id);
    
    // Broadcast update
    broadcast(req.io, 'dashboardUpdate', { event: 'delete', id: req.params.id });

    res.json({ message: 'Event deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  createEvent,
  getEvents,
  getEventById,
  updateEvent,
  updateEventStatus,
  deleteEvent
};
