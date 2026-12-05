import mongoose from "mongoose";
import { catchAsyncErrors } from "../middlewares/catchAsyncErrors.js";
import ErrorHandler from "../middlewares/error.js";
import { Appointment } from "../models/appointmentSchema.js";
import { User } from "../models/userSchema.js";
import { Prescription } from "../models/prescriptionSchema.js";
import { audit } from "../utils/audit.js";
import { clinicNow, closedReason, isPastSlot, scheduleOf, slotsFor } from "../utils/schedule.js";

const requiredFields = [
  "firstName",
  "lastName",
  "email",
  "phone",
  "nic",
  "dob",
  "gender",
  "appointment_date",
  "appointment_time",
  "department",
  "address",
];

// Find the chosen doctor. Prefer the doctor's id (exact); fall back to first + last
// name + department for older clients that only send names.
const findDoctor = async (body) => {
  const { doctorId, department, doctor_firstName, doctor_lastName } = body;
  if (doctorId) {
    if (!mongoose.isValidObjectId(String(doctorId))) throw new ErrorHandler("Doctor not found", 404);
    const doctor = await User.findOne({ _id: String(doctorId), role: "Doctor" });
    if (!doctor) throw new ErrorHandler("Doctor not found", 404);
    if (doctor.doctorDepartment !== department) {
      throw new ErrorHandler("This doctor doesn't work in that department", 400);
    }
    return doctor;
  }
  if (!doctor_firstName || !doctor_lastName) {
    throw new ErrorHandler("Please choose a doctor", 400);
  }
  const matches = await User.find({
    firstName: doctor_firstName,
    lastName: doctor_lastName,
    role: "Doctor",
    doctorDepartment: department,
  });
  if (matches.length === 0) throw new ErrorHandler("Doctor not found", 404);
  if (matches.length > 1) {
    throw new ErrorHandler("Doctors Conflict! Please Contact Through Email Or Phone!", 400);
  }
  return matches[0];
};

export const STATUSES = ["Pending", "Accepted", "Rejected", "Cancelled", "Completed", "No-show"];
// Upcoming appointments the patient can still cancel.
const ACTIVE_STATUSES = ["Pending", "Accepted"];
// Appointments that occupy their time slot (must match the unique index in the schema).
const SLOT_HOLDING = ["Pending", "Accepted", "Completed"];

// Times already taken for a doctor on a date.
const bookedTimes = (doctorId, date) =>
  Appointment.distinct("appointment_time", {
    doctorId,
    appointment_date: date,
    status: mongoose.trusted({ $in: SLOT_HOLDING }),
  });

// Shared by patient bookings and front-desk bookings.
const createAppointment = async (body, { patientId, bookedBy }) => {
  if (requiredFields.some((field) => !body[field])) {
    throw new ErrorHandler("Please Fill Full Form!", 400);
  }
  const date = String(body.appointment_date);
  const time = String(body.appointment_time);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new ErrorHandler("Appointment date must look like YYYY-MM-DD", 400);
  }
  if (isPastSlot(date, time)) {
    throw new ErrorHandler("That time has already passed. Please choose a later slot", 400);
  }
  const doctor = await findDoctor(body);

  // The time must be one of the doctor's real slots that day: inside working
  // hours, not in the lunch break, not on a day off.
  const schedule = scheduleOf(doctor);
  const closed = closedReason(schedule, date);
  if (closed) throw new ErrorHandler(closed, 400);
  if (!slotsFor(schedule, date).includes(time)) {
    throw new ErrorHandler("That time isn't one of the doctor's appointment slots", 400);
  }

  // Stop the same person booking the same doctor twice on the same day
  // (double-clicks, or booking again because they weren't sure it worked).
  const email = String(body.email).toLowerCase().trim();
  const duplicate = await Appointment.exists({
    doctorId: doctor._id,
    appointment_date: date,
    email,
    // trusted: we wrote this $in ourselves (see the note in listAppointments).
    status: mongoose.trusted({ $in: ACTIVE_STATUSES }),
  });
  if (duplicate) {
    throw new ErrorHandler("This patient already has an appointment with this doctor on that day", 409);
  }

  // Friendly message in the normal case. The unique index (catch below) is what
  // actually guarantees no double booking, even for simultaneous requests.
  if ((await bookedTimes(doctor._id, date)).includes(time)) {
    throw new ErrorHandler("Sorry, that slot was just taken. Please pick another time", 409);
  }

  try {
    // Only copy the fields a client may set. status always starts as "Pending".
    return await Appointment.create({
      firstName: body.firstName,
      lastName: body.lastName,
      email,
      phone: body.phone,
      nic: body.nic,
      dob: body.dob,
      gender: body.gender,
      appointment_date: date,
      appointment_time: time,
      department: body.department,
      doctor: { firstName: doctor.firstName, lastName: doctor.lastName },
      hasVisited: Boolean(body.hasVisited),
      address: body.address,
      doctorId: doctor._id,
      patientId,
      bookedBy,
    });
  } catch (err) {
    if (err.code === 11000) {
      throw new ErrorHandler("Sorry, that slot was just taken. Please pick another time", 409);
    }
    throw err;
  }
};

