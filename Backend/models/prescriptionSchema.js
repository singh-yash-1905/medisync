import mongoose from "mongoose";

// One medicine line on a prescription, e.g.
//   Paracetamol | 500 mg | 1-0-1 | 5 days | After food
const medicineSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, "Medicine name is required"], trim: true, maxLength: 100 },
    dosage: { type: String, trim: true, maxLength: 50 }, // "500 mg", "5 ml"
    frequency: { type: String, trim: true, maxLength: 30 }, // "1-0-1" = morning-afternoon-night
    duration: { type: String, trim: true, maxLength: 30 }, // "5 days"
    instructions: { type: String, trim: true, maxLength: 120 }, // "After food"
  },
  { _id: false }
);

// A prescription belongs to exactly one appointment and is written by that
// appointment's doctor. Names are copied in (a "snapshot") so the printed
// prescription stays exactly as written even if the patient later edits their
// profile. That's important for a medical record.
const prescriptionSchema = new mongoose.Schema(
  {
    appointmentId: { type: mongoose.Schema.ObjectId, ref: "Appointment", required: true, unique: true },
    doctorId: { type: mongoose.Schema.ObjectId, ref: "User", required: true },
    // Empty for walk-in patients without a website account.
    patientId: { type: mongoose.Schema.ObjectId, ref: "User" },
    patient: {
      name: String,
      email: { type: String, lowercase: true, trim: true }, // links walk-in visits together
      gender: String,
      dob: Date,
    },
    doctor: {
      name: String,
      department: String,
      registrationNumber: String, // required on prescriptions in India (NMC)
      qualifications: String,
    },
    visitDate: String, // the appointment's date, "YYYY-MM-DD"
    vitals: {
      bloodPressure: { type: String, trim: true, maxLength: 20 }, // "120/80"
      pulse: { type: String, trim: true, maxLength: 20 },
      temperature: { type: String, trim: true, maxLength: 20 },
      weight: { type: String, trim: true, maxLength: 20 },
    },
    // Shown in red on the doctor's screen at every later visit.
    allergies: { type: String, trim: true, maxLength: 300 },
    complaints: { type: String, trim: true, maxLength: 1000 }, // what the patient reported
    diagnosis: { type: String, trim: true, required: [true, "Diagnosis is required"], maxLength: 1000 },
    medicines: {
      type: [medicineSchema],
      validate: [(list) => list.length <= 20, "At most 20 medicines per prescription"],
    },
    advice: { type: String, trim: true, maxLength: 2000 }, // diet, rest, tests to do...
    followUpDate: {
      type: String,
      match: [/^\d{4}-\d{2}-\d{2}$/, "Follow-up date must look like 2026-12-31"],
    },
  },
  { timestamps: true }
);

// "My prescriptions" for a patient, newest first.
prescriptionSchema.index({ patientId: 1, createdAt: -1 });
// A patient's history by email (walk-ins have no account), and follow-ups due.
prescriptionSchema.index({ "patient.email": 1, visitDate: -1 });
prescriptionSchema.index({ doctorId: 1, followUpDate: 1 });

export const Prescription = mongoose.model("Prescription", prescriptionSchema);
