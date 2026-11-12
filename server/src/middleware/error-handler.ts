import type { ErrorRequestHandler, RequestHandler } from "express";

export const notFoundHandler: RequestHandler = (req, res) => {
  res.status(404).json({
    error: "ROUTE_NOT_FOUND",
    path: req.path
  });
};

export const errorHandler: ErrorRequestHandler = (
  error,
  req,
  res,
  next
) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  // Log the error on the server; do not expose stack traces to clients.
  console.error("Request failed:", error);

  res.status(500).json({
    error: "INTERNAL_SERVER_ERROR"
  });
};