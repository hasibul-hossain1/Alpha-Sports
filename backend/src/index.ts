import "dotenv/config";
// Vercel looks for an Express import in this file to know where the server starts.
import "express";
import type { Server } from "node:http";
import { app } from "./app/app.js";
import { expireStaleBookings } from "./app/modules/booking/booking.service.js";
import { retryWaitingPayments } from "./app/modules/payment/payment.service.js";

async function bootstrap(): Promise<void> {
  const configuredPort = process.env.PORT ?? "5000";
  const port = Number(configuredPort);

  if (!/^\d+$/.test(configuredPort) || port > 65535) {
    throw new Error("Invalid PORT. Expected an integer from 0 to 65535.");
  }

  const server = await new Promise<Server>((resolve, reject) => {
    const listener = app.listen(port, (error) => {
      if (error) {
        reject(error);
        return;
      }

      resolve(listener);
    });
  });

  setInterval(() => {
    for (const job of [expireStaleBookings, retryWaitingPayments]) {
      void job().catch((error: unknown) => {
        console.error(`${job.name} failed:`, error instanceof Error ? error.name : "UnknownError");
      });
    }
  }, 60 * 1000);

  const address = server.address();
  const listeningPort = typeof address === "object" && address ? address.port : port;
  console.log(`Backend listening on port ${listeningPort}🚀
    ${process.env.NODE_ENV === "development" ? `http://localhost:${listeningPort}` : ""}`);
}

void bootstrap().catch((error: unknown) => {
  console.error("Backend startup failed:", error);
  process.exit(1);
});
