
import express from "express";
import { createProxyMiddleware } from "http-proxy-middleware";

const app = express();
const PORT = process.env.PORT || 8080;

// Serve frontend files
app.use(express.static("public"));

// Serve pictures
app.use("/pictures", express.static("src/pictures"));

// Rooms Service
app.use(
  "/api/rooms",
  createProxyMiddleware({
    target: "http://localhost:3001",
    changeOrigin: true,
    pathRewrite: (path, req) => req.originalUrl,
  })
);

// Devices Service
app.use(
  "/api/devices",
  createProxyMiddleware({
    target: "http://localhost:3002",
    changeOrigin: true,
    pathRewrite: (path, req) => req.originalUrl,
  })
);

// Alarms Service
app.use(
  "/api/alarms",
  createProxyMiddleware({
    target: "http://localhost:3003",
    changeOrigin: true,
    pathRewrite: (path, req) => req.originalUrl,
  })
);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: "Not found" });
});

// Start proxy
app.listen(PORT, () => {
  console.log(`Reverse Proxy running at http://localhost:${PORT}`);
});
