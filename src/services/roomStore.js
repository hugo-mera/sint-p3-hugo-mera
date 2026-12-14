import { readJson, writeJson } from "./jsonStore.js";

const roomsFile = new URL("../../data/rooms.json", import.meta.url);
const devicesFile = new URL("../../data/devices.json", import.meta.url);
const readingsFile = new URL("../../data/readings.json", import.meta.url);
const alarmsFile = new URL("../../data/alarms.json", import.meta.url);

function storeError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function normalizeRoomId(value) {
  const text = typeof value === "string" || typeof value === "number"
    ? String(value).trim()
    : "";
  if (!/^\d+$/.test(text) || !Number.isSafeInteger(Number(text))) {
    return null;
  }
  return String(Number(text));
}

export async function listRooms() {
  return readJson(roomsFile, []);
}

export async function getRoom(roomId) {
  const rooms = await listRooms();
  const room = rooms.find(item => item.id === roomId);
  if (!room) {
    throw storeError(404, `No room exists with id ${roomId}.`);
  }
  return room;
}

export async function addRoom(room) {
  const id = normalizeRoomId(room?.id);
  if (id === null) {
    throw storeError(400, "A numeric room id is required.");
  }
  const roomNumber = Number(id);
  if (typeof room.type !== "string" || !room.type.trim()) {
    throw storeError(400, "A non-empty room type is required.");
  }

  if (
    Number.isSafeInteger(roomNumber) &&
    roomNumber >= 101 &&
    roomNumber % 100 !== 0
  ) {
    const expectedFloor = Math.floor(roomNumber / 100);
    if (Number(room.floor) !== expectedFloor) {
      throw storeError(400, `Room id ${id} belongs on floor ${expectedFloor}.`);
    }
  }

  const rooms = await listRooms();
  if (rooms.some(item => normalizeRoomId(item.id) === id)) {
    throw storeError(409, `A room already exists with id ${id}.`);
  }

  const normalizedRoom = { ...room, id, type: room.type.trim() };
  rooms.push(normalizedRoom);
  await writeJson(roomsFile, rooms);
  return normalizedRoom;
}

export async function deleteRoom(roomId) {
  const rooms = await listRooms();
  if (!rooms.some(room => room.id === roomId)) {
    throw storeError(404, `No room exists with id ${roomId}.`);
  }

  const [devices, readings, alarms] = await Promise.all([
    readJson(devicesFile, []),
    readJson(readingsFile, []),
    readJson(alarmsFile, []),
  ]);
  const deviceIds = new Set(
    devices.filter(device => device.roomId === roomId).map(device => device.id),
  );

  await writeJson(readingsFile, readings.filter(reading => !deviceIds.has(reading.deviceId)));
  await writeJson(alarmsFile, alarms.filter(alarm => !deviceIds.has(alarm.deviceId)));
  await writeJson(devicesFile, devices.filter(device => device.roomId !== roomId));
  await writeJson(roomsFile, rooms.filter(room => room.id !== roomId));
}
