const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema({
  room: String,
  sender: String,
  content: String,
  type: { type: String, default: "text" },

  replyTo: { type: mongoose.Schema.Types.ObjectId, ref: "Message" },

  readBy: [
    {
      user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      readAt: Date,
    }
  ],

  isDeleted: { type: Boolean, default: false },
  editedAt: Date

}, { timestamps: true });

module.exports = mongoose.model("Message", messageSchema);