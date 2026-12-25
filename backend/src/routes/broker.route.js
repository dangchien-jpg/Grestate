import { Router } from "express";
import {
  getBrokerEligibility,
  submitBrokerApplication,
} from "../controllers/broker.controller.js";
import { receiveBrokerFiles } from "../middlewares/uploadBroker.middleware.js";
import {
  listBrokerApplications,
  getBrokerApplication,
  approveBroker,
  rejectBroker,
  revokeBroker,
} from "../controllers/admin-broker.controller.js";

const route = Router();
route.get("/eligibility", getBrokerEligibility);
route.post("/", receiveBrokerFiles, submitBrokerApplication);
route.use("/admin", (req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  if (req.user?.maVaiTro !== 2)
    return res
      .status(403)
      .json({ message: "Chỉ quản trị viên được xử lý hồ sơ môi giới" });
  next();
});
route.get("/admin", listBrokerApplications);
route.get("/admin/:id", getBrokerApplication);
route.put("/admin/:id/approve", approveBroker);
route.put("/admin/:id/reject", rejectBroker);
route.put("/admin/:id/revoke", revokeBroker);
export default route;
