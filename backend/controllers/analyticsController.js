const Event = require('../models/Event');
const Vendor = require('../models/Vendor');
const Task = require('../models/Task');
const Expense = require('../models/Expense');
const Budget = require('../models/Budget');
const Invoice = require('../models/Invoice');
const mongoose = require('mongoose');

// @desc    Get dashboard statistics cards & charts
// @route   GET /api/analytics/dashboard
const getDashboardStats = async (req, res) => {
  try {
    const totalEvents = await Event.countDocuments({});
    const activeEvents = await Event.countDocuments({ status: { $in: ['Approved', 'Planning', 'Ongoing'] } });
    const completedEvents = await Event.countDocuments({ status: 'Completed' });
    const totalVendors = await Vendor.countDocuments({});
    const pendingTasks = await Task.countDocuments({ status: 'Pending' });
    
    // Total expenses logged
    const totalExpensesArr = await Expense.aggregate([
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);
    const totalExpenses = totalExpensesArr.length > 0 ? totalExpensesArr[0].total : 0;

    // 1. Monthly Events Count (V1)
    const monthlyEvents = await Event.aggregate([
      {
        $group: {
          _id: { month: { $month: '$date' }, year: { $year: '$date' } },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
      { $limit: 12 }
    ]);

    // 2. Budget Usage (Total Event budget limits vs actual expenses)
    const budgetUsageArr = await Event.aggregate([
      {
        $group: {
          _id: null,
          totalLimit: { $sum: '$budget' }
        }
      }
    ]);
    const totalBudgetLimit = budgetUsageArr.length > 0 ? budgetUsageArr[0].totalLimit : 0;

    // 3. Expense Breakdown by Category
    const expenseBreakdown = await Expense.aggregate([
      {
        $group: {
          _id: '$category',
          total: { $sum: '$amount' }
        }
      }
    ]);

    // 4. Vendor Distribution by Category
    const vendorDistribution = await Vendor.aggregate([
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 }
        }
      }
    ]);

    res.json({
      stats: {
        totalEvents,
        activeEvents,
        completedEvents,
        totalVendors,
        pendingTasks,
        totalExpenses
      },
      charts: {
        monthlyEvents,
        budgetUsage: {
          allocated: totalBudgetLimit,
          spent: totalExpenses
        },
        expenseBreakdown,
        vendorDistribution
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get detailed platform analytics with filters
// @route   GET /api/analytics/summary
const getAnalyticsSummary = async (req, res) => {
  try {
    const { type, status, startDate, endDate } = req.query;

    // Construct filter for events query
    const matchFilter = {};
    
    if (type) {
      matchFilter.type = type;
    }
    
    if (status) {
      matchFilter.status = status;
    }
    
    if (startDate || endDate) {
      matchFilter.date = {};
      if (startDate) {
        matchFilter.date.$gte = new Date(startDate);
      }
      if (endDate) {
        matchFilter.date.$lte = new Date(endDate);
      }
    }

    // Find filtered event ids
    const events = await Event.find(matchFilter);
    const eventIds = events.map(e => e._id);

    // 1. Event count grouped by type (Categories)
    const eventCategories = await Event.aggregate([
      { $match: matchFilter },
      { $group: { _id: '$type', count: { $sum: 1 } } }
    ]);

    // 2. Budget Distribution by Category (Estimated budget plans)
    const budgetDistribution = await Budget.aggregate([
      { $match: { event: { $in: eventIds } } },
      { $group: { _id: '$category', total: { $sum: '$estimatedCost' } } }
    ]);

    // 3. Expense Analysis by Category (Actual expenses logged)
    const expenseAnalysis = await Expense.aggregate([
      { $match: { event: { $in: eventIds } } },
      { $group: { _id: '$category', total: { $sum: '$amount' } } }
    ]);

    // 4. Monthly Revenue (Invoice totals by month)
    const monthlyRevenue = await Invoice.aggregate([
      {
        $group: {
          _id: { month: { $month: '$createdAt' }, year: { $year: '$createdAt' } },
          total: { $sum: '$total' }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    // 5. Vendor Distribution
    const vendorDistribution = await Vendor.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } }
    ]);

    res.json({
      eventCategories,
      budgetDistribution,
      expenseAnalysis,
      monthlyRevenue,
      vendorDistribution
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getDashboardStats,
  getAnalyticsSummary
};
