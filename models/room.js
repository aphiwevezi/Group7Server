const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const RoomDataSchema = new Schema({
    roomName: { type: String, required: true },
    state: { type: String, enum: ['ON', 'OFF'], required: true },
    mode: { type: String, enum: ['AUTO', 'MANUAL'], default: 'AUTO' },
    ldrState: { type: String, enum: ['BRIGHT', 'DARK'], default: 'BRIGHT' },
    occupancy: { type: Boolean, default: false },
    humidity: { type: Number, default: 0 },
    temperature: { type: Number, default: 0 },
    owner: { type: String, required: true }
}, { timestamps: true });

module.exports = mongoose.model('Rooms', RoomDataSchema);