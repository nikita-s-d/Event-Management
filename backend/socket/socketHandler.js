const User = require('../models/User');

// Map of userId -> Set of socketIds
const userSockets = new Map();

const initSocket = (io) => {
  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id}`);

    // Register user socket mapping
    socket.on('register', (userId) => {
      if (userId) {
        socket.userId = userId;
        if (!userSockets.has(userId)) {
          userSockets.set(userId, new Set());
        }
        userSockets.get(userId).add(socket.id);
        console.log(`Registered user ${userId} to socket ${socket.id}`);
      }
    });

    // Chat messaging
    socket.on('sendMessage', (messageData) => {
      // messageData: { sender, receiver, content, timestamp, _id }
      const { receiver } = messageData;
      if (receiver && userSockets.has(receiver)) {
        userSockets.get(receiver).forEach((socketId) => {
          io.to(socketId).emit('receiveMessage', messageData);
        });
      }
    });

    // Disconnect handling
    socket.on('disconnect', () => {
      console.log(`Socket disconnected: ${socket.id}`);
      if (socket.userId && userSockets.has(socket.userId)) {
        const sockets = userSockets.get(socket.userId);
        sockets.delete(socket.id);
        if (sockets.size === 0) {
          userSockets.delete(socket.userId);
        }
      }
    });
  });
};

// Helper to emit events to specific users
const sendToUser = (io, userId, event, data) => {
  const userIdStr = String(userId);
  if (userSockets.has(userIdStr)) {
    userSockets.get(userIdStr).forEach((socketId) => {
      io.to(socketId).emit(event, data);
    });
  }
};

// Helper to broadcast event to all connected users
const broadcast = (io, event, data) => {
  io.emit(event, data);
};

module.exports = {
  initSocket,
  sendToUser,
  broadcast
};
