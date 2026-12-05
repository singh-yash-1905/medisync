import mongoose from "mongoose";

// Treat anything like {"$ne": null} inside a query as plain data, not a MongoDB operator.
// Blocks NoSQL injection through login/register forms.
mongoose.set("sanitizeFilter", true);

// Resolves once connected. Rejects (instead of only logging) so server.js can
// refuse to start without a database rather than serve errors to every request.
export const dbconnection = async () => {
  await mongoose.connect(process.env.MONGO_URI, {
    // The original name (with its typo) is kept as the default so existing data is found.
    dbName: process.env.DB_NAME || "Hostpital_management_MERN_stack",
    // Connection pool: up to 20 open connections reused across requests, so a
    // request doesn't pay to open a new connection every time.
    maxPoolSize: Number(process.env.DB_POOL_SIZE || 20),
    serverSelectionTimeoutMS: 10000,
  });
  console.log("MongoDB connected!");
};
