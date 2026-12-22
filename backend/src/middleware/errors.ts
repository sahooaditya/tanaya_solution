import type { ErrorRequestHandler, RequestHandler } from "express";
import { ZodError } from "zod";

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export const notFound: RequestHandler = (_req, res) => {
  res.status(404).json({ error: { message: "Route not found." } });
};

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ZodError) {
    res.status(400).json({ error: { message: "Invalid input.", fields: error.flatten().fieldErrors } });
  } else if (error instanceof HttpError) {
    res.status(error.status).json({ error: { message: error.message } });
  } else if (error?.type === "entity.parse.failed") {
    res.status(400).json({ error: { message: "Invalid JSON." } });
  } else if (error?.type === "entity.too.large") {
    res.status(413).json({ error: { message: "Request too large." } });
  } else if (error?.code === "23503" || error?.code === "23505") {
    res.status(409).json({ error: { message: "The record conflicts with an existing or referenced record." } });
  } else {
    res.status(500).json({ error: { message: "An unexpected error occurred." } });
  }
};
