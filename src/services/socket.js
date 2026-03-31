const jwt = require('jsonwebtoken');
const Message = require('../models/Message');
const { encrypt, decrypt } = require('./encryption');

const safeDecrypt = (val) => {
  try { return val ? decrypt(val) : ''; } catch { return ''; }
};

const initSocket = (io) => {
  // JWT auth middleware
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Unauthorized'));
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.id;
      next();
    } catch {
      next(new Error('Unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.userId;
    socket.join(userId);
    socket.broadcast.emit('user:online', { userId });

    // message:send
    // Client emits: { conversationId, message: { id, type, text, fileUrl, fileName, audioUrl } }
    socket.on('message:send', async (data) => {
      try {
        const { conversationId, message: msg = {} } = data;
        const { type = 'text', text, fileUrl, fileName, audioUrl } = msg;

        const saved = await Message.create({
          fromUserId: userId,
          toUserId: conversationId,
          contentEncrypted: text ? encrypt(text) : '',
          type,
          fileUrl: fileUrl || audioUrl || null,
          fileName: fileName || null,
          status: 'sent',
        });

        // Notify sender: delivered
        await Message.findByIdAndUpdate(saved._id, { status: 'delivered' });
        io.to(userId).emit('message:delivered', { conversationId, messageId: saved._id });

        // Emit to recipient with decrypted payload
        io.to(conversationId).emit('message:receive', {
          conversationId: userId,
          message: {
            id: saved._id,
            senderId: userId,
            type: saved.type,
            text: text || '',
            fileUrl: saved.fileUrl || null,
            fileName: saved.fileName || null,
            audioUrl: type === 'audio' ? saved.fileUrl : null,
            timestamp: saved.createdAt,
            status: 'delivered',
          },
        });
      } catch (err) {
        socket.emit('error', { message: err.message });
      }
    });

    // conversation:read
    // Client emits: { conversationId, messageIds: string[] }
    socket.on('conversation:read', async ({ conversationId, messageIds }) => {
      try {
        if (!messageIds?.length) return;

        // Security: toUserId filter ensures users can only mark their own received messages
        await Message.updateMany(
          { _id: { $in: messageIds }, toUserId: userId },
          { $set: { status: 'read' } }
        );

        const msgs = await Message.find(
          { _id: { $in: messageIds } },
          { fromUserId: 1 }
        ).lean();

        const senderIds = [...new Set(msgs.map((m) => m.fromUserId.toString()))];
        senderIds.forEach((senderId) => {
          io.to(senderId).emit('conversation:read', { conversationId, messageIds });
        });
      } catch (err) {
        socket.emit('error', { message: err.message });
      }
    });

    // typing events
    socket.on('typing:start', ({ conversationId }) => {
      socket.to(conversationId).emit('typing:start', { conversationId, userId });
    });

    socket.on('typing:stop', ({ conversationId }) => {
      socket.to(conversationId).emit('typing:stop', { conversationId, userId });
    });

    socket.on('disconnect', () => {
      socket.broadcast.emit('user:offline', { userId });
    });
  });
};

module.exports = initSocket;
