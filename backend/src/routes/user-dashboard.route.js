import express from "express";
import {
  getPostStatistics,
  getPaymentStatistics,
  getPaymentHistory,
  getPaymentDetail,
} from "../controllers/user-dashboard.controller.js";

const route = express.Router();

route.get("/posts/statistics", getPostStatistics);
route.get("/payments/statistics", getPaymentStatistics);
route.get("/payments/history", getPaymentHistory);
route.get("/payments/history/:id", getPaymentDetail);

export default route;
