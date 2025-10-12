const mqtt = require('mqtt');
const fs = require('fs');
require('dotenv').config();

const mqttClient = mqtt.connect('mqtts://206.168.3.38:8883', {
  username: process.env.MQTT_USER,
  password: process.env.MQTT_PASSWD,
  protocol: 'mqtts',
  rejectUnauthorized: true,
  ca: fs.readFileSync('./certs/ca.crt'),
});

mqttClient.on('connect', () => {
  console.log('✅ Connected to MQTT broker with TLS');
  mqttClient.subscribe('group7/data', (err) => {
    if (err) {
      console.error('Subscription error:', err);
    } else {
      console.log('✅ Subscribed to group7/data');
    }
  });
});

mqttClient.on('error', (error) => {
  console.error('❌ MQTT connection error:', error);
});

mqttClient.on('message', (topic, message) => {
  console.log(`📨 Received encrypted message on ${topic}:`, message.toString());
});

module.exports = { mqttClient };