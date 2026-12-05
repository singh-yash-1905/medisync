import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import mongoose from "mongoose";
import cookieparser from "cookie-parser";
import fileUpload from "express-fileupload";
import os from "os";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import messageRouter from "./router/messageRouter.js";
import { errorMiddleware } from "./middlewares/error.js";
import userRouter from "./router/userRouter.js";
import appointmentRouter from "./router/appointmentRouter.js";
import prescriptionRouter from "./router/prescriptionRouter.js";
import analyticsRouter from "./router/analyticsRouter.js";
import { apiLimiter } from "./middlewares/rateLimit.js";
import demoRouter from "./router/demoRouter.js";

const app = express();

// Hosts like Render/Railway sit behind a load balancer. Without this, every
// request looks like it comes from the load balancer's IP, which breaks the
// rate limiter (everyone would share one limit). Set TRUST_PROXY to the number
// of proxies in front of the app (1 on Render; 2 if Vercel also proxies /api).
app.set("trust proxy", Number(process.env.TRUST_PROXY ?? 0));

// Security headers: stops clickjacking, MIME sniffing, etc. This is a JSON API,
// so the strict defaults are fine.
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        // Doctor photos are served by Cloudinary.
        "img-src": ["'self'", "data:", "https://res.cloudinary.com"],
        // Only force HTTPS where the site actually has it (Render), not on localhost.
        "upgrade-insecure-requests": process.env.RENDER ? [] : null,
      },
    },
  })
);

// Only these two websites may call the API from a browser with cookies.
const allowedOrigins = [process.env.FRONTEND_URL, process.env.DASHBOARD_URL];
app.use(
  cors({
    origin: allowedOrigins,
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
  })
);

app.use(compression()); // gzip responses: smaller and faster over the network
app.use(cookieparser());
// Limit body size so nobody can crash the server with a huge request.
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: true, limit: "100kb" }));

app.use(
  fileUpload({
    useTempFiles: true,
    tempFileDir: os.tmpdir(),
    limits: { fileSize: 2 * 1024 * 1024 }, // 2 MB doctor photos
    abortOnLimit: true,
  })
);

// Used by the hosting platform (and you) to check the server and database are up.
app.get("/api/v1/health", (req, res) => {
  const dbUp = mongoose.connection.readyState === 1;
  res.status(dbUp ? 200 : 503).json({ success: dbUp, database: dbUp ? "up" : "down" });
});

app.use("/api/v1", apiLimiter);
app.use("/api/v1/message", messageRouter);
app.use("/api/v1/user", userRouter);
app.use("/api/v1/appointment", appointmentRouter);
app.use("/api/v1/demo", demoRouter);
app.use("/api/v1/prescription", prescriptionRouter);
app.use("/api/v1/analytics", analyticsRouter);

// Unknown API routes get a JSON 404 instead of Express's HTML page.
app.use("/api", (req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.method} ${req.originalUrl} not found` });
});

// In production the same server also serves the two React apps (built into
// frontend/dist and dashboard/dist), so the whole project is ONE web service with
// one address: the website at /, the staff dashboard at /admin, the API at /api.
// One origin means first-party cookies and no CORS at all.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const serveApp = (urlPath, dir) => {
  const index = path.join(dir, "index.html");
  if (!fs.existsSync(index)) return; // not built (normal in development)
  // Built files have a content hash in their name, so browsers may cache them for a year.
  app.use(urlPath, express.static(dir, { index: false, maxAge: "1y", immutable: true }));
  // Any other path is a React page: send index.html and let React Router handle it.
  app.get(urlPath === "/" ? "*" : [urlPath, `${urlPath}/*`], (req, res) => {
    res.set("Cache-Control", "no-cache").sendFile(index);
  });
};
serveApp("/admin", path.join(root, "dashboard", "dist"));
serveApp("/", path.join(root, "frontend", "dist"));

// Must be registered after the routers so it catches their errors.
app.use(errorMiddleware);
export default app;
