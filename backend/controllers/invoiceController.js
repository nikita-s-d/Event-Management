const Invoice = require('../models/Invoice');
const Event = require('../models/Event');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { generateInvoicePDF } = require('../utils/pdfGenerator');
const { sendToUser } = require('../socket/socketHandler');
const fs = require('fs');
const path = require('path');

// @desc    Generate an invoice PDF and save records
// @route   POST /api/invoices
const createInvoice = async (req, res) => {
  try {
    const { event, client, serviceDetails, amount, tax } = req.body;

    const eventObj = await Event.findById(event);
    if (!eventObj) {
      return res.status(404).json({ message: 'Event not found' });
    }

    const clientObj = await User.findById(client);
    if (!clientObj) {
      return res.status(404).json({ message: 'Client not found' });
    }

    const amountVal = parseFloat(amount);
    const taxVal = parseFloat(tax);
    const totalVal = amountVal + taxVal;

    const invoiceId = new Date().getTime(); // Temporary unique identifier
    const fileName = `invoice-${invoiceId}.pdf`;
    const relativePath = `/uploads/invoices/${fileName}`;
    const absolutePath = path.join(__dirname, '..', 'uploads', 'invoices', fileName);

    // Generate PDF
    await generateInvoicePDF({
      eventName: eventObj.name,
      clientName: clientObj.name,
      clientEmail: clientObj.email,
      clientPhone: clientObj.phone,
      serviceDetails,
      amount: amountVal,
      tax: taxVal,
      total: totalVal
    }, absolutePath);

    // Save to Database
    const invoice = await Invoice.create({
      client,
      event,
      serviceDetails,
      amount: amountVal,
      tax: taxVal,
      total: totalVal,
      filePath: relativePath
    });

    // Notify Client
    const notif = await Notification.create({
      user: client,
      type: 'Invoice Generated',
      title: 'New Invoice Generated',
      message: `An invoice of $${totalVal.toFixed(2)} has been generated for your event "${eventObj.name}".`
    });
    sendToUser(req.io, client, 'notification', notif);
    sendToUser(req.io, client, 'invoiceUpdate', invoice);

    res.status(201).json(invoice);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all invoices
// @route   GET /api/invoices
const getInvoices = async (req, res) => {
  try {
    let query = {};
    if (req.user.role === 'Client') {
      query.client = req.user._id;
    }

    const invoices = await Invoice.find(query)
      .populate('client', 'name email phone')
      .populate('event', 'name type')
      .sort({ createdAt: -1 });

    res.json(invoices);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete invoice
// @route   DELETE /api/invoices/:id
const deleteInvoice = async (req, res) => {
  try {
    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) {
      return res.status(404).json({ message: 'Invoice not found' });
    }

    // Delete PDF file
    const absolutePath = path.join(__dirname, '..', invoice.filePath);
    if (fs.existsSync(absolutePath)) {
      fs.unlinkSync(absolutePath);
    }

    await Invoice.findByIdAndDelete(req.params.id);
    res.json({ message: 'Invoice deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  createInvoice,
  getInvoices,
  deleteInvoice
};