// Public: a doctor's slots for one day, each marked free or taken.
//   GET /appointment/slots?doctorId=...&date=2026-12-10
// Shows no patient information, only which times are free.
export const getAvailableSlots = catchAsyncErrors(async (req, res, next) => {
  const doctorId = String(req.query.doctorId || "");
  const date = String(req.query.date || "");
  if (!mongoose.isValidObjectId(doctorId) || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return next(new ErrorHandler("Send a doctorId and a date (YYYY-MM-DD)", 400));
  }
  const doctor = await User.findOne({ _id: doctorId, role: "Doctor" });
  if (!doctor) return next(new ErrorHandler("Doctor not found", 404));

  const schedule = scheduleOf(doctor);
  const closed = closedReason(schedule, date);
  const taken = new Set(closed ? [] : await bookedTimes(doctor._id, date));
  const slots = slotsFor(schedule, date).map((time) => ({
    time,
    available: !taken.has(time) && !isPastSlot(date, time),
  }));
  res.status(200).json({
    success: true,
    date,
    working: !closed,
    reason: closed,
    slotMinutes: schedule.slotMinutes,
    slots,
  });
});

// Patient books for themself on the website.
export const postAppointment = catchAsyncErrors(async (req, res, next) => {
  const appointment = await createAppointment(req.body, {
    patientId: req.user._id,
    bookedBy: req.user._id,
  });
  res.status(200).json({
    success: true,
    appointment,
    message: "Appointment requested! We will confirm it shortly.",
  });
});

// Receptionist/Admin books for a walk-in or phone-in patient. If the patient
// already has a website account with this email, the booking is linked to it.
export const staffBookAppointment = catchAsyncErrors(async (req, res, next) => {
  const email = String(req.body.email || "").toLowerCase().trim();
  const patient = email ? await User.findOne({ email, role: "Patient" }) : null;
  const appointment = await createAppointment(req.body, {
    patientId: patient?._id,
    bookedBy: req.user._id,
  });
  res.status(201).json({
    success: true,
    appointment,
    message: patient
      ? "Appointment booked and linked to the patient's account"
      : "Appointment booked for walk-in patient",
  });
});

