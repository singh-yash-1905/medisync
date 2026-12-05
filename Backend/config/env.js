// Loads Backend/.env into process.env and checks that nothing important is missing.
// Import this FIRST (before app.js) so every other file sees the values.
import { config } from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

// Build the path from this file's location, so it works from any folder.
const backendDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
config({ path: path.join(backendDir, ".env") });

// On Render, the website and dashboard are served by this same service, so their
// address is the service's own public URL (Render sets RENDER_EXTERNAL_URL).
if (process.env.RENDER_EXTERNAL_URL) {
  process.env.FRONTEND_URL ||= process.env.RENDER_EXTERNAL_URL;
  process.env.DASHBOARD_URL ||= process.env.RENDER_EXTERNAL_URL;
}

const required = [
  "PORT",
  "MONGO_URI",
  "JWT_SECRET_KEY",
  "JWT_EXPIRES",
  "COOKIE_EXPIRE",
  "FRONTEND_URL",
  "DASHBOARD_URL",
];

const missing = required.filter((name) => !process.env[name]);
if (missing.length > 0) {
  console.error(`Missing values in Backend/.env: ${missing.join(", ")}`);
  console.error("Copy Backend/.env.example to Backend/.env and fill them in.");
  process.exit(1);
}

// Cloudinary is only used to upload doctor photos, so the server can run without it.
export const isCloudinaryConfigured = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
);
if (!isCloudinaryConfigured) {
  console.warn("Cloudinary is not set in Backend/.env: adding a new doctor with a photo will fail.");
}

if (process.env.JWT_SECRET_KEY.length < 32) {
  console.error("JWT_SECRET_KEY is too short. Use a random string of at least 32 characters.");
  process.exit(1);
}
