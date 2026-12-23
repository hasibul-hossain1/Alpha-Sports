import { performance } from "node:perf_hooks";
import type { RequestHandler } from "express";

export const requestLogger: RequestHandler = (req, res, next) => {
  const startedAt = performance.now();
  const { method, path } = req;

  res.once("finish", () => {
    const durationMs = (performance.now() - startedAt).toFixed(1);
    console.info(`${method} ${path} ${res.statusCode} ${durationMs} ms`);
  });

  next();
};
