import "./config/env.js"; // must stay first: loads Backend/.env
import mongoose from "mongoose";
import cloudinary from "cloudinary";
import app from "./app.js";
import { dbconnection } from "./Database/dbconnection.js";

cloudinary.v2.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Connect to the database first, then accept requests.
try {
  await dbconnection();
} catch (err) {
  console.error(`Could not connect to MongoDB: ${err.message}`);
  console.error("Is MongoDB running? Check MONGO_URI in Backend/.env");
  process.exit(1);
}

// Public demo: reset the demo data on start-up (a free Render service sleeps when
// idle and starts again on the next visit, so every visitor gets clean data) and
// every 24 hours. Also creates the owner Admin from ADMIN_EMAIL/ADMIN_PASSWORD.
if (process.env.DEMO_MODE === "true") {
  const { seedAccounts } = await import("./seed/accounts.js");
  const { resetDemo, seedDemo } = await import("./seed/demoData.js");
  const refreshDemo = async () => {
    try {
      await resetDemo({ log: () => {} });
      await seedAccounts({ log: () => {} });
      await seedDemo({ log: () => {} });
      console.log("Demo data ready");
    } catch (err) {
      console.error("Demo data refresh failed:", err.message);
    }
  };
  await refreshDemo();
  setInterval(refreshDemo, 24 * 60 * 60 * 1000).unref();
}

const server = app.listen(process.env.PORT, () => {
  console.log(`Server listening on port ${process.env.PORT}`);
});

// Graceful shutdown: when the host restarts or redeploys the app it sends SIGTERM.
// Stop taking new requests, let the ones in progress finish, close the database,
// then exit, instead of cutting users off mid-request.
const shutdown = (signal) => {
  console.log(`${signal} received, shutting down...`);
  server.close(async () => {
    await mongoose.disconnect();
    process.exit(0);
  });
  // Browsers keep idle connections open ("keep-alive"), which would make close()
  // wait. Drop the idle ones now; requests still running are allowed to finish.
  server.closeIdleConnections();
  setTimeout(() => process.exit(1), 10000).unref(); // give up after 10 s
};
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
