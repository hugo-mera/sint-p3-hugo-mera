
import express from "express";
import devicesRouter from "../routes/devices.js";

const app = express();
const PORT = process.env.PORT || 3002;

// Middleware
app.use(express.json());

// Devices API
app.use("/api/devices", devicesRouter);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: "Not found" });
});

// Start server
app.listen(PORT, () => {
  console.log(`Devices Service running at http://localhost:${PORT}`);
});
