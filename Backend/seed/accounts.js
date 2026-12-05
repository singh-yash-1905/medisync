// The accounts the app needs to be usable, created from environment variables.
// Used by `npm run seed` and, on Render, automatically at server start-up.
import crypto from "crypto";
import { User } from "../models/userSchema.js";

export const DEMO_DOMAIN = "@demo.medisync.test";

// Demo accounts for the public demo ("Try as Doctor" buttons). Their emails
// default to the demo domain, so a demo reset cleans them up with the demo data.
// Passwords are random unless set: in demo mode people log in with one click.
export const demoAccounts = () => ({
  Admin: process.env.DEMO_ADMIN_EMAIL || `admin${DEMO_DOMAIN}`,
  Doctor: process.env.DEMO_DOCTOR_EMAIL || `dr.rohan.mehta${DEMO_DOMAIN}`,
  Receptionist: process.env.DEMO_RECEPTIONIST_EMAIL || `reception${DEMO_DOMAIN}`,
  Patient: process.env.DEMO_PATIENT_EMAIL || `priya.sharma${DEMO_DOMAIN}`,
});

const randomPassword = () => crypto.randomBytes(18).toString("base64url");

export const seedAccounts = async ({ log = console.log } = {}) => {
  const demo = demoAccounts();
  const accounts = [
    // The owner's real admin login. Never exposed by demo mode.
    process.env.ADMIN_EMAIL && {
      firstName: "Super", lastName: "Admin", role: "Admin",
      email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD,
      phone: "9000000001", nic: "100000000001", dob: "1990-01-01", gender: "Male",
    },
    {
      firstName: "Rohan", lastName: "Mehta", role: "Doctor", doctorDepartment: "Cardiology",
      registrationNumber: "MMC-2011-48213", qualifications: "MBBS, MD (Medicine), DM (Cardiology)",
      email: demo.Doctor, password: process.env.DEMO_DOCTOR_PASSWORD,
      phone: "9000000002", nic: "100000000002", dob: "1985-06-15", gender: "Male",
    },
    {
      firstName: "Kavya", lastName: "Nair", role: "Receptionist",
      email: demo.Receptionist, password: process.env.DEMO_RECEPTIONIST_PASSWORD,
      phone: "9000000003", nic: "100000000003", dob: "1996-03-22", gender: "Female",
    },
    {
      firstName: "Demo", lastName: "Admin", role: "Admin",
      email: demo.Admin, password: process.env.DEMO_ADMIN_PASSWORD,
      phone: "9000000004", nic: "100000000004", dob: "1988-09-09", gender: "Female",
    },
    {
      firstName: "Priya", lastName: "Sharma", role: "Patient", privacyConsentAt: new Date(),
      email: demo.Patient, password: process.env.DEMO_PATIENT_PASSWORD,
      phone: "9000000005", nic: "100000000005", dob: "1992-11-03", gender: "Female",
    },
  ].filter(Boolean);

  for (const account of accounts) {
    const email = account.email.toLowerCase();
    if (await User.exists({ email })) continue;
    if (account.role === "Admin" && account.email === process.env.ADMIN_EMAIL && !account.password) {
      log("Skipping the owner Admin: ADMIN_PASSWORD is not set");
      continue;
    }
    await User.create({ ...account, email, password: account.password || randomPassword() });
    log(`Created ${account.role} ${email}`);
  }
};
