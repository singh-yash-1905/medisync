// Realistic sample data for demos: one doctor per department, ~40 appointments
// over the last and next two weeks, prescriptions for past visits, and a demo
// patient with their own history. Everything uses the ${DOMAIN} email domain,
// so it never touches real data.
// Used by `npm run seed:demo` and, in demo mode, at server start-up.
import crypto from "crypto";
import mongoose from "mongoose";
import { User } from "../models/userSchema.js";
import { Appointment } from "../models/appointmentSchema.js";
import { closedReason, scheduleOf, slotsFor } from "../utils/schedule.js";
import { Prescription } from "../models/prescriptionSchema.js";

import { DEMO_DOMAIN, demoAccounts } from "./accounts.js";

const DOMAIN = DEMO_DOMAIN;
const DEMO_EMAIL = mongoose.trusted({ $regex: `${DOMAIN.replace(/\./g, "\\.")}$` });

const doctors = [
  ["Ananya", "Iyer", "Pediatrics", "Female"],
  ["Vikram", "Singh", "Orthopedics", "Male"],
  ["Meera", "Kapoor", "Cardiology", "Female"],
  ["Arjun", "Reddy", "Neurology", "Male"],
  ["Sara", "Thomas", "Oncology", "Female"],
  ["Imran", "Khan", "Radiology", "Male"],
  ["Pooja", "Desai", "Physical Therapy", "Female"],
  ["Nikhil", "Joshi", "Dermatology", "Male"],
  ["Lakshmi", "Rao", "ENT", "Female"],
];

const patients = [
  ["Aarav", "Sharma", "Male"], ["Diya", "Patel", "Female"], ["Kabir", "Verma", "Male"],
  ["Isha", "Gupta", "Female"], ["Rohan", "Das", "Male"], ["Anika", "Menon", "Female"],
  ["Vihaan", "Bose", "Male"], ["Saanvi", "Pillai", "Female"], ["Aditya", "Chopra", "Male"],
  ["Myra", "Saxena", "Female"], ["Reyansh", "Kulkarni", "Male"], ["Tara", "Banerjee", "Female"],
  ["Dev", "Malhotra", "Male"], ["Nisha", "Agarwal", "Female"], ["Kiran", "Shetty", "Male"],
];

const QUALIFICATIONS = {
  Cardiology: "MBBS, MD (Medicine), DM (Cardiology)",
  Pediatrics: "MBBS, MD (Pediatrics)",
  Orthopedics: "MBBS, MS (Orthopaedics)",
  Neurology: "MBBS, MD, DM (Neurology)",
  Oncology: "MBBS, MD, DM (Medical Oncology)",
  Radiology: "MBBS, MD (Radiodiagnosis)",
  "Physical Therapy": "BPT, MPT (Musculoskeletal)",
  Dermatology: "MBBS, MD (Dermatology)",
  ENT: "MBBS, MS (ENT)",
};

// Sample prescription content per department, for demo data only.
const SAMPLE_RX = {
  Cardiology: {
    complaints: "Occasional chest tightness on climbing stairs",
    diagnosis: "Hypertension, stage 1",
    medicines: [
      { name: "Amlodipine", dosage: "5 mg", frequency: "1-0-0", duration: "30 days", instructions: "After food" },
      { name: "Aspirin", dosage: "75 mg", frequency: "0-1-0", duration: "30 days", instructions: "After food" },
    ],
    advice: "Low-salt diet, 30 minutes walk daily. Check BP at home twice a week.",
  },
  Pediatrics: {
    complaints: "Fever and runny nose for 2 days",
    diagnosis: "Upper respiratory tract infection (viral)",
    medicines: [
      { name: "Paracetamol syrup", dosage: "5 ml", frequency: "1-1-1", duration: "3 days", instructions: "Only if fever above 100 °F" },
      { name: "Saline nasal drops", dosage: "2 drops", frequency: "1-1-1", duration: "5 days", instructions: "Each nostril" },
    ],
    advice: "Plenty of fluids and rest. Return if fever lasts more than 3 days.",
  },
  Dermatology: {
    complaints: "Itchy red patches on forearms",
    diagnosis: "Contact dermatitis",
    medicines: [
      { name: "Cetirizine", dosage: "10 mg", frequency: "0-0-1", duration: "7 days", instructions: "At bedtime" },
      { name: "Hydrocortisone cream 1%", dosage: "Thin layer", frequency: "1-0-1", duration: "7 days", instructions: "Apply on the affected area" },
    ],
    advice: "Avoid the suspected detergent. Use a fragrance-free moisturiser.",
  },
  default: {
    complaints: "Follow-up visit",
    diagnosis: "Recovering well, no new findings",
    medicines: [
      { name: "Paracetamol", dosage: "500 mg", frequency: "SOS (when needed)", duration: "5 days", instructions: "After food" },
    ],
    advice: "Continue current routine. Come back if symptoms return.",
  },
};

