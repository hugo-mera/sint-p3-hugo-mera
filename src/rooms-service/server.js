
import express from "express";
import roomsRouter from "../routes/rooms.js";

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(express.json());

// Rooms API
app.use("/api/rooms", roomsRouter);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: "Not found" });
});

// Start server
app.listen(PORT, () => {
  console.log(`Rooms Service running at http://localhost:${PORT}`);
});
