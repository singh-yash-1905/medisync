// Creates the first accounts so you can log in. Run it with: npm run seed
// The dashboard only lets an Admin create new Admins, so the very first Admin
// has to come from here. Safe to run again: existing accounts are left alone.
import "./config/env.js"; // must stay first: loads Backend/.env
import mongoose from "mongoose";
import { dbconnection } from "./Database/dbconnection.js";
import { User } from "./models/userSchema.js";

const accounts = [
  {
    firstName: "Super",
    lastName: "Admin",
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
    phone: "9000000001",
    nic: "100000000001",
    dob: "1990-01-01",
    gender: "Male",
    role: "Admin",
  },
  // A doctor without a photo, so patients can book appointments even
  // before Cloudinary (photo upload) is set up.
  {
    firstName: "Rohan",
    lastName: "Mehta",
    email: process.env.DEMO_DOCTOR_EMAIL,
    password: process.env.DEMO_DOCTOR_PASSWORD,
    phone: "9000000002",
    nic: "100000000002",
    dob: "1985-06-15",
    gender: "Male",
    role: "Doctor",
    doctorDepartment: "Cardiology",
  },
  // Front-desk staff: books walk-in patients and manages appointments.
  {
    firstName: "Kavya",
    lastName: "Nair",
    email: process.env.DEMO_RECEPTIONIST_EMAIL,
    password: process.env.DEMO_RECEPTIONIST_PASSWORD,
    phone: "9000000003",
    nic: "100000000003",
    dob: "1996-03-22",
    gender: "Female",
    role: "Receptionist",
  },
];

await dbconnection();
if (mongoose.connection.readyState !== 1) {
  console.error("Could not connect to MongoDB. Is it running? Check MONGO_URI in Backend/.env");
  process.exit(1);
}

for (const account of accounts) {
  if (!account.email || !account.password) {
    console.log(`Skipping ${account.role}: email or password not set in Backend/.env`);
    continue;
  }
  const existing = await User.findOne({ email: account.email });
  if (existing) {
    console.log(`${account.role} ${account.email} already exists`);
    continue;
  }
  await User.create(account);
  console.log(`Created ${account.role} ${account.email}`);
}

await mongoose.disconnect();
