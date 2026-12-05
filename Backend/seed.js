// Creates the accounts the app needs: the owner Admin (ADMIN_EMAIL/ADMIN_PASSWORD
// in Backend/.env) and the demo Doctor, Receptionist, Admin and Patient.
// Run it with: npm run seed   (safe to run again: existing accounts are left alone)
import "./config/env.js"; // must stay first: loads Backend/.env
import mongoose from "mongoose";
import { dbconnection } from "./Database/dbconnection.js";
import { seedAccounts } from "./seed/accounts.js";

try {
  await dbconnection();
} catch {
  console.error("Could not connect to MongoDB. Is it running? Check MONGO_URI in Backend/.env");
  process.exit(1);
}
await seedAccounts();
await mongoose.disconnect();
