import express, { type Express } from "express";
import { apiRouter } from "./routes/api.routes.js";

export const app: Express = express();

app.disable("x-powered-by");
app.use(express.json());
app.get("/", (_req, res) => {
  res.send("Welcome to the Alpha Sports API!");
});
app.use("/api/v1", apiRouter);