// Escape characters that mean something in a regular expression, so a search
// for "a.b" or "(" matches that text instead of breaking the query.
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Pagination + filtering + stats, done by the database instead of the browser.
// Sending every appointment to the browser works with 50 rows and falls over
// with 500,000, so the dashboard asks for one page at a time:
//   ?page=1&limit=20&status=Pending&search=priya
// `scope` limits which appointments the user may see (a doctor: only theirs).
const listAppointments = async (req, scope, defaultSort) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const status = STATUSES.includes(req.query.status) ? req.query.status : null;
  const search = String(req.query.search || "").trim().slice(0, 60);

  const filter = { ...scope };
  if (status) filter.status = status;
  if (search) {
    // mongoose.trusted: these $regex/$or objects are built here by us, not sent by
    // the user, so the sanitizeFilter protection (see dbconnection.js) can allow them.
    const pattern = mongoose.trusted({ $regex: escapeRegex(search), $options: "i" });
    filter.$or = ["firstName", "lastName", "email", "department", "doctor.firstName", "doctor.lastName"].map(
      (field) => ({ [field]: pattern })
    );
  }

  const today = clinicNow().date; // the clinic's today, not the server's (UTC)
  // Run the three queries at the same time instead of one after another.
  const [appointments, total, counts] = await Promise.all([
    Appointment.find(filter).sort(defaultSort).skip((page - 1) * limit).limit(limit).lean(),
    Appointment.countDocuments(filter),
    // Stats for the cards at the top: one aggregation, counted inside MongoDB.
    Appointment.aggregate([
      { $match: scope },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          Pending: { $sum: { $cond: [{ $eq: ["$status", "Pending"] }, 1, 0] } },
          Accepted: { $sum: { $cond: [{ $eq: ["$status", "Accepted"] }, 1, 0] } },
          Rejected: { $sum: { $cond: [{ $eq: ["$status", "Rejected"] }, 1, 0] } },
          Cancelled: { $sum: { $cond: [{ $eq: ["$status", "Cancelled"] }, 1, 0] } },
          Completed: { $sum: { $cond: [{ $eq: ["$status", "Completed"] }, 1, 0] } },
          "No-show": { $sum: { $cond: [{ $eq: ["$status", "No-show"] }, 1, 0] } },
          today: { $sum: { $cond: [{ $eq: ["$appointment_date", today] }, 1, 0] } },
        },
      },
    ]),
  ]);

  const { _id, ...stats } = counts[0] || {
    total: 0, Pending: 0, Accepted: 0, Rejected: 0, Cancelled: 0, Completed: 0, "No-show": 0, today: 0,
  };
  return {
    success: true,
    appointments,
    page,
    limit,
    total,
    pages: Math.max(1, Math.ceil(total / limit)),
    stats,
  };
};

// Admin and Receptionist: every appointment, newest booking first.
export const getAllAppointments = catchAsyncErrors(async (req, res, next) => {
  res.status(200).json(await listAppointments(req, {}, { _id: -1 }));
});

// Doctor: only the appointments booked with them, soonest first.
export const getDoctorAppointments = catchAsyncErrors(async (req, res, next) => {
  res
    .status(200)
    .json(await listAppointments(req, { doctorId: req.user._id }, { appointment_date: 1, appointment_time: 1, _id: 1 }));
});

// Patient: their own bookings, made on the website or linked by the front desk.
export const getMyAppointments = catchAsyncErrors(async (req, res, next) => {
  const appointments = await Appointment.find({ patientId: req.user._id })
    .sort({ appointment_date: -1, appointment_time: -1 })
    .limit(100)
    .lean();
  // Mark which ones have a prescription, so the page can show "View prescription".
  const withPrescription = new Set(
    (
      await Prescription.distinct("appointmentId", {
        appointmentId: mongoose.trusted({ $in: appointments.map((a) => a._id) }),
      })
    ).map(String)
  );
  res.status(200).json({
    success: true,
    appointments: appointments.map((a) => ({ ...a, hasPrescription: withPrescription.has(String(a._id)) })),
  });
});

