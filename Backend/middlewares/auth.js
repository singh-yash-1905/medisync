import { User } from "../models/userSchema.js";
import { catchAsyncErrors } from "./catchAsyncErrors.js";
import ErrorHandler from "./error.js";
import jwt from "jsonwebtoken";
import { STAFF_ROLES } from "../utils/jwtToken.js";

// Step 1, "who are you?": read the login cookie, verify the JWT, load the user.
const authenticate = (cookieName) =>
  catchAsyncErrors(async (req, res, next) => {
    const token = req.cookies[cookieName];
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
