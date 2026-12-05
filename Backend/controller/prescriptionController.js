import mongoose from "mongoose";
import { catchAsyncErrors } from "../middlewares/catchAsyncErrors.js";
import ErrorHandler from "../middlewares/error.js";
import { Appointment } from "../models/appointmentSchema.js";
import { Prescription } from "../models/prescriptionSchema.js";
import { audit } from "../utils/audit.js";

// Who may see a prescription (medical data is more sensitive than bookings):
//   - the doctor of that appointment (read + write)
//   - the patient it belongs to (read)
//   - an Admin (read)
//   - NOT receptionists: they manage bookings, not medical records
//     ("need to know", or least privilege).

const text = (value, max) => (value == null ? undefined : String(value).trim().slice(0, max));

const loadAppointment = async (id) => {
  if (!mongoose.isValidObjectId(String(id))) throw new ErrorHandler("Appointment not found", 404);
  const appointment = await Appointment.findById(String(id));
  if (!appointment) throw new ErrorHandler("Appointment not found", 404);
  return appointment;
};

// Doctor: write or update the prescription for one of their own appointments.
// Saving it also marks the appointment Completed (the visit happened).
export const savePrescription = catchAsyncErrors(async (req, res, next) => {
  const appointment = await loadAppointment(req.params.appointmentId);
  if (!appointment.doctorId.equals(req.user._id)) {
    return next(new ErrorHandler("You can only write prescriptions for your own patients", 403));
  }
  if (["Rejected", "Cancelled"].includes(appointment.status)) {
    return next(new ErrorHandler(`This appointment was ${appointment.status.toLowerCase()}`, 400));
  }

  const body = req.body || {};
  const medicines = (Array.isArray(body.medicines) ? body.medicines : [])
    .map((m) => ({
      name: text(m?.name, 100),
      dosage: text(m?.dosage, 50),
      frequency: text(m?.frequency, 30),
      duration: text(m?.duration, 30),
      instructions: text(m?.instructions, 120),
    }))
    .filter((m) => m.name); // ignore empty rows left in the form
  if (!text(body.diagnosis, 1000)) {
    return next(new ErrorHandler("Please enter a diagnosis", 400));
  }
  if (medicines.length > 20) {
    return next(new ErrorHandler("At most 20 medicines per prescription", 400));
  }

  // Only these fields come from the request (no mass assignment of doctorId, patientId...).
  const fields = {
    vitals: {
      bloodPressure: text(body.vitals?.bloodPressure, 20),
      pulse: text(body.vitals?.pulse, 20),
      temperature: text(body.vitals?.temperature, 20),
      weight: text(body.vitals?.weight, 20),
    },
    allergies: text(body.allergies, 300),
    complaints: text(body.complaints, 1000),
    diagnosis: text(body.diagnosis, 1000),
    medicines,
    advice: text(body.advice, 2000),
    followUpDate: text(body.followUpDate, 10) || undefined,
  };

  let prescription = await Prescription.findOne({ appointmentId: appointment._id });
  const isNew = !prescription;
  if (isNew) {
    prescription = new Prescription({
      appointmentId: appointment._id,
      doctorId: appointment.doctorId,
      patientId: appointment.patientId,
      patient: {
        name: `${appointment.firstName} ${appointment.lastName}`,
        email: appointment.email,
        gender: appointment.gender,
        dob: appointment.dob,
      },
      doctor: {
        name: `${req.user.firstName} ${req.user.lastName}`,
        department: appointment.department,
        registrationNumber: req.user.registrationNumber,
        qualifications: req.user.qualifications,
      },
      visitDate: appointment.appointment_date,
    });
  }
  prescription.set(fields);
  await prescription.save();

  appointment.status = "Completed";
  appointment.hasVisited = true;
  await appointment.save();
  audit(req, isNew ? "prescription.create" : "prescription.update", {
    resource: "Prescription",
    resourceId: prescription._id,
    summary: `${isNew ? "Wrote" : "Edited"} prescription for ${prescription.patient.name}`,
  });

  res.status(isNew ? 201 : 200).json({
    success: true,
    message: isNew ? "Prescription saved and visit marked completed" : "Prescription updated",
    prescription,
  });
});

