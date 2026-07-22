const Budget = require('../models/Budget');
const Event = require('../models/Event');
const Expense = require('../models/Expense');
const Notification = require('../models/Notification');
const { sendToUser, broadcast } = require('../socket/socketHandler');

// @desc    Add a budget item
// @route   POST /api/budgets
const addBudgetItem = async (req, res) => {
  try {
    const { event, category, description, estimatedCost } = req.body;

    const eventObj = await Event.findById(event);
    if (!eventObj) {
      return res.status(404).json({ message: 'Event not found' });
    }

    const budgetItem = await Budget.create({
      event,
      category,
      description,
      estimatedCost
    });

    // Create Notification and Emit Socket.IO Event
    const notif = await Notification.create({
      user: eventObj.client,
      type: 'Budget Update',
      title: 'Budget Item Added',
      message: `A new budget estimate of $${estimatedCost} for "${category}" was added to your event "${eventObj.name}".`
    });
    sendToUser(req.io, eventObj.client, 'notification', notif);
    broadcast(req.io, 'budgetUpdate', { eventId: event });

    res.status(201).json(budgetItem);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all budget items for an event
// @route   GET /api/budgets/event/:eventId
const getBudgetByEvent = async (req, res) => {
  try {
    const budgetItems = await Budget.find({ event: req.params.eventId });
    res.json(budgetItems);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get budget summary (Total, Estimated, Actual, Remaining)
// @route   GET /api/budgets/summary/:eventId
const getBudgetSummary = async (req, res) => {
  try {
    const eventId = req.params.eventId;
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    const budgetItems = await Budget.find({ event: eventId });
    const expenses = await Expense.find({ event: eventId });

    const totalBudget = event.budget;
    const estimatedCost = budgetItems.reduce((sum, item) => sum + item.estimatedCost, 0);
    const actualCost = expenses.reduce((sum, item) => sum + item.amount, 0);
    const remainingBudget = totalBudget - actualCost;

    res.json({
      totalBudget,
      estimatedCost,
      actualCost,
      remainingBudget
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Edit a budget item
// @route   PUT /api/budgets/:id
const editBudgetItem = async (req, res) => {
  try {
    const budgetItem = await Budget.findById(req.params.id);
    if (!budgetItem) {
      return res.status(404).json({ message: 'Budget item not found' });
    }

    budgetItem.category = req.body.category || budgetItem.category;
    budgetItem.description = req.body.description || budgetItem.description;
    budgetItem.estimatedCost = req.body.estimatedCost !== undefined ? req.body.estimatedCost : budgetItem.estimatedCost;

    const updated = await budgetItem.save();
    broadcast(req.io, 'budgetUpdate', { eventId: budgetItem.event });

    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete a budget item
// @route   DELETE /api/budgets/:id
const deleteBudgetItem = async (req, res) => {
  try {
    const budgetItem = await Budget.findById(req.params.id);
    if (!budgetItem) {
      return res.status(404).json({ message: 'Budget item not found' });
    }

    const eventId = budgetItem.event;
    await Budget.findByIdAndDelete(req.params.id);
    broadcast(req.io, 'budgetUpdate', { eventId });

    res.json({ message: 'Budget item removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  addBudgetItem,
  getBudgetByEvent,
  getBudgetSummary,
  editBudgetItem,
  deleteBudgetItem
};
