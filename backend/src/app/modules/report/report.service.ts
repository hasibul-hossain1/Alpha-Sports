import { and } from "@prisma/orm-postgres/orm-client";
import { db } from "../../../prisma/db.js";
import { BookingStatus, PaymentStatus, PaymentType } from "../../../prisma/enums.js";
import { dayMs, getBusinessDate, getBusinessDay } from "../../utils/businessTime.js";
import { bookingFields, withCurrentStatus } from "../booking/booking.service.js";
import { getBalance } from "../payment/paymentRules.js";
import { getField } from "../slot/slot.service.js";
import type { ReportInput } from "./report.validation.js";

type Money = { received: number; refunded: number; net: number };
type Report = ReportInput & {
  bookings: {
    total: number;
    byStatus: Record<BookingStatus, number>;
    // Confirmed and completed bookings only.
    value: number;
    dueLeft: number;
  };
  money: Money & { byChannel: ({ channel: string } & Money)[] };
  sports: { name: string; bookings: number; value: number }[];
  days: ({ date: string; bookings: number } & Money)[];
};

function noMoney(): Money {
  return { received: 0, refunded: 0, net: 0 };
}

function addPayment(money: Money, payment: { type: PaymentType; amount: number }): void {
  if (payment.type === PaymentType.Refund) money.refunded += payment.amount;
  else money.received += payment.amount;
  money.net = money.received - money.refunded;
}

function getOrAdd<Value>(map: Map<string, Value>, key: string, create: () => Value): Value {
  const value = map.get(key) ?? create();
  map.set(key, value);
  return value;
}

// Bookings count on the day they are played. Money counts on the day its payment was recorded.
export async function getReport({ from, to }: ReportInput): Promise<Report> {
  const { openTime } = await getField();
  const { startAt } = getBusinessDay(from, openTime);
  const { endAt } = getBusinessDay(to, openTime);

  const [bookings, payments] = await Promise.all([
    db.orm.public.Booking
      .where((booking) => and(booking.startAt.gte(startAt), booking.startAt.lt(endAt)))
      .select(...bookingFields)
      .include("sport", (sport) => sport.select("name"))
      .include("payments", (rows) => rows.select("type", "status", "amount"))
      .all(),
    db.orm.public.Payment
      .where((payment) => and(
        payment.status.eq(PaymentStatus.Paid),
        payment.createdAt.gte(startAt),
        payment.createdAt.lt(endAt),
      ))
      .select("type", "amount", "method", "paymentProvider", "createdAt")
      .all(),
  ]);

  const newDay = () => ({ bookings: 0, ...noMoney() });
  const days = new Map<string, { bookings: number } & Money>();
  for (let time = Date.parse(from); time <= Date.parse(to); time += dayMs) {
    days.set(new Date(time).toISOString().slice(0, 10), newDay());
  }

  const byStatus: Record<BookingStatus, number> = {
    Pending: 0,
    Confirmed: 0,
    Completed: 0,
    Cancelled: 0,
    Expired: 0,
  };
  const sports = new Map<string, { bookings: number; value: number }>();
  let value = 0;
  let dueLeft = 0;
  for (const row of bookings) {
    const booking = withCurrentStatus(row);
    byStatus[booking.status] += 1;
    if (booking.status !== BookingStatus.Confirmed && booking.status !== BookingStatus.Completed) continue;

    value += booking.totalAmount;
    dueLeft += getBalance(booking, booking.payments).dueLeft;
    getOrAdd(days, getBusinessDate(booking.startAt, openTime), newDay).bookings += 1;
    const sport = getOrAdd(sports, booking.sport?.name ?? "Unknown", () => ({ bookings: 0, value: 0 }));
    sport.bookings += 1;
    sport.value += booking.totalAmount;
  }

  const money = noMoney();
  const channels = new Map<string, Money>();
  for (const payment of payments) {
    addPayment(money, payment);
    addPayment(getOrAdd(channels, payment.paymentProvider ?? payment.method, noMoney), payment);
    addPayment(getOrAdd(days, getBusinessDate(payment.createdAt, openTime), newDay), payment);
  }

  return {
    from,
    to,
    bookings: { total: bookings.length, byStatus, value, dueLeft },
    money: { ...money, byChannel: [...channels].map(([channel, totals]) => ({ channel, ...totals })) },
    sports: [...sports]
      .map(([name, totals]) => ({ name, ...totals }))
      .sort((a, b) => b.bookings - a.bookings || a.name.localeCompare(b.name)),
    days: [...days].map(([date, totals]) => ({ date, ...totals })),
  };
}
