/*const jwt = require("jsonwebtoken");
const User = require("../models/User");

module.exports = async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;

    if (!token) {
      return next(new Error("Authentication error"));
    }

    const decoded = jwt.verify(token, "secretkey");

    const user = await User.findById(decoded.id);
    if (!user) {
      return next(new Error("User not found"));
    }

    socket.user = user; // 🔥 THIS IS IMPORTANT
    next();
  } catch (err) {
    next(new Error("Authentication failed"));
  }
};*/
module.exports = async (socket, next) => {
  socket.user = {
    _id: "123456789",
    username: "testuser"
  };
  next();
};