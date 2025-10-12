const express = require('express');
const roomRouter = express.Router();
const { getAllRooms, getOneRoom } = require('../controllers/room');
const { roomAction } = require('../controllers/mqtt');
const { logEvent } = require('../utils/logger');

// Route to get all room data
roomRouter.get('/rooms', getAllRooms);
logEvent('route_access', { route: '/rooms', method: 'GET' });

// Route to create or update room data
roomRouter.get('/rooms/:room', getOneRoom);
logEvent('route_access', { route: '/rooms/:room', method: 'GET' });

// Route for room actions (on/off)
roomRouter.post('/rooms/action', roomAction);
logEvent('route_access', { route: '/rooms/action', method: 'POST' });

module.exports = roomRouter;