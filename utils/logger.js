const fs = require('fs');
const path = require('path');

const logFilePath = path.join(__dirname, '../logs/room.log');

function logEvent(event, data) {
    const logEntry = {
        event,
        timestamp: new Date().toISOString(),
        ...data
    };
    fs.appendFile(
        logFilePath,
        JSON.stringify(logEntry) + '\n',
        err => { if (err) console.error('Logger error:', err); }
    );
}

module.exports = { logEvent };