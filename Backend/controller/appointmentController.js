import { catchAsyncErrors } from "../middlewares/catchAsyncErrors.js";
import ErrorHandler from "../middlewares/error.js";
import { Appointment } from "../models/appointmentSchema.js";
import { User } from "../models/userSchema.js";

const requiredFields = [
  "firstName",
  "lastName",
  "email",
  "phone",
  "nic",
  "dob",
  "gender",
  "appointment_date",
  "department",
  "address",
];

// Find the chosen doctor. Prefer the doctor's id (exact); fall back to first + last
// name + department for older clients that only send names.
const findDoctor = async (body) => {
  const { doctorId, department, doctor_firstName, doctor_lastName } = body;
  if (doctorId) {
    const doctor = await User.findOne({ _id: doctorId, role: "Doctor" });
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

// Shared by patient bookings and front-desk bookings.
const createAppointment = async (body, { patientId, bookedBy }) => {
  if (requiredFields.some((field) => !body[field])) {
    throw new ErrorHandler("Please Fill Full Form!", 400);
  }
  const doctor = await findDoctor(body);
  // Only copy the fields a client may set. status always starts as "Pending".
  return Appointment.create({
    firstName: body.firstName,
    lastName: body.lastName,
    email: body.email,
    phone: body.phone,
    nic: body.nic,
    dob: body.dob,
    gender: body.gender,
    appointment_date: body.appointment_date,
    department: body.department,
    doctor: { firstName: doctor.firstName, lastName: doctor.lastName },
    hasVisited: Boolean(body.hasVisited),
    address: body.address,
    doctorId: doctor._id,
    patientId,
    bookedBy,
  });
};

// Patient books for themself on the website.
export const postAppointment = catchAsyncErrors(async (req, res, next) => {
  const appointment = await createAppointment(req.body, {
    patientId: req.user._id,
    bookedBy: req.user._id,
  });
  res.status(200).json({
    success: true,
    appointment,
    message: "Appointment Send!",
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

// Admin and Receptionist: every appointment, newest first.
export const getAllAppointments = catchAsyncErrors(async (req, res, next) => {
  const appointments = await Appointment.find().sort({ _id: -1 });
  res.status(200).json({
    success: true,
    appointments,
  });
});

// Doctor: only the appointments booked with them.
export const getDoctorAppointments = catchAsyncErrors(async (req, res, next) => {
  const appointments = await Appointment.find({ doctorId: req.user._id }).sort({
    appointment_date: 1,
  });
  res.status(200).json({
    success: true,
    appointments,
  });
});

export const updateAppointmentStatus = catchAsyncErrors(
  async (req, res, next) => {
    const { id } = req.params;
    const { status } = req.body;
    if (!["Pending", "Accepted", "Rejected"].includes(status)) {
      return next(new ErrorHandler("Status must be Pending, Accepted or Rejected", 400));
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
    await appointment.save();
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
  await appointment.deleteOne();
  res.status(200).json({
    success: true,
    message: "Appointment Deleted!",
  });
});
