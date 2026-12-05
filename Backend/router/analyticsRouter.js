import express from "express";
import { getActivity, getOverview } from "../controller/analyticsController.js";
import { isAuthorized, isStaffAuthenticated } from "../middlewares/auth.js";

const router = express.Router();

// Clinic-wide numbers and the activity log are for Admins only.
router.get("/overview", isStaffAuthenticated, isAuthorized("Admin"), getOverview);
router.get("/activity", isStaffAuthenticated, isAuthorized("Admin"), getActivity);

export default router;
