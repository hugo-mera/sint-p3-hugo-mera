import { Router } from "express";
import { addRoom, deleteRoom, getRoom, listRooms } from "../services/roomStore.js";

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
    res.json(await listRooms());
  } catch (error) {
    handleStoreError(error, res, next);
  }
});


router.post("/", async (req, res, next) => {
  try {
    res.status(201).json(await addRoom(req.body));
  } catch (error) {
    handleStoreError(error, res, next);
  }
});

router.delete("/:roomId", async (req, res, next) => {
  try {
    await deleteRoom(req.params.roomId);
    res.status(204).end();
  } catch (error) {
    handleStoreError(error, res, next);
  }
});

router.get("/:roomId", async (req, res, next) => {
  try {
    res.json(await getRoom(req.params.roomId));
  } catch (error) {
    handleStoreError(error, res, next);
  }
});

export default router;
