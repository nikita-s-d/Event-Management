const Document = require('../models/Document');
const Event = require('../models/Event');
const fs = require('fs');
const path = require('path');

// @desc    Upload a document
// @route   POST /api/documents
const uploadDocumentFile = async (req, res) => {
  try {
    const { event } = req.body;
    if (!req.file) {
      return res.status(400).json({ message: 'Please upload a file' });
    }

    const eventObj = await Event.findById(event);
    if (!eventObj) {
      // Clean up uploaded file since event doesn't exist
      fs.unlinkSync(req.file.path);
      return res.status(404).json({ message: 'Event not found' });
    }

    const document = await Document.create({
      event,
      fileName: req.file.originalname,
      filePath: `/uploads/documents/${req.file.filename}`,
      uploadedBy: req.user._id
    });

    res.status(201).json(document);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all documents for an event
// @route   GET /api/documents/event/:eventId
const getDocumentsByEvent = async (req, res) => {
  try {
    const documents = await Document.find({ event: req.params.eventId })
      .populate('uploadedBy', 'name role')
      .sort({ createdAt: -1 });
    res.json(documents);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete a document
// @route   DELETE /api/documents/:id
const deleteDocumentFile = async (req, res) => {
  try {
    const document = await Document.findById(req.params.id);
    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    // Remove file from storage
    const absolutePath = path.join(__dirname, '..', document.filePath);
    if (fs.existsSync(absolutePath)) {
      fs.unlinkSync(absolutePath);
    }

    await Document.findByIdAndDelete(req.params.id);
    res.json({ message: 'Document deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  uploadDocumentFile,
  getDocumentsByEvent,
  deleteDocumentFile
};
