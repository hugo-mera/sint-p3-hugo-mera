import { Router } from "express";
import { acknowledgeAlarm, listAlarms } from "../services/alarmsStore.js";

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
    res.json(await listAlarms());
  } catch (error) {
    handleStoreError(error, res, next);
  }
});

router.post("/:alarmId/ack", async (req, res, next) => {
  try {
    res.json(await acknowledgeAlarm(req.params.alarmId));
  } catch (error) {
    handleStoreError(error, res, next);
  }
});

export default router;
