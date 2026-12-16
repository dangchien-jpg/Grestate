import express from "express";
import {
  requirePromotionAdmin,
  fetchPromotions,
  fetchPromotionDetail,
  createPromotion,
  updatePromotion,
  setPromotionStatus,
  handlePromotionError,
} from "../controllers/admin-promotion.controller.js";

const route = express.Router();
route.use(requirePromotionAdmin);
route.get("/", fetchPromotions);
route.get("/:maUuDai", fetchPromotionDetail);
route.post("/", createPromotion);
route.put("/:maUuDai", updatePromotion);
route.patch("/:maUuDai/status", setPromotionStatus);
route.use(handlePromotionError);

export default route;
