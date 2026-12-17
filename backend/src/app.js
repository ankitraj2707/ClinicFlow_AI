const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const config = require("./config/env");
const { apiLimiter } = require("./middleware/rateLimit.middleware");
const { errorHandler } = require("./middleware/error.middleware");
const routes = require("./routes");

const app = express();

// Security & HTTP headers
app.use(helmet());
app.use(
  cors({
    origin: [
      "http://localhost:5173",
      "https://clinic-flow-ai-ten.vercel.app",
      process.env.FRONTEND_URL,
    ].filter(Boolean),
    credentials: true,
  }),
);
// Logging & Rate limiting
app.use(morgan(config.nodeEnv === "production" ? "combined" : "dev"));
app.use("/api", apiLimiter);

// Body parsing
app.use(express.json({ limit: "5mb" }));
app.use(express.urlencoded({ extended: true }));

// API Routes
app.use("/api", routes);

// 404 Handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found`,
  });
});

// Centralized Error Handler
app.use(errorHandler);

module.exports = app;
