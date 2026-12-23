import type { Response } from "express";

type ResponseError = {
  code: string;
  details?: { field: string; message: string }[];
};

type ResponseBody<Data> = {
  statusCode: number;
  message: string;
} & (
  | { success: true; data: Data }
  | { success: false; error: ResponseError }
);

export function sendResponse<Data>(res: Response, response: ResponseBody<Data>): void {
  res.status(response.statusCode).json(response);
}
