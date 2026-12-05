import mongoose from "mongoose";
import validator from "validator";

const appointmentSchema = new mongoose.Schema({
  firstName: {
    type: String,
    required: [true, "First Name Is Required!"],
    minLength: [3, "First Name Must Contain At Least 3 Characters!"],
  },
  lastName: {
    type: String,
    required: [true, "Last Name Is Required!"],
    minLength: [3, "Last Name Must Contain At Least 3 Characters!"],
  },
  email: {
    type: String,
    required: [true, "Email Is Required!"],
    lowercase: true,
    trim: true,
    validate: [validator.isEmail, "Provide A Valid Email!"],
  },
  phone: {
    type: String,
    required: [true, "Phone Is Required!"],
    minLength: [10, "Phone Number Must Contain Exact 10 Digits!"],
    maxLength: [10, "Phone Number Must Contain Exact 10 Digits!"],
  },
  nic: {
    type: String,
    required: [true, "NIC Is Required!"],
    minLength: [12, "NIC Must Contain Only 12 Digits!"],
    maxLength: [12, "NIC Must Contain Only 12 Digits!"],
  },
  dob: {
    type: Date,
    required: [true, "DOB Is Required!"],
  },
  gender: {
    type: String,
    required: [true, "Gender Is Required!"],
    enum: ["Male", "Female"],
  },
  appointment_date: {
    type: String,
    required: [true, "Appointment Date Is Required!"],
  },
  // Start time of the visit, "HH:MM" in 24-hour clock. Older appointments made
  // before time slots existed don't have one.
  appointment_time: {
    type: String,
    match: [/^([01]\d|2[0-3]):[0-5]\d$/, "Time must look like 09:30"],
  },
  department: {
    type: String,
    required: [true, "Department Name Is Required!"],
  },
  doctor: {
    firstName: {
      type: String,
      required: [true, "Doctor Name Is Required!"],
    },
    lastName: {
      type: String,
      required: [true, "Doctor Name Is Required!"],
    },
  },
  hasVisited: {
    type: Boolean,
    default: false,
  },
  address: {
    type: String,
    required: [true, "Address Is Required!"],
  },
  doctorId: {
    type: mongoose.Schema.ObjectId,
    ref: "User",
    required: [true, "Doctor Id Is Invalid!"],
  },
  // The patient's account. Empty for walk-in patients booked at the front desk
  // who don't have a website account.
  patientId: {
    type: mongoose.Schema.ObjectId,
    ref: "User",
  },
  // Who created the booking: the patient themself, or a receptionist/admin.
  bookedBy: {
    type: mongoose.Schema.ObjectId,
    ref: "User",
  },
  status: {
    type: String,
    // Completed = the doctor saw the patient and wrote a prescription.
    // No-show = accepted but the patient never came (tracked for analytics).
    enum: ["Pending", "Accepted", "Rejected", "Cancelled", "Completed", "No-show"],
    default: "Pending",
  },
},
// timestamps: Mongoose adds createdAt / updatedAt automatically.
{ timestamps: true });

// Indexes: like the index at the back of a book. Without one, MongoDB reads every
// appointment to find matches (a "collection scan"); with one it jumps straight
// to them. Each index matches a query the app actually runs.
appointmentSchema.index({ doctorId: 1, appointment_date: 1 }); // a doctor's schedule
appointmentSchema.index({ patientId: 1, appointment_date: -1 }); // "My appointments"
appointmentSchema.index({ status: 1, _id: -1 }); // dashboard status tabs, newest first
appointmentSchema.index({ appointment_date: 1 }); // "today" counts

// One booking per doctor per time slot, enforced by MongoDB itself. Checking in
// code first isn't enough: two patients clicking "Book" in the same millisecond
// could both pass the check (a race condition). A unique index can't be raced:
// the second insert fails with error code 11000.
// "Partial": only appointments that still hold the slot count, so a cancelled or
// rejected 10:30 can be booked again, and old appointments without a time are ignored.
appointmentSchema.index(
  { doctorId: 1, appointment_date: 1, appointment_time: 1 },
  {
    unique: true,
    name: "one_booking_per_slot",
    partialFilterExpression: {
      appointment_time: { $exists: true },
      status: { $in: ["Pending", "Accepted", "Completed"] },
    },
  }
);

export const Appointment = mongoose.model("Appointment", appointmentSchema);
