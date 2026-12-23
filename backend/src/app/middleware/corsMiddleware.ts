import type { RequestHandler } from "express";
import { StatusCodes } from "http-status-codes";
import { getFrontendUrl } from "../utils/getFrontendUrl.js";

// Sign-in uses bearer tokens, not cookies, so credentials are not allowed across origins.
export const corsMiddleware: RequestHandler = (req, res, next) => {
  res.vary("Origin");
  const origin = req.get("Origin");
  if (origin && origin === getFrontendUrl()?.origin) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    if (req.method === "OPTIONS" && req.get("Access-Control-Request-Method")) {
      res.setHeader("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE");
      res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");
      res.setHeader("Access-Control-Max-Age", "600");
      res.status(StatusCodes.NO_CONTENT).end();
      return;
    }
  }
  next();
};
