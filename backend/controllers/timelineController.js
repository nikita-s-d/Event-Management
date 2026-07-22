const TimelineActivity = require('../models/TimelineActivity');
const Event = require('../models/Event');

// @desc    Add a timeline activity
// @route   POST /api/timelines
const addActivity = async (req, res) => {
  try {
    const { event, name, startTime, endTime, responsiblePerson } = req.body;

    const eventObj = await Event.findById(event);
    if (!eventObj) {
      return res.status(404).json({ message: 'Event not found' });
    }

    const activity = await TimelineActivity.create({
      event,
      name,
      startTime,
      endTime,
      responsiblePerson
    });

    res.status(201).json(activity);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all timeline activities for an event
// @route   GET /api/timelines/event/:eventId
const getActivitiesByEvent = async (req, res) => {
  try {
    const activities = await TimelineActivity.find({ event: req.params.eventId }).sort({ startTime: 1 });
    res.json(activities);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update a timeline activity
// @route   PUT /api/timelines/:id
const updateActivity = async (req, res) => {
  try {
    const activity = await TimelineActivity.findById(req.params.id);
    if (!activity) {
      return res.status(404).json({ message: 'Timeline activity not found' });
    }

    activity.name = req.body.name || activity.name;
    activity.startTime = req.body.startTime || activity.startTime;
    activity.endTime = req.body.endTime || activity.endTime;
    activity.responsiblePerson = req.body.responsiblePerson || activity.responsiblePerson;

    const updated = await activity.save();
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete a timeline activity
// @route   DELETE /api/timelines/:id
const deleteActivity = async (req, res) => {
  try {
    const activity = await TimelineActivity.findById(req.params.id);
    if (!activity) {
      return res.status(404).json({ message: 'Timeline activity not found' });
    }

    await TimelineActivity.findByIdAndDelete(req.params.id);
    res.json({ message: 'Timeline activity removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  addActivity,
  getActivitiesByEvent,
  updateActivity,
  deleteActivity
};
