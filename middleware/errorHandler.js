const mongoose = require("mongoose");

const errorHandler = (error, req, res, next) => {
  if (res.headersSent) return next(error);

  let statusCode = Number(error.statusCode || error.status) || 500;
  let message = error.message || "An unexpected server error occurred.";
  let errors;

  if (error.type === "entity.parse.failed") {
    statusCode = 400;
    message = "Request body contains invalid JSON.";
  } else if (error.type === "entity.too.large") {
    statusCode = 413;
    message = "Request body is too large.";
  } else if (error.message === "Origin is not allowed by CORS.") {
    statusCode = 403;
    message = "This origin is not allowed to access the API.";
  } else if (error instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    message = "Request data failed validation.";
    errors = Object.values(error.errors).map((item) => ({
      field: item.path,
      message: item.message,
    }));
  } else if (error instanceof mongoose.Error.CastError) {
    statusCode = 400;
    message = "A supplied identifier or value is invalid.";
  } else if (error && error.code === 11000) {
    statusCode = 409;
    message = "A record with the supplied unique value already exists.";
  } else if (
    error instanceof SyntaxError &&
    error.status === 400 &&
    "body" in error
  ) {
    statusCode = 400;
    message = "Request body contains invalid JSON.";
  }

  if (statusCode < 400 || statusCode > 599) statusCode = 500;
  if (statusCode >= 500) {
    console.error("API error:", {
      requestId: req.requestId,
      method: req.method,
      path: req.originalUrl,
      message: error.message,
      stack: process.env.NODE_ENV === "development" ? error.stack : undefined,
    });
    message = "An unexpected server error occurred.";
  }

  const response = {
    success: false,
    message,
    requestId: req.requestId,
  };
  if (errors) response.errors = errors;
  return res.status(statusCode).json(response);
};

module.exports = errorHandler;
