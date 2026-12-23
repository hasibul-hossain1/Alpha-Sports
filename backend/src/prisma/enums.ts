import { db } from "./db.js";

export const UserRole = db.enums.public.UserRole.members;
export type UserRole = (typeof db.enums.public.UserRole)["Value"];

export const UserStatus = db.enums.public.UserStatus.members;
export type UserStatus = (typeof db.enums.public.UserStatus)["Value"];

export const BookingStatus = db.enums.public.BookingStatus.members;
export type BookingStatus = (typeof db.enums.public.BookingStatus)["Value"];

export const PaymentMethod = db.enums.public.PaymentMethod.members;
export type PaymentMethod = (typeof db.enums.public.PaymentMethod)["Value"];

export const PaymentType = db.enums.public.PaymentType.members;
export type PaymentType = (typeof db.enums.public.PaymentType)["Value"];

export const PaymentStatus = db.enums.public.PaymentStatus.members;
export type PaymentStatus = (typeof db.enums.public.PaymentStatus)["Value"];
