import { Router } from "express";
import {
  getRenewalInfo,
  createRenewalQR,
  getRenewalStatus,
  confirmRenewal,
  handleRenewalError,
} from "../controllers/post-renewal.controller.js";

const route = Router({ mergeParams: true });
route.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
route.get("/", getRenewalInfo);
route.post("/qr", createRenewalQR);
route.get("/status", getRenewalStatus);
route.post("/confirm", confirmRenewal);
route.use(handleRenewalError);

export default route;
