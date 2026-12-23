import express, { type Express } from "express";
import { StatusCodes } from "http-status-codes";
import { AppError } from "./errors/AppError.js";
import { corsMiddleware } from "./middleware/corsMiddleware.js";
import { globalErrorHandler } from "./middleware/globalErrorHandler.js";
import { requestLogger } from "./middleware/request-logger.middleware.js";
import { apiRouter } from "./routes/api.routes.js";

export const app: Express = express();

app.disable("x-powered-by");

if (process.env.NODE_ENV === "development") {
  app.use(requestLogger);
}

app.use(corsMiddleware);
app.use(express.json());
app.get("/", (_req, res) => {
  res.send("Welcome to the Alpha Sports API!");
});
app.use("/api/v1", apiRouter);
app.use((_req, _res, next) => {
  next(new AppError(StatusCodes.NOT_FOUND, "NOT_FOUND", "Route not found."));
});
app.use(globalErrorHandler);
