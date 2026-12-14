import { spawn } from "node:child_process";
import { cp, mkdtemp, rm, symlink } from "node:fs/promises";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const projectRoot = fileURLToPath(new URL(".", import.meta.url));
let baseUrl;
let server;
let tempProject;

async function getFreePort() {
  const listener = net.createServer();
  await new Promise((resolve, reject) => {
    listener.once("error", reject);
    listener.listen(0, "127.0.0.1", resolve);
  });
  const { port } = listener.address();
  await new Promise((resolve, reject) => listener.close(error => error ? reject(error) : resolve()));
  return port;
}

beforeAll(async () => {
  tempProject = await mkdtemp(path.join(os.tmpdir(), "sint-p2-test-"));
  for (const name of ["server.js", "src", "data", "public"]) {
    await cp(path.join(projectRoot, name), path.join(tempProject, name), { recursive: true });
  }
  await symlink(path.join(projectRoot, "node_modules"), path.join(tempProject, "node_modules"), "dir");

  const port = await getFreePort();
  baseUrl = `http://127.0.0.1:${port}`;
  server = spawn(process.execPath, ["server.js"], {
    cwd: tempProject,
    env: { ...process.env, PORT: String(port) },
    stdio: ["ignore", "ignore", "pipe"],
  });

  let serverError = "";
  server.stderr.setEncoding("utf8");
  server.stderr.on("data", chunk => { serverError += chunk; });
  for (let attempt = 0; attempt < 50; attempt++) {
    if (server.exitCode !== null) {
      throw new Error(`Test server exited during startup: ${serverError}`);
    }
    try {
      const response = await fetch(`${baseUrl}/`);
      if (response.ok) return;
    } catch {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }
  throw new Error(`Test server did not start: ${serverError}`);
}, 10_000);

afterAll(async () => {
  if (server && server.exitCode === null) {
    await new Promise(resolve => {
      server.once("exit", resolve);
      server.kill("SIGTERM");
    });
  }
  if (tempProject) await rm(tempProject, { recursive: true, force: true });
});

// Match these values to the alarm rule documented in your README.
const DEVICE_TYPE = "temperature";
const NORMAL_VALUE = 20;
const ALARM_VALUE = 31;

// New identifiers on every run avoid collisions with earlier test records.
// These tests make real requests and leave test records in your running app.
const RUN = `${Date.now()}-${process.pid}`;
let roomSequence = 0;

function makeRoom() {
  const id = String(Date.now() * 100 + (process.pid % 100) + roomSequence++);
  return { id, floor: Math.floor(Number(id) / 100), type: "double" };
}

// Keep the examples sequential, so their requests are easy to follow.
describe("P2: testing the running server", { concurrent: false }, () => {
  it("serves the home page", async () => {
    const response = await fetch(`${baseUrl}/`);
    const html = await response.text();

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/html");
    expect(html.toLowerCase()).toContain("<html");
  });

  it("returns a JSON list of rooms", async () => {
    const response = await fetch(`${baseUrl}/api/rooms`);
    const rooms = await response.json();

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/json");
    expect(Array.isArray(rooms)).toBe(true);
  });

  it("returns a JSON list of devices", async () => {
    const response = await fetch(`${baseUrl}/api/devices`);
    const devices = await response.json();

    expect(response.status).toBe(200);
    expect(Array.isArray(devices)).toBe(true);
  });

  it("returns a JSON list of alarms", async () => {
    const response = await fetch(`${baseUrl}/api/alarms`);
    const alarms = await response.json();

    expect(response.status).toBe(200);
    expect(Array.isArray(alarms)).toBe(true);
  });

  it("returns a JSON error for an unknown API path", async () => {
    const response = await fetch(`${baseUrl}/api/does-not-exist`);
    const error = await response.json();

    expect(response.status).toBe(404);
    expect(response.headers.get("content-type")).toContain("application/json");
    expect(error.error).toEqual(expect.any(String));
  });

  it("creates a room, retrieves it, and rejects its duplicate", async () => {
    const room = makeRoom();
    const created = await fetch(`${baseUrl}/api/rooms`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(room),
    });
    expect(created.status).toBe(201);

    const response = await fetch(`${baseUrl}/api/rooms/${room.id}`);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject(room);

    const listed = await fetch(`${baseUrl}/api/rooms`);
    expect(await listed.json()).toContainEqual(expect.objectContaining(room));

    const duplicate = await fetch(`${baseUrl}/api/rooms`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(room),
    });
    expect(duplicate.status).toBe(409);

    const normalizedDuplicate = await fetch(`${baseUrl}/api/rooms`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...room, id: `0${room.id}` }),
    });
    expect(normalizedDuplicate.status).toBe(409);
  });

  it("rejects a room with missing required fields", async () => {
    const response = await fetch(`${baseUrl}/api/rooms`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ floor: 2, type: "double" }),
    });
    const error = await response.json();

    expect(response.status).toBe(400);
    expect(error.error).toEqual(expect.any(String));

    const invalidId = await fetch(`${baseUrl}/api/rooms`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: "room-2", floor: 2, type: "double" }),
    });
    expect(invalidId.status).toBe(400);

    const missingType = await fetch(`${baseUrl}/api/rooms`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: "202", floor: 2 }),
    });
    expect(missingType.status).toBe(400);
  });

  it("returns 404 for an unknown room", async () => {
    const response = await fetch(`${baseUrl}/api/rooms/test-missing-${RUN}`);
    expect(response.status).toBe(404);
  });

  it("creates, retrieves and deletes a device", async () => {
    const room = makeRoom();
    const roomResponse = await fetch(`${baseUrl}/api/rooms`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(room),
    });
    expect(roomResponse.status).toBe(201);

    const device = {
      id: `test-device-${RUN}`, roomId: room.id,
      type: " HuMiDiTy ", label: "Test sensor",
    };
    const created = await fetch(`${baseUrl}/api/devices`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(device),
    });
    expect(created.status).toBe(201);

    const response = await fetch(`${baseUrl}/api/devices/${device.id}`);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ ...device, type: "humidity" });

    const duplicate = await fetch(`${baseUrl}/api/devices`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(device),
    });
    expect(duplicate.status).toBe(409);

    const deleted = await fetch(`${baseUrl}/api/devices/${device.id}`, { method: "DELETE" });
    expect([200, 204]).toContain(deleted.status);
    // Do not call .json() on a 204 response: it has no body.

    const missing = await fetch(`${baseUrl}/api/devices/${device.id}`);
    expect(missing.status).toBe(404);
  });

  it("rejects devices without a valid type or label", async () => {
    const baseDevice = { id: `invalid-device-${RUN}`, roomId: "101", label: "Sensor" };

    for (const device of [
      { ...baseDevice },
      { ...baseDevice, type: 12 },
      { id: baseDevice.id, roomId: baseDevice.roomId, type: "temperature" },
      { ...baseDevice, type: "temperature", label: " " },
    ]) {
      const response = await fetch(`${baseUrl}/api/devices`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(device),
      });
      expect(response.status).toBe(400);
    }
  });

  it("stores readings, generates an alarm, and acknowledges it", async () => {
    // Prepare a separate room and device for this test.
    const room = makeRoom();
    const roomResponse = await fetch(`${baseUrl}/api/rooms`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(room),
    });
    expect(roomResponse.status).toBe(201);

    const device = {
      id: `test-alarm-device-${RUN}`, roomId: room.id,
      type: DEVICE_TYPE, label: "Alarm test sensor",
    };
    const deviceResponse = await fetch(`${baseUrl}/api/devices`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(device),
    });
    expect(deviceResponse.status).toBe(201);

    const normal = await fetch(`${baseUrl}/api/devices/${device.id}/readings`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ value: NORMAL_VALUE, timestamp: new Date().toISOString() }),
    });
    expect(normal.status).toBe(201);

    const before = await fetch(`${baseUrl}/api/alarms`);
    const initialAlarms = await before.json();
    // Ignore alarms belonging to other devices already in the application.
    expect(initialAlarms.filter(alarm => alarm.deviceId === device.id)).toEqual([]);

    const high = await fetch(`${baseUrl}/api/devices/${device.id}/readings`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ value: ALARM_VALUE, timestamp: new Date().toISOString() }),
    });
    expect(high.status).toBe(201);

    const readingsResponse = await fetch(`${baseUrl}/api/devices/${device.id}/readings`);
    expect(readingsResponse.status).toBe(200);
    const readings = await readingsResponse.json();
    expect(readings).toContainEqual(expect.objectContaining({ deviceId: device.id, value: NORMAL_VALUE }));
    expect(readings).toContainEqual(expect.objectContaining({ deviceId: device.id, value: ALARM_VALUE }));

    const alarmsResponse = await fetch(`${baseUrl}/api/alarms`);
    const alarms = await alarmsResponse.json();
    const alarm = alarms.find(item => item.deviceId === device.id);
    expect(alarm).toMatchObject({ deviceId: device.id, acknowledged: false });

    const acknowledged = await fetch(`${baseUrl}/api/alarms/${alarm.id}/ack`, { method: "POST" });
    expect([200, 204]).toContain(acknowledged.status);

    const updatedResponse = await fetch(`${baseUrl}/api/alarms`);
    const updated = await updatedResponse.json();
    expect(updated.find(item => item.id === alarm.id).acknowledged).toBe(true);

    const invalid = await fetch(`${baseUrl}/api/devices/${device.id}/readings`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ value: "warm", timestamp: new Date().toISOString() }),
    });
    expect(invalid.status).toBe(400);
  });

  it("returns 404 for readings of an unknown device", async () => {
    const response = await fetch(`${baseUrl}/api/devices/test-missing-${RUN}/readings`);
    expect(response.status).toBe(404);
  });

  it("returns 404 when acknowledging an unknown alarm", async () => {
    const response = await fetch(`${baseUrl}/api/alarms/test-missing-${RUN}/ack`, { method: "POST" });
    expect(response.status).toBe(404);
  });
});