// Patient cancels one of their own upcoming appointments.
export const cancelMyAppointment = catchAsyncErrors(async (req, res, next) => {
  const appointment = await Appointment.findOne({ _id: req.params.id, patientId: req.user._id });
  // Same message whether it doesn't exist or belongs to someone else, so a
  // patient can't probe for other people's appointment ids.
  if (!appointment) {
    return next(new ErrorHandler("Appointment not found", 404));
  }
  if (!ACTIVE_STATUSES.includes(appointment.status)) {
    return next(new ErrorHandler(`This appointment is already ${appointment.status.toLowerCase()}`, 400));
  }
  appointment.status = "Cancelled";
  await appointment.save();
  res.status(200).json({ success: true, message: "Appointment cancelled", appointment });
});

export const updateAppointmentStatus = catchAsyncErrors(
  async (req, res, next) => {
    const { id } = req.params;
    const { status } = req.body;
    if (!STATUSES.includes(status)) {
      return next(new ErrorHandler(`Status must be one of: ${STATUSES.join(", ")}`, 400));
    }
    const appointment = await Appointment.findById(id);
    if (!appointment) {
      return next(new ErrorHandler("Appointment not found!", 404));
    }
    // A doctor may only change appointments that are booked with them.
    if (req.user.role === "Doctor" && !appointment.doctorId.equals(req.user._id)) {
      return next(new ErrorHandler("You can only update your own appointments", 403));
    }
    // Only the status changes. The old code saved the whole request body,
    // which let a client overwrite any field (patientId, doctorId, ...).
    appointment.status = status;
    try {
      await appointment.save();
    } catch (err) {
      // Re-opening a cancelled/rejected appointment whose slot has since been
      // given to someone else breaks the one-booking-per-slot index.
      if (err.code === 11000) {
        return next(new ErrorHandler("That time slot now belongs to another appointment", 409));
      }
      throw err;
    }
    audit(req, "appointment.status", {
      resource: "Appointment",
      resourceId: appointment._id,
      summary: `Marked ${appointment.firstName} ${appointment.lastName}'s visit ${status}`,
    });
    res.status(200).json({
      success: true,
      message: "Appointment Status Updated!",
      appointment,
    });
  }
);

export const deleteAppointment = catchAsyncErrors(async (req, res, next) => {
  const { id } = req.params;
  const appointment = await Appointment.findById(id);
  if (!appointment) {
    return next(new ErrorHandler("Appointment Not Found!", 404));
  }
  // Medical records must not vanish with a click. A visit that has a
  // prescription is kept (cancel or archive it instead).
  if (await Prescription.exists({ appointmentId: appointment._id })) {
    return next(new ErrorHandler("This visit has a prescription, so it can't be deleted (medical records are kept)", 400));
  }
  await appointment.deleteOne();
  audit(req, "appointment.delete", {
    resource: "Appointment",
    resourceId: appointment._id,
    summary: `Deleted ${appointment.firstName} ${appointment.lastName}'s appointment on ${appointment.appointment_date}`,
  });
  res.status(200).json({
    success: true,
    message: "Appointment Deleted!",
  });
});

// ---------- Doctor's day ----------

// How to recognise "the same patient" across visits: their account if they have
// one, otherwise their email (walk-ins booked at the front desk).
const patientKey = (a) => (a.patientId ? `id:${a.patientId}` : `email:${a.email}`);
const ageOf = (dob) => {
  if (!dob) return null;
  const birth = new Date(dob);
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  if (now < new Date(now.getFullYear(), birth.getMonth(), birth.getDate())) age--;
  return age;
};
const addDays = (iso, n) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

