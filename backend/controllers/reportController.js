const Report = require('../models/Report');
const Event = require('../models/Event');
const Budget = require('../models/Budget');
const Expense = require('../models/Expense');
const VendorAssignment = require('../models/VendorAssignment');
const Task = require('../models/Task');
const { generateReportPDF } = require('../utils/pdfGenerator');
const fs = require('fs');
const path = require('path');

// @desc    Generate a report PDF based on type and event
// @route   POST /api/reports
const generateReport = async (req, res) => {
  try {
    const { reportType, event: eventId } = req.body;

    const event = await Event.findById(eventId).populate('client', 'name email').populate('manager', 'name email');
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    const reportId = new Date().getTime();
    const fileName = `report-${reportId}.pdf`;
    const relativePath = `/uploads/documents/${fileName}`;
    const absolutePath = path.join(__dirname, '..', 'uploads', 'documents', fileName);

    let summaryLines = [];
    let headers = [];
    let tableData = [];

    // Aggregate data based on report type
    if (reportType === 'Event Report') {
      summaryLines = [
        `Event Name: ${event.name}`,
        `Event Type: ${event.type}`,
        `Date: ${new Date(event.date).toLocaleDateString()}`,
        `Venue: ${event.venue}, ${event.city}`,
        `Guests: ${event.expectedGuests}`,
        `Status: ${event.status}`,
        `Description: ${event.description || 'N/A'}`
      ];
    } else if (reportType === 'Budget Report') {
      const budgetItems = await Budget.find({ event: eventId });
      const expenses = await Expense.find({ event: eventId });
      const estTotal = budgetItems.reduce((acc, item) => acc + item.estimatedCost, 0);
      const actTotal = expenses.reduce((acc, item) => acc + item.amount, 0);

      summaryLines = [
        `Event Name: ${event.name}`,
        `Allocated Budget Limit: $${event.budget.toFixed(2)}`,
        `Sum of Estimated Items: $${estTotal.toFixed(2)}`,
        `Sum of Actual Expenses: $${actTotal.toFixed(2)}`,
        `Remaining Budget: $${(event.budget - actTotal).toFixed(2)}`
      ];

      headers = ['Category', 'Description', 'Estimated Cost'];
      tableData = budgetItems.map(item => [
        item.category,
        item.description,
        `$${item.estimatedCost.toFixed(2)}`
      ]);
    } else if (reportType === 'Expense Report') {
      const expenses = await Expense.find({ event: eventId });
      const actTotal = expenses.reduce((acc, item) => acc + item.amount, 0);

      summaryLines = [
        `Event Name: ${event.name}`,
        `Total Expense Incurred: $${actTotal.toFixed(2)}`,
        `Number of Expenses Logged: ${expenses.length}`
      ];

      headers = ['Expense Name', 'Category', 'Amount'];
      tableData = expenses.map(item => [
        item.name,
        item.category,
        `$${item.amount.toFixed(2)}`
      ]);
    } else if (reportType === 'Vendor Report') {
      const assignments = await VendorAssignment.find({ event: eventId }).populate('vendor');

      summaryLines = [
        `Event Name: ${event.name}`,
        `Total Vendors Booked: ${assignments.length}`
      ];

      headers = ['Company Name', 'Service Service', 'Phone'];
      tableData = assignments.map(a => [
        a.vendor?.companyName || 'N/A',
        a.assignedService,
        a.vendor?.phone || 'N/A'
      ]);
    } else if (reportType === 'Task Report') {
      const tasks = await Task.find({ event: eventId });
      const pending = tasks.filter(t => t.status === 'Pending').length;
      const progress = tasks.filter(t => t.status === 'In Progress').length;
      const completed = tasks.filter(t => t.status === 'Completed').length;

      summaryLines = [
        `Event Name: ${event.name}`,
        `Total Tasks: ${tasks.length}`,
        `Pending Tasks: ${pending}`,
        `In Progress Tasks: ${progress}`,
        `Completed Tasks: ${completed}`
      ];

      headers = ['Task Name', 'Assignee', 'Status'];
      tableData = tasks.map(t => [
        t.name,
        t.status,
        t.priority
      ]);
    }

    // Generate Report PDF
    await generateReportPDF({
      reportType,
      authorName: req.user.name,
      summaryLines,
      headers,
      tableData
    }, absolutePath);

    // Save report detail to DB
    const report = await Report.create({
      reportType,
      event: eventId,
      generatedBy: req.user._id,
      filePath: relativePath
    });

    res.status(201).json(report);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all reports
// @route   GET /api/reports
const getReports = async (req, res) => {
  try {
    const reports = await Report.find({})
      .populate('event', 'name')
      .populate('generatedBy', 'name role')
      .sort({ createdAt: -1 });
    res.json(reports);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete report
// @route   DELETE /api/reports/:id
const deleteReport = async (req, res) => {
  try {
    const report = await Report.findById(req.params.id);
    if (!report) {
      return res.status(404).json({ message: 'Report not found' });
    }

    const absolutePath = path.join(__dirname, '..', report.filePath);
    if (fs.existsSync(absolutePath)) {
      fs.unlinkSync(absolutePath);
    }

    await Report.findByIdAndDelete(req.params.id);
    res.json({ message: 'Report deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  generateReport,
  getReports,
  deleteReport
};
