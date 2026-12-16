const config = require("../config/env");
const { sendError } = require("../utils/apiResponse");

const errorHandler = (err, req, res, next) => {
  console.error(`[API Error] ${req.method} ${req.originalUrl}:`, err);

  // Handle PostgreSQL unique violation (e.g., double booking or duplicate code)
  if (err.code === "23505") {
    if (
      err.message &&
      err.message.includes("idx_prevent_doctor_double_booking")
    ) {
      return sendError(
        res,
        "This doctor already has an active appointment booked for the selected date and time slot.",
        409,
      );
    }
    return sendError(
      res,
      "A record with this unique identifier already exists.",
      409,
    );
  }

  const statusCode = err.statusCode || 500;
  const message =
    config.nodeEnv === "production" && statusCode === 500
      ? "An unexpected server error occurred."
      : err.message || "Internal Server Error";

  return sendError(res, message, statusCode);
};

module.exports = { errorHandler };
