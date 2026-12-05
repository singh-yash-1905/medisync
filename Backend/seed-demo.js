// Sample data for demos (see seed/demoData.js).
//   npm run seed:demo          add demo data if there is none
//   npm run seed:demo:reset    delete the demo data and create it fresh
import "./config/env.js"; // must stay first: loads Backend/.env
import mongoose from "mongoose";
import { dbconnection } from "./Database/dbconnection.js";
import { seedAccounts } from "./seed/accounts.js";
import { resetDemo, seedDemo } from "./seed/demoData.js";

try {
  await dbconnection();
} catch {
  console.error("Could not connect to MongoDB. Check MONGO_URI in Backend/.env");
  process.exit(1);
}
if (process.argv.includes("--reset")) await resetDemo();
await seedAccounts();
await seedDemo();
await mongoose.disconnect();
