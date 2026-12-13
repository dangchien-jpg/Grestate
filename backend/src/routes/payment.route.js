import express from "express";
import {
  getPaymentInfo, getPaymentStatus, handleSePayWebhook, getPostPackages,
  getPostingBenefits,
} from "../controllers/payment.controller.js";
import { protectedRoute } from "../middlewares/auth.middleware.js";

const route = express.Router();

route.get("/packages", getPostPackages);
route.get("/benefits", protectedRoute, getPostingBenefits);

route.post("/sepay/webhook", handleSePayWebhook);
route.get("/packages/:id/qr", protectedRoute, getPaymentInfo);
route.get("/packages/:id/status", protectedRoute, getPaymentStatus);

export default route;
