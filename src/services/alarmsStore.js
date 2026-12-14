import { readJson, writeJson } from "./jsonStore.js";

const alarmsFile = new URL("../../data/alarms.json", import.meta.url);

function storeError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

export async function listAlarms() {
  return readJson(alarmsFile, []);
}


export async function acknowledgeAlarm(alarmId) {
  const alarms = await listAlarms();
  const alarm = alarms.find(item => item.id === alarmId);
  if (!alarm) {
    throw storeError(404, `No alarm exists with id ${alarmId}.`);
  }

  alarm.acknowledged = true;
  await writeJson(alarmsFile, alarms);
  return alarm;
}


export async function generateAlarms(readings) {
  const alarms = await listAlarms();
  const newAlarms = [];

  readings.forEach(reading => {
    const readingType = String(reading.type ?? "").toLowerCase();
    const type = readingType.includes("temp")
      ? "temperature"
      : readingType.includes("humid")
        ? "humidity"
        : null;
    const value = Number(reading.value ?? reading.measurement);
    const threshold = type === "temperature" ? 30 : 70;

    if (!type || !Number.isFinite(value) || value <= threshold) return;

    const timestamp = reading.timestamp || new Date().toISOString();
    const alreadyGenerated = [...alarms, ...newAlarms].some(alarm =>
      alarm.deviceId === reading.deviceId &&
      alarm.type === type &&
      alarm.timestamp === timestamp
    );
    if (alreadyGenerated) return;

    newAlarms.push({
      id: `alarm-${Date.now()}-${newAlarms.length}`,
      deviceId: reading.deviceId,
      type,
      message: `${type === "temperature" ? "Temperature" : "Humidity"} reading exceeds limit: ${value}`,
      timestamp,
      acknowledged: false,
    });
  });

  if (newAlarms.length > 0) {
    await writeJson(alarmsFile, [...alarms, ...newAlarms]);
  }
  return [...alarms, ...newAlarms];
}
