import express from "express";
import {
  getAllMessages,
  sendMessage,
} from "../controller/messageController.js";
import { isAuthorized, isStaffAuthenticated } from "../middlewares/auth.js";
import { formLimiter } from "../middlewares/rateLimit.js";
const router = express.Router();

router.post("/send", formLimiter, sendMessage);
router.get("/getall", isStaffAuthenticated, isAuthorized("Admin", "Receptionist"), getAllMessages);

export default router;
