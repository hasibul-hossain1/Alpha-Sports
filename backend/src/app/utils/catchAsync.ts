import type { Request, RequestHandler } from "express";

export type ApiHandler<Locals extends Record<string, unknown> = Record<string, unknown>> =
  RequestHandler<Request["params"], unknown, unknown, Request["query"], Locals>;

type AsyncHandler<Locals extends Record<string, unknown>> = (
  ...args: Parameters<ApiHandler<Locals>>
) => Promise<unknown>;

export function catchAsync<Locals extends Record<string, unknown> = Record<string, unknown>>(
  handler: AsyncHandler<Locals>,
): ApiHandler<Locals> {
  return (req, res, next) => {
    void handler(req, res, next).catch(next);
  };
}
