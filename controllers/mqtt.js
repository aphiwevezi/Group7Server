const { createOrUpdateRoom } = require("./room");
const crypto = require("crypto");
const { verifyChecksum } = require("../utils/encoder");
const { mqttClient } = require("../mqtt-client");
const Room = require("../models/room");
require("dotenv").config();

// --- Keys from .env ---
const aesKey = Buffer.from(process.env.AES_KEY, "hex");

exports.handleMqttMessage = async (topic, message) => {
    try {
        if (topic !== process.env.MQTT_TOPIC) return;

        console.log("=== SUBSCRIBER ===");
        console.log("Raw message length:", message.length);

        // Message layout: IV (16) + ciphertext (variable) + checksum (4)
        if (message.length < 16 + 4) {
            throw new Error(`Payload too short: ${message.length}`);
        }

        const iv = message.subarray(0, 16);
        const checksumOffset = message.length - 4;
        const ciphertext = message.subarray(16, checksumOffset);
        const receivedChecksum = message.subarray(checksumOffset);

        console.log("IV length:", iv.length);
        console.log("Ciphertext length:", ciphertext.length);
        console.log("Checksum length:", receivedChecksum.length);

        // GOAT Checksum verification
        console.log("IV:", iv.toString("hex"));
        console.log("Ciphertext:", ciphertext.toString("hex").substring(0, 100) + "..."); // First 100 chars

        if (!verifyChecksum(iv, ciphertext, receivedChecksum)) {
            throw new Error("Checksum verification failed");
        }

        console.log("Checksum verification PASSED!");

        // AES-CTR decrypt
        const decipher = crypto.createDecipheriv("aes-128-ctr", aesKey, iv);
        const plaintext = Buffer.concat([
            decipher.update(ciphertext),
            decipher.final(),
        ]);

        const jsonString = plaintext.toString("utf8");
        console.log("Decrypted JSON:", jsonString);

        // Parse and process data
        const data = JSON.parse(jsonString);

        // Ensure all required fields for the RoomDataSchema are present
        const normalizeRoomData = (room) => ({
            roomName: room.room,
            state: room.state,
            mode: room.mode || "AUTO",
            ldrState: room.ldr || "BRIGHT",
            occupancy: typeof room.occp === "boolean" ? room.occp : false,
            humidity: typeof room.hmd === "number" ? room.hmd : 0,
            temperature: typeof room.tmp === "number" ? room.tmp : 0,
            owner: room.owner || "unknown"
        });

        if (data.R1) {
            console.log("Processing R1:", data.R1);

            // Get current room state from database to check if we're in manual mode
            const currentRoom = await Room.findOne({ roomName: data.R1.room });
            if (currentRoom && currentRoom.mode === "MANUAL" && data.R1.mode === "AUTO") {
                console.log("⚠️  Ignoring AUTO mode update for ROOM1 - currently in MANUAL mode");
            } else {
                await createOrUpdateRoom(normalizeRoomData(data.R1));
            }
        }

        if (data.R2) {
            console.log("Processing R2:", data.R2);

            // Get current room state from database to check if we're in manual mode
            const currentRoom = await Room.findOne({ roomName: data.R2.room });
            if (currentRoom && currentRoom.mode === "MANUAL" && data.R2.mode === "AUTO") {
                console.log("⚠️  Ignoring AUTO mode update for ROOM2 - currently in MANUAL mode");
            } else {
                await createOrUpdateRoom(normalizeRoomData(data.R2));
            }
        }

        console.log("Message processed successfully!");
        console.log("=================================");

    } catch (err) {
        console.error("Error:", err.message);
        console.error(err.stack);
        console.log("=================================");
    }
};

// Calculate the same “GOAT checksum” used on the ESP side
function calcChecksum(iv, ciphertext) {
  let checksum = 0;
  for (let i = 0; i < iv.length; i++) checksum += iv[i];
  for (let i = 0; i < ciphertext.length; i++) checksum += ciphertext[i];
  return checksum >>> 0; // ensure unsigned 32-bit
}

exports.roomAction = async (req, res) => {
  const { roomName, action, mode } = req.body;

  // 🔥 ADD DEBUG LOGGING
  console.log("=== SERVER roomAction ===");
  console.log("Received:", { roomName, action, mode });

  try {
    const room = await Room.findOne({ roomName });
    if (!room) {
      return res.status(404).json({ error: "Room not found" });
    }

    // update DB first
    const newState =
      action && ["ON", "OFF"].includes(action.toUpperCase())
        ? action.toUpperCase()
        : room.state;
    const newMode = mode ? mode.toUpperCase() : room.mode;

    console.log("Updating to:", { newState, newMode }); // 🔥 DEBUG

    const updatedRoom = await Room.findOneAndUpdate(
      { roomName },
      { state: newState, mode: newMode },
      { new: true }
    );

    // ----------- Encrypt command -----------
    const jsonPayload = JSON.stringify({
      roomName,
      state: newState,
      mode: newMode,
    });

    console.log("Sending JSON:", jsonPayload); // 🔥 DEBUG

    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv("aes-128-ctr", aesKey, iv);
    const ciphertext = Buffer.concat([
      cipher.update(jsonPayload, "utf8"),
      cipher.final(),
    ]);

    const checksumVal = calcChecksum(iv, ciphertext);
    const checksumBuf = Buffer.alloc(4);
    checksumBuf.writeUInt32LE(checksumVal);

    const mqttPayload = Buffer.concat([iv, ciphertext, checksumBuf]);

    mqttClient.publish(`group7/cmd/${roomName}`, mqttPayload, { qos: 1 });

    console.log("Command sent to MQTT"); // 🔥 DEBUG

    res.json({
      data: updatedRoom,
      message: "Action performed & encrypted command sent",
    });
  } catch (err) {
    console.error("roomAction error:", err);
    res.status(500).json({ error: "Server error", details: err.message });
  }
};