// The turf runs on Dhaka time, whatever the visitor's own timezone is.
// A plain date is a Dhaka calendar date written as YYYY-MM-DD.
const timeZone = "Asia/Dhaka";
const dayMs = 24 * 60 * 60 * 1000;

const isoDate = new Intl.DateTimeFormat("en-CA", { timeZone });
const shortDate = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const longDate = new Intl.DateTimeFormat("en-GB", { dateStyle: "full", timeZone: "UTC" });
const clock = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone });
const clock24 = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone });

export function getDhakaDate(value: string | Date): string {
  return isoDate.format(new Date(value));
}

// The current day at the turf. A field that is open past midnight is still on the day it opened until it closes.
export function getBusinessDate(now: number, hours?: { openTime: string; closeTime: string }): string {
  const date = getDhakaDate(new Date(now));
  if (!hours) return date;
  const closesNextDay = hours.closeTime <= hours.openTime;
  return closesNextDay && clock24.format(now) < hours.closeTime.slice(0, 5) ? addDays(date, -1) : date;
}

export function isDate(value: string | null | undefined): value is string {
  return /^\d{4}-\d{2}-\d{2}$/.test(value ?? "") && !Number.isNaN(Date.parse(value ?? ""));
}

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(date) + days * dayMs).toISOString().slice(0, 10);
}

// "Fri 25 Dec"
export function formatDate(date: string): string {
  return shortDate.format(new Date(date)).replace(",", "");
}

// "Friday 25 December 2026"
export function formatLongDate(date: string): string {
  return longDate.format(new Date(date)).replace(",", "");
}

// "6:00 PM", from a timestamp
export function formatTime(timestamp: string): string {
  return clock.format(new Date(timestamp));
}

// The hour of the day at the turf, from a timestamp: 17.5 for 5:30 PM.
export function getHour(timestamp: string): number {
  const [hours, minutes] = clock24.format(new Date(timestamp)).split(":").map(Number);
  return hours + minutes / 60;
}

// "6:00 PM", from a time of day such as "18:00". 12:00 AM is easy to misread, so it is "midnight".
export function formatTimeOfDay(time: string): string {
  if (time.startsWith("00:00")) return "midnight";
  return formatTime(`2026-01-01T${time.slice(0, 5)}:00+06:00`);
}

// Reads what a date and time input gives, such as "2026-12-25T18:00", as Dhaka time.
export function toTimestamp(dateTime: string): string {
  return new Date(`${dateTime.slice(0, 16)}:00+06:00`).toISOString();
}

// "Fri 25 Dec, 6:00 PM"
export function formatDateTime(timestamp: string): string {
  return `${formatDate(getDhakaDate(timestamp))}, ${formatTime(timestamp)}`;
}