// GET /appointment/doctor/today
// Everything a doctor needs at the start of the day, in ONE request:
//   - today's patients in time order, each with a short summary (new or returning,
//     last diagnosis, known allergies), so they don't have to dig through files
//   - patients whose follow-up date has come (or is coming) but who haven't booked
export const getDoctorToday = catchAsyncErrors(async (req, res, next) => {
  const doctorId = req.user._id;
  const today = clinicNow().date;
  const date = /^\d{4}-\d{2}-\d{2}$/.test(String(req.query.date)) ? String(req.query.date) : today;

  const appointments = await Appointment.find({
    doctorId,
    appointment_date: date,
    status: mongoose.trusted({ $nin: ["Rejected", "Cancelled"] }),
  })
    .sort({ appointment_time: 1 })
    .lean();

  // One query for all of today's patients' earlier visits (not one per patient).
  const ids = appointments.filter((a) => a.patientId).map((a) => a.patientId);
  const emails = appointments.map((a) => a.email);
  const history = await Prescription.find({
    $or: [
      { patientId: mongoose.trusted({ $in: ids }) },
      { "patient.email": mongoose.trusted({ $in: emails }) },
    ],
    visitDate: mongoose.trusted({ $lt: date }),
  })
    .sort({ visitDate: -1 })
    .select("patientId patient.email visitDate diagnosis allergies doctor.name")
    .lean();

  const summaries = new Map();
  for (const p of history) {
    for (const key of [p.patientId && `id:${p.patientId}`, p.patient?.email && `email:${p.patient.email}`]) {
      if (!key) continue;
      const s = summaries.get(key) || { visits: 0, last: null, allergies: "" };
      s.visits += 1;
      if (!s.last) s.last = { date: p.visitDate, diagnosis: p.diagnosis, doctor: p.doctor?.name };
      if (!s.allergies && p.allergies) s.allergies = p.allergies;
      summaries.set(key, s);
    }
  }

  // Timed visits in order; any old appointment without a time goes last.
  appointments.sort((a, b) => (a.appointment_time || "99:99").localeCompare(b.appointment_time || "99:99"));

  const patients = appointments.map((a) => {
    const s = summaries.get(patientKey(a)) || summaries.get(`email:${a.email}`) || { visits: 0, last: null, allergies: "" };
    return {
      ...a,
      age: ageOf(a.dob),
      previousVisits: s.visits,
      lastVisit: s.last,
      allergies: s.allergies,
    };
  });

  // Follow-ups: prescriptions by this doctor asking the patient to come back
  // between a week ago and a week from now...
  const due = await Prescription.find({
    doctorId,
    followUpDate: mongoose.trusted({ $gte: addDays(today, -7), $lte: addDays(today, 7) }),
  })
    .sort({ followUpDate: 1 })
    .lean();
  // ...minus the patients who already have a newer appointment with this doctor.
  const booked = await Appointment.find({
    doctorId,
    appointment_date: mongoose.trusted({ $gte: addDays(today, -7) }),
    status: mongoose.trusted({ $in: ["Pending", "Accepted", "Completed"] }),
  })
    .select("patientId email appointment_date")
    .lean();
  const visits = await Appointment.find({ _id: mongoose.trusted({ $in: due.map((p) => p.appointmentId) }) })
    .select("phone email")
    .lean();
  const contact = new Map(visits.map((v) => [String(v._id), v]));
  const followUps = due
    .filter(
      (p) =>
        !booked.some(
          (b) =>
            b.appointment_date > p.visitDate &&
            ((p.patientId && String(b.patientId) === String(p.patientId)) || b.email === p.patient?.email)
        )
    )
    .map((p) => ({
      prescriptionId: p._id,
      appointmentId: p.appointmentId,
      name: p.patient?.name,
      phone: contact.get(String(p.appointmentId))?.phone,
      email: p.patient?.email || contact.get(String(p.appointmentId))?.email,
      diagnosis: p.diagnosis,
      lastVisit: p.visitDate,
      followUpDate: p.followUpDate,
      overdue: p.followUpDate < today,
    }));

  const count = (status) => patients.filter((p) => p.status === status).length;
  res.status(200).json({
    success: true,
    date,
    isToday: date === today,
    stats: {
      total: patients.length,
      seen: count("Completed"),
      waiting: count("Accepted"),
      toConfirm: count("Pending"),
      noShow: count("No-show"),
      followUpsDue: followUps.length,
    },
    patients,
    followUps,
  });
});
