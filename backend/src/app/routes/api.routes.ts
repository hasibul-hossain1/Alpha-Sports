import { Router } from "express";
import { healthRouter } from "../modules/health/health.routes.js";

type RouteMount = {
  path: string;
  router: Router;
};

export const apiRouter: Router = Router();

const routeMounts: RouteMount[] = [
  { path: "/health", router: healthRouter },
];

routeMounts.forEach(({ path, router }) => {
  apiRouter.use(path, router);
});
