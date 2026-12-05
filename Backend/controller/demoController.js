import { catchAsyncErrors } from "../middlewares/catchAsyncErrors.js";
import ErrorHandler from "../middlewares/error.js";
import { User } from "../models/userSchema.js";
import { generateToken } from "../utils/jwtToken.js";
import { demoAccounts } from "../seed/accounts.js";

const isDemo = () => process.env.DEMO_MODE === "true";
const ROLES = ["Patient", "Doctor", "Receptionist", "Admin"];

// GET /demo: is this a public demo? The login pages show "Try as ..." buttons if so.
export const demoInfo = (req, res) => {
  res.status(200).json({ success: true, enabled: isDemo(), roles: isDemo() ? ROLES : [] });
};

// POST /demo/login { role }: one-click login as the shared demo account for that
// role. Only exists when DEMO_MODE=true; no password is ever sent to the browser.
export const demoLogin = catchAsyncErrors(async (req, res, next) => {
  if (!isDemo()) return next(new ErrorHandler("Not found", 404));
  const role = String(req.body?.role || "");
  if (!ROLES.includes(role)) return next(new ErrorHandler("Unknown demo role", 400));
  const user = await User.findOne({ email: demoAccounts()[role].toLowerCase(), role });
  if (!user) return next(new ErrorHandler("Demo account not ready yet. Try again in a minute", 503));
  generateToken(user, `Welcome! You're exploring the demo as a ${role.toLowerCase()}`, 200, res);
});
