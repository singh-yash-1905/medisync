import rateLimit from "express-rate-limit";

// Rate limiting: cap how many requests one IP address can make in a time window.
// Without it, an attacker can try thousands of passwords per minute (brute force)
// or flood the API until it slows down for everyone.
//
// The counts are kept in this server's memory. That's fine for one server. If you
// run several copies behind a load balancer, give them a shared store (Redis via
// the "rate-limit-redis" package) so the limit is counted across all of them.

const message = (text) => ({ success: false, message: text });
const skip = () => process.env.NODE_ENV === "test";

// Every API call: 1000 requests per 15 minutes per IP (change with API_RATE_LIMIT).
// Kept generous on purpose: everyone at a clinic's front desk usually shares ONE
// public IP address, and the dashboard makes several requests per page.
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.API_RATE_LIMIT || 1000),
  standardHeaders: "draft-7",
  legacyHeaders: false,
  skip,
  message: message("Too many requests. Please try again in a few minutes."),
});

// Login: 10 failed attempts per 15 minutes per IP. Successful logins don't count,
// so a real user who types their password right is never blocked.
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  skip,
  message: message("Too many failed login attempts. Please wait 15 minutes and try again."),
});

// Public forms (register, contact message, booking): 20 per hour per IP, to stop spam bots.
export const formLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  skip,
  message: message("Too many submissions. Please try again later."),
});
