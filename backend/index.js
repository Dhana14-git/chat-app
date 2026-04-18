const http = require("http");
const mongoose = require("mongoose");   // ✅ ADD THIS
const app = require("./app");
const socketInit = require("./socket");

const server = http.createServer(app);

// ✅ CONNECT TO MONGODB
mongoose.connect("mongodb://127.0.0.1:27017/chat-app")
  .then(() => console.log("MongoDB Connected"))
  .catch(err => console.log(err));

// Initialize socket
socketInit(server);

server.listen(5000, () => {
  console.log("Server running on port 5000");
});