const cities = ["Mumbai", "Pune", "Delhi", "Bengaluru", "Chennai", "Hyderabad", "Kolkata"];

// Fixed sequence instead of Math.random, so every run produces the same data.
let seed = 42;
const rand = (n) => {
  seed = (seed * 9301 + 49297) % 233280;
  return Math.floor((seed / 233280) * n);
};
const pick = (list) => list[rand(list.length)];
const digits = (n) => Array.from({ length: n }, () => rand(10)).join("");
const isoDay = (offset) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);

// Delete all demo data (appointments, prescriptions, demo users).
export const resetDemo = async ({ log = console.log } = {}) => {
    const demoIds = await Appointment.find({ email: DEMO_EMAIL }).distinct("_id");
    const rx = await Prescription.deleteMany({ appointmentId: mongoose.trusted({ $in: demoIds }) });
    log(`Removed ${rx.deletedCount} demo prescriptions`);
    const a = await Appointment.deleteMany({ email: DEMO_EMAIL });
    const u = await User.deleteMany({ email: DEMO_EMAIL });
    log(`Removed ${a.deletedCount} demo appointments and ${u.deletedCount} demo users`);
};

export const seedDemo = async ({ log = console.log } = {}) => {
  seed = 42; // same "random" data every time

  // Doctors. Their passwords are random and never shown: they exist so patients
  // can pick them. Log in as a doctor with the DEMO_DOCTOR_* account from `npm run seed`.
  const doctorDocs = [];
  for (const [firstName, lastName, doctorDepartment, gender] of doctors) {
    const email = `dr.${firstName.toLowerCase()}.${lastName.toLowerCase()}${DOMAIN}`;
    let doctor = await User.findOne({ email });
    if (!doctor) {
      doctor = await User.create({
        firstName, lastName, email, gender, doctorDepartment,
        phone: `98${digits(8)}`,
        nic: digits(12),
        dob: `19${70 + rand(20)}-0${1 + rand(9)}-1${rand(9)}`,
        password: crypto.randomBytes(18).toString("base64url"),
        role: "Doctor",
        registrationNumber: `MMC-${2005 + rand(15)}-${10000 + rand(89999)}`,
        qualifications: QUALIFICATIONS[doctorDepartment] || "MBBS",
      });
      log(`Created doctor Dr. ${firstName} ${lastName} (${doctorDepartment})`);
    }
    doctorDocs.push(doctor);
  }

  // Include the main demo doctor (from `npm run seed`) so the Doctor login has data too.
  const mainDoctor = await User.findOne({ email: demoAccounts().Doctor.toLowerCase(), role: "Doctor" });
  // Give the main demo doctor prescription letterhead details if they have none.
  if (mainDoctor && !mainDoctor.registrationNumber) {
    mainDoctor.registrationNumber = "MMC-2011-48213";
    mainDoctor.qualifications = QUALIFICATIONS.Cardiology;
    await mainDoctor.save();
  }

  const existing = await Appointment.countDocuments({ email: DEMO_EMAIL });
  if (existing > 0) {
    log(`${existing} demo appointments already exist. Use --reset to recreate them.`);
  } else {
    const rows = [];
    const used = new Set(); // "doctorId date time" already given out, so no slot is double-booked
    for (let i = 0; i < 40; i++) {
      const [firstName, lastName, gender] = patients[i % patients.length];
      // Every 4th appointment goes to the main demo doctor.
      // Every 4th appointment, and half of today's, go to the main demo doctor, so
      // the Doctor login has a realistic day to show.
      const doctor = mainDoctor && (i % 4 === 0 || (i < 8 && i % 2 === 0)) ? mainDoctor : pick(doctorDocs);
      let offset = i < 8 ? 0 : rand(29) - 14; // a few today, the rest from 14 days ago to 14 days ahead
      // Move to the next day the doctor actually works (e.g. skip Sundays).
      const schedule = scheduleOf(doctor);
      while (closedReason(schedule, isoDay(offset))) offset++;
      const date = isoDay(offset);
      const free = slotsFor(schedule, date).filter((t) => !used.has(`${doctor._id} ${date} ${t}`));
      const time = pick(free);
      used.add(`${doctor._id} ${date} ${time}`);
      const past = offset < 0;
      // Past visits that went ahead are marked Completed.
      const status = past
        ? pick(["Completed", "Completed", "Completed", "No-show", "Cancelled"])
        : pick(["Pending", "Pending", "Accepted", "Accepted", "Rejected"]);
      // (past visits can also be No-show; see the list above)
      rows.push({
        firstName, lastName, gender,
        email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}${DOMAIN}`,
        phone: `9${digits(9)}`,
        nic: digits(12),
        dob: `19${60 + rand(40)}-0${1 + rand(9)}-2${rand(8)}`,
        appointment_date: date,
        appointment_time: time,
        department: doctor.doctorDepartment,
        doctor: { firstName: doctor.firstName, lastName: doctor.lastName },
        doctorId: doctor._id,
        hasVisited: rand(3) === 0,
        address: `${10 + rand(200)}, MG Road, ${pick(cities)}`,
        status: offset === 0 ? (i % 3 === 0 ? "Pending" : "Accepted") : status,
      });
    }
    const created = await Appointment.insertMany(rows);
    log(`Created ${rows.length} demo appointments`);

    // Completed visits get a realistic prescription, so the doctor and patient
    // views have something to show in a demo.
    const doctorsById = new Map([...doctorDocs, mainDoctor].filter(Boolean).map((d) => [String(d._id), d]));
    const completed = created.filter((a) => a.status === "Completed");
    for (const a of completed) {
      const sample = SAMPLE_RX[a.department] || SAMPLE_RX.default;
      const doc = doctorsById.get(String(a.doctorId));
      await Prescription.create({
        appointmentId: a._id,
        doctorId: a.doctorId,
        patient: { name: `${a.firstName} ${a.lastName}`, email: a.email, gender: a.gender, dob: a.dob },
        doctor: {
          name: `${doc.firstName} ${doc.lastName}`,
          department: a.department,
          registrationNumber: doc.registrationNumber,
          qualifications: doc.qualifications,
        },
        // Some patients have known allergies, and some were asked to come back soon.
        allergies: rand(4) === 0 ? pick(["Penicillin", "Sulfa drugs", "Peanuts", "Ibuprofen"]) : "",
        // The main demo doctor always asks for a follow-up, so "Follow-ups due" has entries.
        followUpDate:
          String(a.doctorId) === String(mainDoctor?._id) || rand(2) === 0 ? isoDay(rand(10) - 4) : undefined,
        visitDate: a.appointment_date,
        vitals: { bloodPressure: `1${10 + rand(30)}/${70 + rand(15)}`, pulse: `${66 + rand(20)} bpm`, temperature: "98.4 °F" },
        ...sample,
      });
    }
    log(`Created ${completed.length} demo prescriptions`);
  }

  // The demo patient ("Try as Patient") gets a history of their own: a past visit
  // with a prescription and an upcoming confirmed one.
  const patient = await User.findOne({ email: demoAccounts().Patient.toLowerCase(), role: "Patient" });
  if (patient && mainDoctor && !(await Appointment.exists({ patientId: patient._id }))) {
    const schedule = scheduleOf(mainDoctor);
    const workingDay = (offset) => {
      while (closedReason(schedule, isoDay(offset))) offset++;
      return isoDay(offset);
    };
    const freeTime = async (date) => {
      const taken = await Appointment.distinct("appointment_time", { doctorId: mainDoctor._id, appointment_date: date });
      return slotsFor(schedule, date).find((t) => !taken.includes(t) && t >= "10:00");
    };
    const base = {
      firstName: patient.firstName, lastName: patient.lastName, email: patient.email, phone: patient.phone,
      nic: patient.nic, dob: patient.dob, gender: patient.gender, address: "21, FC Road, Pune",
      department: mainDoctor.doctorDepartment, doctorId: mainDoctor._id,
      doctor: { firstName: mainDoctor.firstName, lastName: mainDoctor.lastName },
      patientId: patient._id, bookedBy: patient._id,
    };
    const pastDate = workingDay(-21);
    const past = await Appointment.create({
      ...base, appointment_date: pastDate, appointment_time: await freeTime(pastDate), status: "Completed", hasVisited: true,
    });
    await Prescription.create({
      appointmentId: past._id, doctorId: mainDoctor._id, patientId: patient._id,
      patient: { name: `${patient.firstName} ${patient.lastName}`, email: patient.email, gender: patient.gender, dob: patient.dob },
      doctor: {
        name: `${mainDoctor.firstName} ${mainDoctor.lastName}`, department: mainDoctor.doctorDepartment,
        registrationNumber: mainDoctor.registrationNumber, qualifications: mainDoctor.qualifications,
      },
      visitDate: pastDate,
      vitals: { bloodPressure: "142/92", pulse: "84 bpm", weight: "68 kg" },
      allergies: "Penicillin",
      ...SAMPLE_RX.Cardiology,
      followUpDate: workingDay(3),
    });
    const nextDate = workingDay(3);
    await Appointment.create({
      ...base, appointment_date: nextDate, appointment_time: await freeTime(nextDate), status: "Accepted", hasVisited: true,
    });
    log("Created the demo patient's own visits");
  }
};
