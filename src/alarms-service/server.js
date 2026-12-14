
import express from "express";
import alarmsRouter from "../routes/alarms.js";

const app = express();
const PORT = process.env.PORT || 3003;

// Middleware
app.use(express.json());

// Alarms API
app.use("/api/alarms", alarmsRouter);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: "Not found" });
});

// Start server
app.listen(PORT, () => {
  console.log(`Alarms Service running at http://localhost:${PORT}`);
});
