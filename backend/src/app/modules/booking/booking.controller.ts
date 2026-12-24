import { StatusCodes } from "http-status-codes";
import type { AuthHandler, AuthLocals } from "../../middleware/authMiddleware.js";
import { catchAsync, type ApiHandler } from "../../utils/catchAsync.js";
import { sendResponse } from "../../utils/sendResponse.js";
import * as bookingService from "./booking.service.js";
import {
  availabilitySchema,
  bookingParamsSchema,
  cancelBookingSchema,
  createBookingSchema,
  listBookingsSchema,
  manageBookingsSchema,
} from "./booking.validation.js";

export const getAvailability: ApiHandler = catchAsync(async (req, res) => {
  const { date } = availabilitySchema.parse(req.query);
  const availability = await bookingService.getAvailability(date);
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Availability retrieved.",
    data: { date, ...availability },
  });
});

export const createBooking: AuthHandler = catchAsync<AuthLocals>(async (req, res) => {
  const input = createBookingSchema.parse(req.body);
  const booking = await bookingService.createBooking(input, res.locals.authUser);
  sendResponse(res, {
    statusCode: StatusCodes.CREATED,
    success: true,
    message: "Booking created.",
    data: { booking },
  });
});

export const listMyBookings: AuthHandler = catchAsync<AuthLocals>(async (req, res) => {
  const input = listBookingsSchema.parse(req.query);
  const result = await bookingService.listBookings(input, res.locals.authUser.id);
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Bookings retrieved.",
    data: result,
  });
});

export const listBookingsForManagement: AuthHandler = catchAsync<AuthLocals>(async (req, res) => {
  const input = manageBookingsSchema.parse(req.query);
  const result = await bookingService.listBookings(input);
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Bookings retrieved.",
    data: result,
  });
});

export const getBooking: AuthHandler = catchAsync<AuthLocals>(async (req, res) => {
  const { bookingId } = bookingParamsSchema.parse(req.params);
  const booking = await bookingService.getBookingDetails(bookingId, res.locals.authUser);
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Booking retrieved.",
    data: { booking },
  });
});

export const confirmBooking: AuthHandler = catchAsync<AuthLocals>(async (req, res) => {
  const { bookingId } = bookingParamsSchema.parse(req.params);
  const booking = await bookingService.confirmBooking(bookingId);
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Booking confirmed.",
    data: { booking },
  });
});

export const completeBooking: AuthHandler = catchAsync<AuthLocals>(async (req, res) => {
  const { bookingId } = bookingParamsSchema.parse(req.params);
  const booking = await bookingService.completeBooking(bookingId);
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Booking completed.",
    data: { booking },
  });
});

export const cancelBooking: AuthHandler = catchAsync<AuthLocals>(async (req, res) => {
  const { bookingId } = bookingParamsSchema.parse(req.params);
  const input = cancelBookingSchema.parse(req.body ?? {});
  const booking = await bookingService.cancelBooking(bookingId, input, res.locals.authUser);
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Booking cancelled.",
    data: { booking },
  });
});
