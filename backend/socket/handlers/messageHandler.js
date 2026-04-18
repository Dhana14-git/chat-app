const Message = require('../../models/Message');
const Room = require('../../models/Room');

/**
 * Handles all real-time message events:
 * send, edit, delete, read receipts
 */
const registerMessageHandlers = (io, socket) => {

  // Send a new message
  socket.on('message:send', async ({ roomId, content, replyTo }, callback) => {
  console.log("🔥 Incoming:", roomId, content);

  try {
    if (!roomId || !content?.trim()) {
      console.log("❌ Missing data");
      return callback?.({ error: 'roomId and content are required' });
    }

    console.log("✅ Passed validation");

    // TEMP: disable room check
    // if (!socket.rooms.has(roomId)) {
    //   return callback?.({ error: 'You are not in this room' });
    // }

    console.log("✅ Before DB create");

    const message = await Message.create({
      room: roomId,
      sender: socket.user.username,
      content: content.trim(),
      type: 'text',
      replyTo: replyTo || null,
    });

    console.log("✅ Message saved:", message);

    // TEMP: disable populate
    // await message.populate('sender', 'username avatar');

    console.log("📤 Emitting message");

    io.to(roomId).emit('message:new', message);

    callback?.({ success: true });

  } catch (error) {
    console.error("💥 ERROR:", error);  // 🔥 THIS WILL SHOW REAL ISSUE
    callback?.({ error: 'Failed to send message' });
  }
});

  // Edit a message
  socket.on('message:edit', async ({ messageId, content }, callback) => {
    try {
      if (!messageId || !content?.trim()) {
        return callback?.({ error: 'messageId and content are required' });
      }

      const message = await Message.findById(messageId);
      if (!message) return callback?.({ error: 'Message not found' });

      if (message.sender.toString() !== socket.user._id.toString()) {
        return callback?.({ error: 'Not authorized' });
      }

      message.content = content.trim();
      message.editedAt = new Date();
      await message.save();
      await message.populate('sender', 'username avatar');

      // Broadcast edit to room
      io.to(message.room.toString()).emit('message:edited', message);
      callback?.({ success: true });
    } catch (error) {
      console.error('message:edit error:', error);
      callback?.({ error: 'Failed to edit message' });
    }
  });

  // Delete a message (soft delete)
  socket.on('message:delete', async ({ messageId }, callback) => {
    try {
      const message = await Message.findById(messageId);
      if (!message) return callback?.({ error: 'Message not found' });

      if (message.sender.toString() !== socket.user._id.toString()) {
        return callback?.({ error: 'Not authorized' });
      }

      message.isDeleted = true;
      message.content = 'This message was deleted';
      await message.save();

      io.to(message.room.toString()).emit('message:deleted', {
        messageId,
        roomId: message.room,
      });

      callback?.({ success: true });
    } catch (error) {
      console.error('message:delete error:', error);
      callback?.({ error: 'Failed to delete message' });
    }
  });

  // Mark messages as read
  socket.on('message:read', async ({ roomId, messageId }) => {
    try {
      await Message.updateMany(
        {
          room: roomId,
          'readBy.user': { $ne: socket.user._id },
          createdAt: { $lte: new Date() },
        },
        {
          $addToSet: {
            readBy: { user: socket.user._id, readAt: new Date() },
          },
        }
      );

      socket.to(roomId).emit('message:read_receipt', {
        roomId,
        userId: socket.user._id,
        username: socket.user.username,
      });
    } catch (error) {
      console.error('message:read error:', error);
    }
  });
};

module.exports = registerMessageHandlers;
