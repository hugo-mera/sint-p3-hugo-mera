import { Router } from "express";
import {
  addDevice,
  addReading,
  deleteDevice,
  getDevice,
  listDeviceReadings,
  listDevices,
} from "../services/devicesStore.js";

const router = Router();

function handleStoreError(error, res, next) {
  if (Number.isInteger(error.status)) {
    res.status(error.status).json({ error: error.message });
  } else {
    next(error);
  }
}

router.get("/", async (req, res, next) => {
  try {
    res.json(await listDevices());
  } catch (error) {
    handleStoreError(error, res, next);
  }
});

router.post("/", async (req, res, next) => {
  try {
    res.status(201).json(await addDevice(req.body));
  } catch (error) {
    handleStoreError(error, res, next);
  }
});

router.get("/:deviceId", async (req, res, next) => {
  try {
    res.json(await getDevice(req.params.deviceId));
  } catch (error) {
    handleStoreError(error, res, next);
  }
});

router.delete("/:deviceId", async (req, res, next) => {
  try {
    await deleteDevice(req.params.deviceId);
    res.status(204).end();
  } catch (error) {
    handleStoreError(error, res, next);
  }
});

router.get("/:deviceId/readings", async (req, res, next) => {
  try {
    res.json(await listDeviceReadings(req.params.deviceId));
  } catch (error) {
    handleStoreError(error, res, next);
  }
});

router.post("/:deviceId/readings", async (req, res, next) => {
  try {
    res.status(201).json(await addReading(req.params.deviceId, req.body));
  } catch (error) {
    handleStoreError(error, res, next);
  }
});

export default router;
