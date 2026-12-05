import express from "express";
import { demoInfo, demoLogin } from "../controller/demoController.js";
import { loginLimiter } from "../middlewares/rateLimit.js";

const router = express.Router();
router.get("/", demoInfo);
router.post("/login", loginLimiter, demoLogin);

export default router;
