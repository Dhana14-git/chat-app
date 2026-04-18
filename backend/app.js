const express = require("express");
const cors = require("cors");

const connectDB = require("./config/db");
const messageRoutes = require("./routes/messages");

const app = express();

app.use(cors());
app.use(express.json());

// DB connect
connectDB();

// Routes
app.use("/api/messages", messageRoutes);

module.exports = app;