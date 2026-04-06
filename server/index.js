require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const analyzeRoute = require("./routes/analyze");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: "50mb" }));

// Routes
app.use("/api", analyzeRoute);

// Health check
app.get("/api/health", (req, res) => {
  const hasKey =
    !!process.env.ELEVENLABS_API_KEY &&
    process.env.ELEVENLABS_API_KEY !== "your_api_key_here";
  const baseUrl =
    process.env.ELEVENLABS_API_BASE_URL || "https://api.elevenlabs.io";
  res.json({
    status: "ok",
    elevenlabs_configured: hasKey,
    api_base_url: baseUrl,
  });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  if (
    !process.env.ELEVENLABS_API_KEY ||
    process.env.ELEVENLABS_API_KEY === "your_api_key_here"
  ) {
    console.warn("⚠️  ELEVENLABS_API_KEY not set. Copy .env.example to .env and add your key.");
  }
});
