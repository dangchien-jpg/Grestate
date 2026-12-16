import express from "express";
import {
  fetchCensorPosts,
  fetchCensorPostDetail,
  acceptPost,
  rejectPost,
} from "../controllers/admin-censor-post.controller.js";

import {
  fetchDashboardQueue, fetchDashboardActivity, fetchDashboardPeriod, fetchDashboardRejections,
  fetchDashboardOverview,
  fetchDashboardPostTrend,
  fetchDashboardPostStatuses,
  fetchDashboardTopLocations,
} from "../controllers/admin-dashboard.controller.js";

import {
  fetchActiveUsers,
  fetchBlockedUsers,
  blockUser,
  unblockUser,
} from "../controllers/admin-manager-user.controller.js";

import { fetchCategories, createCategory, updateCategory, deleteCategory } from "../controllers/category.controller.js";
import { fetchLegalDocuments, createLegalDocument, updateLegalDocument, deleteLegalDocument } from "../controllers/legal-document.controller.js";

import {
  requirePackageAdmin,
  fetchPackages,
  createPackage,
  updatePackage,
  deletePackage,
} from "../controllers/admin-manager-pakages.controller.js";

import promotionRoute from "./admin-promotion.route.js";

const route = express.Router();
route.use("/promotions", promotionRoute);

route.get("/packages", requirePackageAdmin, fetchPackages);
route.post("/packages", requirePackageAdmin, createPackage);
route.put("/packages/:maGoiTinDang", requirePackageAdmin, updatePackage);
route.delete("/packages/:maGoiTinDang", requirePackageAdmin, deletePackage);

route.get("/dashboard/queue", fetchDashboardQueue);
route.get("/dashboard/activity", fetchDashboardActivity);
route.get("/dashboard/period", fetchDashboardPeriod);
route.get("/dashboard/rejections", fetchDashboardRejections);
route.get("/dashboard/overview", fetchDashboardOverview);
route.get("/dashboard/post-trend", fetchDashboardPostTrend);
route.get("/dashboard/post-statuses", fetchDashboardPostStatuses);
route.get("/dashboard/top-locations", fetchDashboardTopLocations);

route.get("/posts", fetchCensorPosts);
route.get("/posts/:maTinDang", fetchCensorPostDetail);

route.put("/accept-post/:maTinDang", acceptPost);
route.put("/reject-post/:maTinDang", rejectPost);

route.get("/users/active", fetchActiveUsers);
route.get("/users/blocked", fetchBlockedUsers);
route.put("/users/:maNguoiDung/block", blockUser);
route.put("/users/:maNguoiDung/unblock", unblockUser);

route.get("/categories", fetchCategories);
route.post("/categories", createCategory);
route.put("/categories/:maLoaiBatDongSan", updateCategory);
route.delete("/categories/:maLoaiBatDongSan", deleteCategory);

route.get("/legal-documents", fetchLegalDocuments);
route.post("/legal-documents", createLegalDocument);
route.put("/legal-documents/:maGiayTo", updateLegalDocument);
route.delete("/legal-documents/:maGiayTo", deleteLegalDocument);

export default route;




