import { db } from "./db.js";

const { enums } = db;

export const UserRole = enums.public.UserRole.members;
export type UserRole = (typeof enums.public.UserRole)["Value"];

export const UserStatus = enums.public.UserStatus.members;
export type UserStatus = (typeof enums.public.UserStatus)["Value"];

export const BookingStatus = enums.public.BookingStatus.members;
export type BookingStatus = (typeof enums.public.BookingStatus)["Value"];

export const PaymentMethod = enums.public.PaymentMethod.members;
export type PaymentMethod = (typeof enums.public.PaymentMethod)["Value"];

export const PaymentType = enums.public.PaymentType.members;
export type PaymentType = (typeof enums.public.PaymentType)["Value"];

export const PaymentStatus = enums.public.PaymentStatus.members;
export type PaymentStatus = (typeof enums.public.PaymentStatus)["Value"];
