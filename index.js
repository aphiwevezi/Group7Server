const express = require('express');
const cors = require('cors');
// const bcrypt = require('bcrypt');
// const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const mqtt = require('mqtt');
const fs = require('fs');
const path = require('path');
const { initMernAccess } = require("mern-access");
const { mqttClient } = require("./mqtt-client");
const config = require("./auth.config");

const { handleMqttMessage } = require('./controllers/mqtt');

require('dotenv').config();

const PORT = process.env.PORT || 3000;

(async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("✅ Connected to MongoDB");

    const { router, protect } = initMernAccess(config);

    const app = express();
    app.use(cors());
    app.use(express.json());

    app.use("/auth", router);
    app.use("/", protect, require("./routes/room"));

    mqttClient.on("message", handleMqttMessage);

    app.listen(PORT, () => console.log(`Server is running on port ${PORT}`));

  } catch (error) {
    console.error("Error:", error);
  }
})();