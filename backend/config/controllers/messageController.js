const Message = require('../models/Message');
const User = require('../models/User');
const { sendToUser } = require('../socket/socketHandler');

// @desc    Send a message
// @route   POST /api/messages
const sendMessage = async (req, res) => {
  try {
    const { receiver, content } = req.body;
    const sender = req.user._id;

    if (!receiver || !content) {
      return res.status(400).json({ message: 'Receiver and content are required' });
    }

    const message = await Message.create({
      sender,
      receiver,
      content
    });

    const populatedMessage = await Message.findById(message._id)
      .populate('sender', 'name email role profileImage')
      .populate('receiver', 'name email role profileImage');

    // Emit live via socket
    sendToUser(req.io, receiver, 'receiveMessage', populatedMessage);
    sendToUser(req.io, sender, 'receiveMessage', populatedMessage); // also notify sender tab

    res.status(201).json(populatedMessage);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all active conversations for the current user
// @route   GET /api/messages/conversations
const getConversations = async (req, res) => {
  try {
    const userId = req.user._id;
    // Find all messages involving the current user
    const messages = await Message.find({
      $or: [{ sender: userId }, { receiver: userId }]
    }).sort({ timestamp: -1 });

    const contactIds = new Set();
    messages.forEach(msg => {
      const otherParty = String(msg.sender) === String(userId) ? msg.receiver : msg.sender;
      contactIds.add(String(otherParty));
    });

    const contacts = await User.find({ _id: { $in: Array.from(contactIds) } }).select('name email role profileImage');
    
    // Fetch last message for each conversation to display in sidebar list
    const conversationList = await Promise.all(contacts.map(async (contact) => {
      const lastMsg = await Message.findOne({
        $or: [
          { sender: userId, receiver: contact._id },
          { sender: contact._id, receiver: userId }
        ]
      }).sort({ timestamp: -1 });

      return {
        contact,
        lastMessage: lastMsg
      };
    }));

    // Sort by last message timestamp
    conversationList.sort((a, b) => {
      const t1 = a.lastMessage ? new Date(a.lastMessage.timestamp) : 0;
      const t2 = b.lastMessage ? new Date(b.lastMessage.timestamp) : 0;
      return t2 - t1;
    });

    res.json(conversationList);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get chat message history with a specific user
// @route   GET /api/messages/history/:userId
const getChatHistory = async (req, res) => {
  try {
    const targetUserId = req.params.userId;
    const currentUserId = req.user._id;

    const chatHistory = await Message.find({
      $or: [
        { sender: currentUserId, receiver: targetUserId },
        { sender: targetUserId, receiver: currentUserId }
      ]
    })
    .populate('sender', 'name email role profileImage')
    .populate('receiver', 'name email role profileImage')
    .sort({ timestamp: 1 });

    res.json(chatHistory);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete a message (sender can delete their own message)
// @route   DELETE /api/messages/:id
const deleteMessage = async (req, res) => {
  try {
    const message = await Message.findById(req.params.id);
    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }

    if (String(message.sender) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You can only delete your own messages' });
    }

    const receiver = message.receiver;
    await Message.findByIdAndDelete(req.params.id);

    // Notify other party that message was deleted
    sendToUser(req.io, receiver, 'messageDeleted', { messageId: req.params.id });
    sendToUser(req.io, req.user._id, 'messageDeleted', { messageId: req.params.id });

    res.json({ message: 'Message deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  sendMessage,
  getConversations,
  getChatHistory,
  deleteMessage
};
