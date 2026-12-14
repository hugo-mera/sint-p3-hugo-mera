
import { readJson, writeJson } from "./jsonStore.js";
import { generateAlarms } from "./alarmsStore.js";

const devicesFile = new URL("../../data/devices.json", import.meta.url);
const roomsFile = new URL("../../data/rooms.json", import.meta.url);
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

export async function listDevices() {
  return readJson(devicesFile, []);
}

export async function getDevice(deviceId) {
  const devices = await listDevices();
  const device = devices.find(item => item.id === deviceId);
  if (!device) {
    throw storeError(404, `No device exists with id ${deviceId}.`);
  }
  return device;
}

export async function listRooms() {
  return readJson(roomsFile, []);
}
export async function listReadings() {
  return readJson(readingsFile, []);
}

export async function addDevice(device) {
  if (typeof device?.id !== "string" || !device.id.trim()) {
    throw storeError(400, "A non-empty device id is required.");
  }
  const id = device.id.trim();
  const roomId = normalizeRoomId(device.roomId);
  if (roomId === null) {
    throw storeError(400, "A numeric room id is required.");
  }
  if (typeof device.type !== "string" || !device.type.trim()) {
    throw storeError(400, "A non-empty device type is required.");
  }
  const type = device.type.trim().toLowerCase();
  if (type !== "temperature" && type !== "humidity") {
    throw storeError(400, `Device type must be either "temperature" or "humidity".`);
  }
  if (typeof device.label !== "string" || !device.label.trim()) {
    throw storeError(400, "A non-empty device label is required.");
  }

  const devices = await listDevices();
  if (devices.some(item => String(item.id ?? "").trim() === id)) {
    throw storeError(409, `A device already exists with id ${id}.`);
  }
  
  const rooms = await listRooms();

  if (!rooms.some(room => normalizeRoomId(room.id) === roomId)) {
    throw storeError(400, `No room exists with id ${roomId}.`);
  }

  const normalizedDevice = {
    ...device,
    id,
    roomId,
    type,
    label: device.label.trim(),
  };
  devices.push(normalizedDevice);
  await writeJson(devicesFile, devices);
  return normalizedDevice;
}

export async function deleteDevice(deviceId) {
  const devices = await listDevices();
  if (!devices.some(device => device.id === deviceId)) {
    throw storeError(404, `No device exists with id ${deviceId}.`);
  }
  const [readings, alarms] = await Promise.all([
    listReadings(),
    readJson(alarmsFile, []),
  ]);
  const deletedDeviceIds = new Set([deviceId]);

  await writeJson(devicesFile, devices.filter(device => device.id !== deviceId));
  await writeJson(
    readingsFile,
    readings.filter(reading => !deletedDeviceIds.has(reading.deviceId)),
  );
  await writeJson(
    alarmsFile,
    alarms.filter(alarm => !deletedDeviceIds.has(alarm.deviceId)),
  );
}

export async function listDeviceReadings(deviceId) {
  const devices = await listDevices();
  if (!devices.some(item => item.id === deviceId)) {
    throw storeError(404, `No device exists with id ${deviceId}.`);
  }
  const readings = await listReadings();
  return readings.filter(reading => reading.deviceId === deviceId);
}

export async function addReading(deviceId, reading){
  const valueInput = reading?.value ?? reading?.measurement;
  if (valueInput === undefined || valueInput === null || String(valueInput).trim() === "") {
    throw storeError(400, "A measurement value is required.");
  }

  const value = Number(valueInput);
  if (!Number.isFinite(value)) {
    throw storeError(400, "Measurement must be a number.");
  }

  const devices = await listDevices();
  const device = devices.find(item => item.id === deviceId);
  if (!device) {
    throw storeError(404, `No device exists with id ${deviceId}.`);
  }

  const savedReading = {
    deviceId,
    value,
    measurement: value,
    timestamp: reading?.timestamp ?? new Date().toISOString(),
  };
  const readings = await listReadings();
  readings.push(savedReading);
  await writeJson(readingsFile, readings);
  await generateAlarms([{
    ...savedReading,
    type: `${device.type ?? ""} ${device.label ?? ""}`,
  }]);
  return savedReading;
}
