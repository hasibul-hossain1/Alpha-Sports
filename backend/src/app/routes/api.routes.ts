import { Router } from "express";
import { authRouter } from "../modules/auth/auth.routes.js";
import { blockedSlotRouter } from "../modules/blockedSlot/blockedSlot.routes.js";
import { bookingRouter } from "../modules/booking/booking.routes.js";
import { fieldRouter } from "../modules/field/field.routes.js";
import { healthRouter } from "../modules/health/health.routes.js";
import { paymentRouter } from "../modules/payment/payment.routes.js";
import { pricingRuleRouter } from "../modules/pricingRule/pricingRule.routes.js";
import { reportRouter } from "../modules/report/report.routes.js";
import { slotRouter } from "../modules/slot/slot.routes.js";
import { sportRouter } from "../modules/sport/sport.routes.js";
import { userRouter } from "../modules/user/user.routes.js";

type RouteMount = {
  path: string;
  router: Router;
};

export const apiRouter: Router = Router();

const routeMounts: RouteMount[] = [
  { path: "/auth", router: authRouter },
  { path: "/blocked-slots", router: blockedSlotRouter },
  { path: "/bookings", router: bookingRouter },
  { path: "/field", router: fieldRouter },
  { path: "/health", router: healthRouter },
  { path: "/payments", router: paymentRouter },
  { path: "/pricing-rules", router: pricingRuleRouter },
  { path: "/reports", router: reportRouter },
  { path: "/slots", router: slotRouter },
  { path: "/sports", router: sportRouter },
  { path: "/users", router: userRouter },
];

routeMounts.forEach(({ path, router }) => {
  apiRouter.use(path, router);
});
