const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  username: String,
  email: String,
  password: String,
  avatar: String,
  status: { type: String, default: "offline" }
});

module.exports = mongoose.model("User", userSchema);