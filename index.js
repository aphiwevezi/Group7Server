const express = require('express');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const mqtt = require('mqtt');

const app = express();
const PORT = process.env.PORT || 3000;

const mqttClient = mqtt.connect('mqtt://test.mosquitto.org');

mqttClient.on('connect', () => {
    console.log('Connected to MQTT broker');
    mqttClient.subscribe('group7/blueled');
    mqttClient.subscribe('group7/greenled');
});

mqttClient.on('message', (topic, message) => {
    const ledState = message.toString(); 

    switch (topic) {
        case 'group7/blueled':
            console.log(`Blue LED is ${ledState}`);
            break;
        case 'group7/greenled':
            console.log(`Green LED is ${ledState}`);
            break;
    }
});

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});