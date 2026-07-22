const Expense = require('../models/Expense');
const Event = require('../models/Event');
const Notification = require('../models/Notification');
const { sendToUser, broadcast } = require('../socket/socketHandler');

// @desc    Add an expense
// @route   POST /api/expenses
const addExpense = async (req, res) => {
  try {
    const { event, name, category, amount, notes } = req.body;

    const eventObj = await Event.findById(event);
    if (!eventObj) {
      return res.status(404).json({ message: 'Event not found' });
    }

    const expense = await Expense.create({
      event,
      name,
      category,
      amount,
      notes
    });

    // Notify client of budget update
    const notif = await Notification.create({
      user: eventObj.client,
      type: 'Budget Update',
      title: 'Expense Logged',
      message: `An expense of $${amount} for "${name}" was logged. This affects your remaining budget.`
    });
    sendToUser(req.io, eventObj.client, 'notification', notif);
    
    // Broadcast updates for real-time dashboard calculations
    broadcast(req.io, 'budgetUpdate', { eventId: event });

    res.status(201).json(expense);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all expenses for an event
// @route   GET /api/expenses/event/:eventId
const getExpensesByEvent = async (req, res) => {
  try {
    const expenses = await Expense.find({ event: req.params.eventId });
    res.json(expenses);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Edit an expense
// @route   PUT /api/expenses/:id
const editExpense = async (req, res) => {
  try {
    const expense = await Expense.findById(req.params.id);
    if (!expense) {
      return res.status(404).json({ message: 'Expense not found' });
    }

    expense.name = req.body.name || expense.name;
    expense.category = req.body.category || expense.category;
    expense.amount = req.body.amount !== undefined ? req.body.amount : expense.amount;
    expense.notes = req.body.notes || expense.notes;

    const updated = await expense.save();
    
    broadcast(req.io, 'budgetUpdate', { eventId: expense.event });

    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete an expense
// @route   DELETE /api/expenses/:id
const deleteExpense = async (req, res) => {
  try {
    const expense = await Expense.findById(req.params.id);
    if (!expense) {
      return res.status(404).json({ message: 'Expense not found' });
    }

    const eventId = expense.event;
    await Expense.findByIdAndDelete(req.params.id);
    
    broadcast(req.io, 'budgetUpdate', { eventId });

    res.json({ message: 'Expense removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  addExpense,
  getExpensesByEvent,
  editExpense,
  deleteExpense
};
