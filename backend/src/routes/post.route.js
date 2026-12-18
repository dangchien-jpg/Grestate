import {
  filterPrice,
  filterArea,
  filterPostByCategory,
  filterPostByLocation,
} from "../controllers/filter.controller.js";
import {
  searchPost,
  suggestSearchPost,
} from "../controllers/search.controller.js";
import express from "express";
import renewalRoute from "./post-renewal.route.js";
import {
  createPost,
  fetchDetailPost,
  fetchPost,
  fetchPostsByUser,
  updatePost,
  deletePost,
  hidePost,
  unHidePost,
  fetchPostsByUserPublic,
} from "../controllers/post.controller.js";
import {
  uploadPostImages,
  uploadPostMedia,
} from "../middlewares/uploadPost.middleware.js";
import {
  requirePostOwner,
  validateCreatePost,
  validateUpdatePost,
} from "../middlewares/post.middleware.js";
import { protectedRoute } from "../middlewares/auth.middleware.js";

const route = express.Router();
route.post(
  "/",
  protectedRoute,
  uploadPostMedia,
  validateCreatePost,
  createPost,
);
route.get("/", fetchPost);
route.get("/me", protectedRoute, fetchPostsByUser);
route.get("/user/:profilePath", fetchPostsByUserPublic);
route.get("/search", searchPost);
route.get("/suggestions", suggestSearchPost);
route.get("/filter/price", filterPrice);
route.get("/filter/area", filterArea);
route.get("/filter/category", filterPostByCategory);
route.get("/filter/location", filterPostByLocation);
route.use("/:maTinDang/renewal", protectedRoute, renewalRoute);
route.get("/:maTinDang", fetchDetailPost);
route.put(
  "/:maTinDang",
  protectedRoute,
  requirePostOwner,
  (req, res, next) => {
    const { trangThai, ngayHetHan } = req.existingPost;
    if (trangThai === "HET_HAN" || (ngayHetHan && ngayHetHan <= new Date()))
      return res
        .status(409)
        .json({
          message:
            "Tin đã hết hạn. Vui lòng đăng tin mới nếu muốn thay đổi nội dung.",
        });
    return next();
  },
  uploadPostImages,
  validateUpdatePost,
  updatePost,
);
route.patch("/:maTinDang/hide", protectedRoute, hidePost);
route.patch("/:maTinDang/unhide", protectedRoute, unHidePost);
route.delete("/:maTinDang", protectedRoute, requirePostOwner, deletePost);
export default route;
