const Task = require('../models/Task');
const Event = require('../models/Event');
const Notification = require('../models/Notification');
const { sendToUser, broadcast } = require('../socket/socketHandler');

// @desc    Create a task
// @route   POST /api/tasks
const createTask = async (req, res) => {
  try {
    const { event, name, description, assignedTo, priority, deadline } = req.body;

    const eventObj = await Event.findById(event);
    if (!eventObj) {
      return res.status(404).json({ message: 'Event not found' });
    }

    const task = await Task.create({
      event,
      name,
      description,
      assignedTo,
      priority,
      deadline
    });

    // Notify assignee
    const notif = await Notification.create({
      user: assignedTo,
      type: 'Task Assignment',
      title: 'New Task Assigned',
      message: `You have been assigned the task "${name}" for event "${eventObj.name}".`
    });
    sendToUser(req.io, assignedTo, 'notification', notif);
    
    // Broadcast socket update for the event's kanban
    broadcast(req.io, 'taskUpdate', { eventId: event });

    res.status(201).json(task);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all tasks for an event
// @route   GET /api/tasks/event/:eventId
const getTasksByEvent = async (req, res) => {
  try {
    const tasks = await Task.find({ event: req.params.eventId })
      .populate('assignedTo', 'name email phone role profileImage');
    res.json(tasks);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get tasks assigned to logged-in user
// @route   GET /api/tasks/my-tasks
const getMyTasks = async (req, res) => {
  try {
    const tasks = await Task.find({ assignedTo: req.user._id })
      .populate('event', 'name date status')
      .sort({ deadline: 1 });
    res.json(tasks);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update a task details
// @route   PUT /api/tasks/:id
const updateTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const fields = ['name', 'description', 'assignedTo', 'priority', 'deadline', 'status'];
    const prevAssigned = task.assignedTo;

    fields.forEach(field => {
      if (req.body[field] !== undefined) {
        task[field] = req.body[field];
      }
    });

    const updated = await task.save();

    // If assignee changed, notify new assignee
    if (req.body.assignedTo && String(prevAssigned) !== String(req.body.assignedTo)) {
      const eventObj = await Event.findById(task.event);
      const notif = await Notification.create({
        user: req.body.assignedTo,
        type: 'Task Assignment',
        title: 'New Task Assigned',
        message: `You have been assigned the task "${task.name}" for event "${eventObj?.name}".`
      });
      sendToUser(req.io, req.body.assignedTo, 'notification', notif);
    }

    broadcast(req.io, 'taskUpdate', { eventId: task.event });

    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update task status (drag and drop)
// @route   PATCH /api/tasks/:id/status
const updateTaskStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!status) {
      return res.status(400).json({ message: 'Status is required' });
    }

    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    task.status = status;
    const updated = await task.save();

    // If marked complete, notify client/manager
    if (status === 'Completed') {
      const eventObj = await Event.findById(task.event);
      if (eventObj) {
        // notify manager
        if (eventObj.manager) {
          const managerNotif = await Notification.create({
            user: eventObj.manager,
            type: 'Task Assignment',
            title: 'Task Completed',
            message: `Task "${task.name}" for event "${eventObj.name}" has been completed.`
          });
          sendToUser(req.io, eventObj.manager, 'notification', managerNotif);
        }
      }
    }

    broadcast(req.io, 'taskUpdate', { eventId: task.event });

    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete a task
// @route   DELETE /api/tasks/:id
const deleteTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const eventId = task.event;
    await Task.findByIdAndDelete(req.params.id);
    
    broadcast(req.io, 'taskUpdate', { eventId });

    res.json({ message: 'Task deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  createTask,
  getTasksByEvent,
  getMyTasks,
  updateTask,
  updateTaskStatus,
  deleteTask
};
