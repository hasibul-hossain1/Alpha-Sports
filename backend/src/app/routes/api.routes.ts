import { Router } from "express";
import { authRouter } from "../modules/auth/auth.routes.js";
import { healthRouter } from "../modules/health/health.routes.js";

type RouteMount = {
  path: string;
  router: Router;
};

export const apiRouter: Router = Router();

const routeMounts: RouteMount[] = [
  { path: "/auth", router: authRouter },
  { path: "/health", router: healthRouter },
];

routeMounts.forEach(({ path, router }) => {
  apiRouter.use(path, router);
});
