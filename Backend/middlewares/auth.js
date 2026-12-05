import { User } from "../models/userSchema.js";
import { catchAsyncErrors } from "./catchAsyncErrors.js";
import ErrorHandler from "./error.js";
import jwt from "jsonwebtoken";
import { STAFF_ROLES } from "../utils/jwtToken.js";
import { DEMO_DOMAIN, demoAccounts } from "../seed/accounts.js";

// The token from the "Authorization: Bearer <token>" header. Browsers use the
// cookie; the mobile app (which has no cookie jar shared with a website) sends this.
const bearerToken = (req) => {
  const header = req.get("authorization") || "";
  return header.startsWith("Bearer ") ? header.slice(7).trim() : null;
};

// Step 1, "who are you?": read the login cookie (or bearer token), verify the JWT, load the user.
// A patient token used on a staff route still fails in step 2 (wrong role).
const authenticate = (cookieName) =>
  catchAsyncErrors(async (req, res, next) => {
    const token = req.cookies[cookieName] || bearerToken(req);
    if (!token) {
      return next(new ErrorHandler("Please log in to continue", 401));
    }
    const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);
    const user = await User.findById(decoded.id);
    if (!user) {
      return next(new ErrorHandler("This account no longer exists. Please log in again", 401));
    }
    req.user = user;
    next();
  });

// Step 2, "are you allowed?": the user's role must be one of `roles`.
export const isAuthorized = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return next(
        new ErrorHandler(`${req.user.role} is not allowed to access this resource`, 403)
      );
    }
    next();
  };
};

// Ready-made combinations used in the routers. Express runs the array in order.
export const isPatientAuthenticated = [authenticate("patientToken"), isAuthorized("Patient")];
export const isStaffAuthenticated = [authenticate("staffToken"), isAuthorized(...STAFF_ROLES)];

// Public demo: the shared demo accounts can try almost everything, but not
// actions that would spoil the demo for the next visitor (deleting records,
// creating staff, changing schedules). The real owner Admin is unaffected.
export const blockInDemo = (req, res, next) => {
  const email = req.user?.email || "";
  const isDemoAccount =
    email.endsWith(DEMO_DOMAIN) || Object.values(demoAccounts()).some((e) => e.toLowerCase() === email);
  if (process.env.DEMO_MODE === "true" && isDemoAccount) {
    return next(new ErrorHandler("This action is turned off in the public demo", 403));
  }
  next();
};