// Staff: the prescription for an appointment (null if none yet), plus the
// appointment so the page can show who it's for.
export const getPrescriptionForStaff = catchAsyncErrors(async (req, res, next) => {
  const appointment = await loadAppointment(req.params.appointmentId);
  if (req.user.role === "Doctor" && !appointment.doctorId.equals(req.user._id)) {
    return next(new ErrorHandler("You can only view your own patients' prescriptions", 403));
  }
  const prescription = await Prescription.findOne({ appointmentId: appointment._id });
  if (prescription) {
    audit(req, "prescription.view", {
      resource: "Prescription",
      resourceId: prescription._id,
      summary: `Viewed ${prescription.patient.name}'s prescription`,
    });
  }
  res.status(200).json({ success: true, appointment, prescription });
});

// Patient: their own prescription for one appointment.
export const getMyPrescription = catchAsyncErrors(async (req, res, next) => {
  const id = String(req.params.appointmentId);
  // Looked up by appointment AND patient together: someone else's prescription
  // is "not found", never "forbidden", so ids can't be probed.
  const prescription = mongoose.isValidObjectId(id)
    ? await Prescription.findOne({ appointmentId: id, patientId: req.user._id })
    : null;
  if (!prescription) return next(new ErrorHandler("Prescription not found", 404));
  res.status(200).json({ success: true, prescription });
});

// Patient: all their prescriptions, newest first (their medical history).
export const getMyPrescriptions = catchAsyncErrors(async (req, res, next) => {
  const prescriptions = await Prescription.find({ patientId: req.user._id })
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  res.status(200).json({ success: true, prescriptions });
});

// GET /prescription/history/:appointmentId  (treating doctor or Admin)
// The patient's earlier visits at this clinic, newest first, each with its
// prescription. Saves the doctor asking "what did we give you last time?"
// Within one clinic the treating doctor may see the patient's full clinic record
// (continuity of care); receptionists still can't.
export const getPatientHistory = catchAsyncErrors(async (req, res, next) => {
  const appointment = await loadAppointment(req.params.appointmentId);
  if (req.user.role === "Doctor" && !appointment.doctorId.equals(req.user._id)) {
    return next(new ErrorHandler("You can only view your own patients' history", 403));
  }
  const samePatient = [{ email: appointment.email }];
  if (appointment.patientId) samePatient.push({ patientId: appointment.patientId });
  const visits = await Appointment.find({
    _id: mongoose.trusted({ $ne: appointment._id }),
    $or: samePatient,
    status: mongoose.trusted({ $in: ["Completed", "No-show", "Accepted", "Pending"] }),
  })
    .sort({ appointment_date: -1, appointment_time: -1 })
    .limit(50)
    .lean();
  const prescriptions = await Prescription.find({
    appointmentId: mongoose.trusted({ $in: visits.map((v) => v._id) }),
  }).lean();
  const byAppointment = new Map(prescriptions.map((p) => [String(p.appointmentId), p]));
  const history = visits.map((v) => ({
    _id: v._id,
    date: v.appointment_date,
    time: v.appointment_time,
    status: v.status,
    department: v.department,
    doctor: `${v.doctor.firstName} ${v.doctor.lastName}`,
    prescription: byAppointment.get(String(v._id)) || null,
  }));
  // Latest recorded allergies, carried forward so they're never missed.
  const allergies = prescriptions
    .filter((p) => p.allergies)
    .sort((a, b) => String(b.visitDate).localeCompare(String(a.visitDate)))[0]?.allergies || "";
  audit(req, "patient.history", {
    resource: "Appointment",
    resourceId: appointment._id,
    summary: `Viewed history of ${appointment.firstName} ${appointment.lastName}`,
  });
  res.status(200).json({ success: true, allergies, history });
});
