export const mapRoomData = (arr) => arr.map(data => ({
    roomName: data.roomName,
    state: data.state,
    mode: data.mode,
    occupancy: data.occupancy,
    humidity: data.humidity,
    temperature: data.temperature,
    ldrState: data.ldrState,
    lastUpdated: data.updatedAt
}));