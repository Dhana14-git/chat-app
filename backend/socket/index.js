const { Server } = require("socket.io");
const authMiddleware = require("../middleware/auth");
const messageHandler = require("./handlers/messageHandler");

module.exports = (server) => {
  const io = new Server(server, {
    cors: { origin: "*" }
  });

  io.use(authMiddleware); // 🔥 attach user

  io.on("connection", (socket) => {
    console.log("User:", socket.user.username);
    // ✅ ADD ROOM JOIN HERE 👇
    socket.on("room:join", (roomId) => {
      socket.join(roomId);
      console.log(`${socket.user.username} joined room ${roomId}`);
    });

    messageHandler(io, socket);
  });
};