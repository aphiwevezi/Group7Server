const Room = require('../models/room');
const { logEvent } = require('../utils/logger');
const { mapRoomData } = require('../utils/data');
const jwt = require('jsonwebtoken');

// Function to get all room data for the authenticated user
exports.getAllRooms = async (req, res) => {
    try {
        // Extract token from Authorization header
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ error: 'No token provided' });
        }
        const token = authHeader.split(' ')[1];
        let decoded;
        try {
            decoded = jwt.verify(token, process.env.ACCESS_SECRET);
        } catch (err) {
            return res.status(401).json({ error: 'Invalid token' });
        }

        const userId = decoded.username || decoded._id || decoded.userId;
        if (!userId) {
            return res.status(401).json({ error: 'Invalid token payload' });
        }

        // Find rooms owned by this user
        const rooms = await Room.find({ owner: userId });
        const data = mapRoomData(rooms);
        res.status(200).json({ data, message: 'Data retrieved successfully' });
    } catch (error) {
        res.status(500).json({ error: 'Error retrieving data', error });
    }
};

// Function to get data for a specific room
exports.getOneRoom = async (req, res) => {
    const { room } = req.params;
    try {
        const roomData = await Room.findOne({ roomName: room });
        if (roomData) {
            res.status(200).json({ data: roomData });
        } else {
            res.status(404).json({ error: 'Room not found' });
        }
    } catch (error) {
        res.status(500).json({ error: 'Error retrieving data', error });
    }
};

// Function to create or update room data
exports.createOrUpdateRoom = async (data) => {
    const {
        roomName,
        state,
        mode,
        ldrState,
        occupancy = false,
        humidity = 0,
        temperature = 0,
        owner
    } = data;
    try {
        let roomData = await Room.findOne({ roomName });
        if (roomData) {
            roomData = await Room.findOneAndUpdate(
                { roomName },
                { state, mode, ldrState, occupancy, humidity, temperature, owner },
                { new: true }
            );
            logEvent('room_update', { roomName, state, mode, ldrState, occupancy, humidity, temperature, owner });
        } else {
            roomData = new Room({ roomName, state, mode, ldrState, occupancy, humidity, temperature, owner });
            await roomData.save();
            logEvent('room_create', { roomName, state, mode, ldrState, occupancy, humidity, temperature, owner });
        }
    } catch (error) {
        console.log('Error saving data', error);
    }
};