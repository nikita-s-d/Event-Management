const Vendor = require('../models/Vendor');
const VendorAssignment = require('../models/VendorAssignment');
const Event = require('../models/Event');
const Notification = require('../models/Notification');
const { sendToUser } = require('../socket/socketHandler');

// @desc    Add a vendor
// @route   POST /api/vendors
const addVendor = async (req, res) => {
  try {
    const { name, companyName, category, email, phone, address, serviceDescription } = req.body;

    const emailExists = await Vendor.findOne({ email });
    if (emailExists) {
      return res.status(400).json({ message: 'Vendor already exists with this email' });
    }

    const vendor = await Vendor.create({
      name,
      companyName,
      category,
      email,
      phone,
      address,
      serviceDescription
    });

    res.status(201).json(vendor);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all vendors
// @route   GET /api/vendors
const getVendors = async (req, res) => {
  try {
    const vendors = await Vendor.find({});
    res.json(vendors);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get vendor by ID
// @route   GET /api/vendors/:id
const getVendorById = async (req, res) => {
  try {
    const vendor = await Vendor.findById(req.params.id);
    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }
    res.json(vendor);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update vendor details
// @route   PUT /api/vendors/:id
const editVendor = async (req, res) => {
  try {
    const vendor = await Vendor.findById(req.params.id);
    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }

    const fields = ['name', 'companyName', 'category', 'email', 'phone', 'address', 'serviceDescription'];
    fields.forEach(field => {
      if (req.body[field] !== undefined) {
        vendor[field] = req.body[field];
      }
    });

    const updated = await vendor.save();
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete vendor
// @route   DELETE /api/vendors/:id
const deleteVendor = async (req, res) => {
  try {
    const vendor = await Vendor.findById(req.params.id);
    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }
    await Vendor.findByIdAndDelete(req.params.id);
    res.json({ message: 'Vendor removed successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Assign Vendor to Event
// @route   POST /api/vendors/assign
const assignVendor = async (req, res) => {
  try {
    const { event, vendor, assignedService } = req.body;

    const eventObj = await Event.findById(event);
    if (!eventObj) {
      return res.status(404).json({ message: 'Event not found' });
    }

    const vendorObj = await Vendor.findById(vendor);
    if (!vendorObj) {
      return res.status(404).json({ message: 'Vendor not found' });
    }

    const assignment = await VendorAssignment.create({
      event,
      vendor,
      assignedService
    });

    // Notify client of assignment
    const clientNotif = await Notification.create({
      user: eventObj.client,
      type: 'Vendor Assignment',
      title: 'Vendor Booked for Event',
      message: `Vendor "${vendorObj.companyName}" has been assigned for service "${assignedService}" to your event "${eventObj.name}".`
    });
    sendToUser(req.io, eventObj.client, 'notification', clientNotif);

    // If there is a registered user with vendor's email, notify them too
    const User = require('../models/User');
    const vendorUser = await User.findOne({ email: vendorObj.email });
    if (vendorUser) {
      const vendorNotif = await Notification.create({
        user: vendorUser._id,
        type: 'Vendor Assignment',
        title: 'New Event Assigned',
        message: `You have been assigned to provide "${assignedService}" for the event "${eventObj.name}".`
      });
      sendToUser(req.io, vendorUser._id, 'notification', vendorNotif);
    }

    res.status(201).json(assignment);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Remove Vendor Assignment
// @route   DELETE /api/vendors/assign/:id
const removeAssignment = async (req, res) => {
  try {
    const assignment = await VendorAssignment.findById(req.params.id).populate('event').populate('vendor');
    if (!assignment) {
      return res.status(404).json({ message: 'Assignment not found' });
    }

    const eventObj = assignment.event;
    const vendorObj = assignment.vendor;

    await VendorAssignment.findByIdAndDelete(req.params.id);

    // Notify client
    if (eventObj) {
      const notif = await Notification.create({
        user: eventObj.client,
        type: 'Vendor Assignment',
        title: 'Vendor Assignment Cancelled',
        message: `Vendor "${vendorObj.companyName}" has been removed from your event "${eventObj.name}".`
      });
      sendToUser(req.io, eventObj.client, 'notification', notif);
    }

    res.json({ message: 'Vendor assignment removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get assignments for a specific event
// @route   GET /api/vendors/assign/event/:eventId
const getEventAssignments = async (req, res) => {
  try {
    const assignments = await VendorAssignment.find({ event: req.params.eventId })
      .populate('vendor')
      .populate('event');
    res.json(assignments);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  addVendor,
  getVendors,
  getVendorById,
  editVendor,
  deleteVendor,
  assignVendor,
  removeAssignment,
  getEventAssignments
};
